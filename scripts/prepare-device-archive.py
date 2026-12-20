#!/usr/bin/env python3
"""Convert a PRIVATE folder of Excel workbooks into a device-only JSON archive.
Requires openpyxl; run outside the repository. Never publish the resulting file.
"""
import argparse
import datetime
import json
import math
from pathlib import Path
import openpyxl

def cell(v):
    if v is None or isinstance(v,(bool,int,str)): return v
    if isinstance(v,float): return v if math.isfinite(v) else None
    if isinstance(v,(datetime.date,datetime.time)): return v.isoformat()
    return str(v)

def convert(root):
    books,unreadable=[],[]
    stats=dict(files=0,books=0,sheets=0,hidden=0,partial=0,missing_cached=0)
    files=sorted(p for p in root.rglob('*') if p.is_file() and p.suffix.lower()=='.xlsx')
    for path in files:
        if path.name.startswith('~$'): continue
        stats['files']+=1
        source=path.relative_to(root).as_posix()
        try:
            cached=openpyxl.load_workbook(path,read_only=True,data_only=True,keep_links=False)
            try:
                formulas=openpyxl.load_workbook(path,read_only=True,data_only=False,keep_links=False)
                try:
                    sheets=[]
                    for ws in cached.worksheets:
                        if ws.sheet_state!='visible':
                            stats['hidden']+=1
                            continue
                        partial=False
                        if not ws.max_row or not ws.max_column: ws.reset_dimensions()
                        fws=formulas[ws.title]
                        if not fws.max_row or not fws.max_column: fws.reset_dimensions()
                        rows=[];missing=False
                        # Bound potentially pathological worksheet formatting and preserve
                        # an explicit truncated marker. Never present a partial sheet as a formula.
                        if (ws.max_row or 0)>50000 or (ws.max_column or 0)>128: partial=True
                        for i,(a,b) in enumerate(zip(ws.iter_rows(max_row=min(ws.max_row or 50000,50000),max_col=min(ws.max_column or 128,128),values_only=True),fws.iter_rows(max_row=min(fws.max_row or 50000,50000),max_col=min(fws.max_column or 128,128)),strict=False)):
                            row=[cell(v) for v in a]
                            if any(getattr(f,'data_type',None)=='f' and (j>=len(a) or a[j] is None) for j,f in enumerate(b)): missing=True
                            if any(getattr(f,'data_type',None)=='e' for f in b): missing=True
                            while row and row[-1] is None:row.pop()
                            rows.append(row)
                        while rows and not rows[-1]:rows.pop()
                        if partial:stats['partial']+=1
                        if missing:stats['missing_cached']+=1
                        sheets.append(dict(name=ws.title,rows=rows,rows_truncated=partial,unverified_cache=missing))
                        stats['sheets']+=1
                    books.append(dict(source=source,sheets=sheets))
                    stats['books']+=1
                finally: formulas.close()
            finally: cached.close()
        except Exception as exc:
            unreadable.append(dict(source=source,reason=type(exc).__name__))
    return dict(version=1,workbooks=books,unreadable=unreadable,source_status='unverified',inventory=stats)

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('source',type=Path);p.add_argument('output',type=Path)
    a=p.parse_args()
    if a.output.exists():p.error('Output already exists; choose a fresh destination.')
    if not a.source.is_dir():p.error('Provide an extracted private XLSX folder.')
    if a.output.suffix.lower()!='.json':p.error('Output must be JSON.')
    result=convert(a.source)
    raw=json.dumps(result,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()
    if len(raw)>20_000_000:p.error('Archive exceeds device limit; split the source by product group.')
    a.output.write_bytes(raw)
    print(json.dumps({**result['inventory'],'unreadable':len(result['unreadable']),'bytes':len(raw)}))
