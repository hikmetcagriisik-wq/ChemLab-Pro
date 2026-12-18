
-- Read-only, per-run pseudonyms for the private inventory check. Keep the JSON export private.
WITH run AS MATERIALIZED (SELECT gen_random_uuid()::text AS salt),
books AS (
  SELECT source_archive, source_workbook AS source, false AS rejected,
         array_agg(sheet_name ORDER BY sheet_index) AS sheets,
         array_agg(rows ORDER BY sheet_index) AS payload
  FROM public.recipe_archive_sheets GROUP BY source_archive, source_workbook
  UNION ALL
  SELECT source_archive, source_file, true, ARRAY[]::text[], ARRAY[]::jsonb[]
  FROM public.recipe_archive_import_issues GROUP BY source_archive, source_file
), paths AS (
  SELECT salt, normalize(replace(source,chr(92),'/'),NFC) AS path, rejected, sheets, payload
  FROM books CROSS JOIN run
)
SELECT salt, count(*) OVER () AS expected, rejected,
  encode(sha256(convert_to(salt||':path:'||regexp_replace(path,'^.*/([^/]*/[^/]*)$','\1'),'UTF8')),'hex') AS location,
  encode(sha256(convert_to(salt||':file:'||regexp_replace(path,'^.*/',''),'UTF8')),'hex') AS filename,
  ARRAY(SELECT encode(sha256(convert_to(salt||':sheet:'||normalize(name,NFC),'UTF8')),'hex')
        FROM unnest(sheets) AS name) AS tabs,
  comparisons.fingerprints, comparisons.layouts, comparisons.diagnostics
FROM paths
CROSS JOIN LATERAL (
  SELECT coalesce(array_agg(encode(sha256(convert_to(salt||':values:'||content,'UTF8')),'hex') ORDER BY i),ARRAY[]::text[]) AS fingerprints,
    coalesce(array_agg(encode(sha256(convert_to(salt||':layout:'||regexp_replace(content,':n[0-9a-f]{16}',':n','g'),'UTF8')),'hex') ORDER BY i),ARRAY[]::text[]) AS layouts,
    coalesce(jsonb_agg(jsonb_build_object(
      'whole',whole,
      'trimmed',encode(sha256(convert_to(salt||':trimmed:'||trimmed,'UTF8')),'hex'),
      'numbers',encode(sha256(convert_to(salt||':numbers:'||masked,'UTF8')),'hex'),
      'shape',encode(sha256(convert_to(salt||':shape:'||regexp_replace(masked,':n[0-9a-f]{16}',':n','g'),'UTF8')),'hex')
    ) ORDER BY i),'[]'::jsonb) AS diagnostics
  FROM (
    SELECT i, name||coalesce(raw,'') AS content, name||coalesce(clean,'') AS trimmed,
      regexp_replace(name||coalesce(raw,''),':t[0-9a-f]*',':t','g') AS masked,
      jsonb_array_length(payload[i]) BETWEEN 1 AND 120 AND raw IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(payload[i]) AS part WHERE jsonb_array_length(part)>512) AS whole
    FROM generate_subscripts(sheets,1) AS i
    CROSS JOIN LATERAL (SELECT encode(convert_to(normalize(sheets[i],NFC),'UTF8'),'hex')||':' AS name) label
    CROSS JOIN LATERAL (
      SELECT string_agg(tokens,'/' ORDER BY rn) AS raw, string_agg(cleaned,'/' ORDER BY rn) AS clean
      FROM (
        SELECT rn, string_agg(cn::text||':'||token,',' ORDER BY cn) AS tokens,
          string_agg(cn::text||':'||coalesce(stripped,token),',' ORDER BY cn) AS cleaned
        FROM (
          SELECT rn, cn,
            CASE jsonb_typeof(cell)
              WHEN 'number' THEN 'n'||encode(float8send((cell#>>'{}')::float8),'hex')
              WHEN 'string' THEN 't'||encode(convert_to(normalize(cell#>>'{}',NFC),'UTF8'),'hex')
              ELSE 'unsupported'
            END AS token,
            CASE WHEN jsonb_typeof(cell)='string' THEN 't'||encode(convert_to(
              btrim(normalize(cell#>>'{}',NFC),' '||chr(9)||chr(10)||chr(13)||chr(160)),'UTF8'),'hex') END AS stripped
          FROM jsonb_array_elements(payload[i]) WITH ORDINALITY AS r(line,rn)
          CROSS JOIN LATERAL jsonb_array_elements(line) WITH ORDINALITY AS c(cell,cn)
          WHERE cell NOT IN ('null'::jsonb,'""'::jsonb)
        ) cells
        GROUP BY rn
      ) grouped
    ) lines
  ) per_sheet
) comparisons
ORDER BY location, rejected
