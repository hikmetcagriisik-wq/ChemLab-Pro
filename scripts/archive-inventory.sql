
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
  comparisons.fingerprints, comparisons.layouts
FROM paths
CROSS JOIN LATERAL (
  SELECT coalesce(array_agg(encode(sha256(convert_to(salt||':values:'||content,'UTF8')),'hex') ORDER BY i),ARRAY[]::text[]) AS fingerprints,
    coalesce(array_agg(encode(sha256(convert_to(salt||':layout:'||regexp_replace(content,':n[0-9a-f]{16}',':n','g'),'UTF8')),'hex') ORDER BY i),ARRAY[]::text[]) AS layouts
  FROM (
    SELECT i, encode(convert_to(normalize(sheets[i],NFC),'UTF8'),'hex')||':'||coalesce((
        SELECT string_agg(tokens,'/' ORDER BY rn)
        FROM (
          SELECT rn, string_agg(cn::text||':'||
            CASE jsonb_typeof(cell)
              WHEN 'number' THEN 'n'||encode(float8send((cell#>>'{}')::float8),'hex')
              WHEN 'string' THEN 't'||encode(convert_to(normalize(cell#>>'{}',NFC),'UTF8'),'hex')
              ELSE 'unsupported'
            END,',' ORDER BY cn) AS tokens
          FROM jsonb_array_elements(payload[i]) WITH ORDINALITY AS r(line,rn)
          CROSS JOIN LATERAL jsonb_array_elements(line) WITH ORDINALITY AS c(cell,cn)
          WHERE cell NOT IN ('null'::jsonb,'""'::jsonb)
          GROUP BY rn
        ) grouped
      ),'') AS content
    FROM generate_subscripts(sheets,1) AS i
  ) per_sheet
) comparisons
ORDER BY location, rejected
