-- Optional, additive schema for a separately authorized project.
-- Do not apply automatically. No existing table or policy is modified.
begin;

create schema chemlab_sync;
revoke all on schema chemlab_sync from public, anon, authenticated, service_role;
grant usage on schema chemlab_sync to service_role;

create table chemlab_sync.snapshots (
  space text not null check (space ~ '^[a-z0-9-]{1,64}$'),
  project uuid not null,
  revision integer not null check (revision between 1 and 9999999),
  encrypted bytea not null check (octet_length(encrypted) between 58 and 8388665
    and substring(encrypted from 1 for 13) = convert_to('CLP-PROJECT-1','UTF8')),
  created_at timestamptz not null default now(),
  primary key (space,project,revision)
);
alter table chemlab_sync.snapshots enable row level security;
revoke all on chemlab_sync.snapshots from public, anon, authenticated, service_role;
grant select,insert on chemlab_sync.snapshots to service_role;

create function public.chemlab_read_snapshot(p_space text,p_project uuid,p_revision integer,p_known integer)
returns jsonb language sql stable security invoker set search_path = '' as $body$
  select coalesce((
    select jsonb_build_object('revision',revision,'payload',
      case when p_revision is null and p_known=revision then null
        else replace(encode(encrypted,'base64'),chr(10),'') end)
    from chemlab_sync.snapshots
    where space=p_space and project=p_project and (p_revision is null or revision=p_revision)
    order by revision desc limit 1
  ),jsonb_build_object('revision',0,'payload',null))
$body$;

create function public.chemlab_write_snapshot(p_space text,p_project uuid,p_base integer,p_payload text)
returns integer language sql volatile security invoker set search_path = '' as $body$
  with saved as (
    insert into chemlab_sync.snapshots(space,project,revision,encrypted)
    select p_space,p_project,p_base+1,decode(p_payload,'base64')
    where p_base between 0 and 9999998 and p_base=coalesce((
      select max(revision) from chemlab_sync.snapshots where space=p_space and project=p_project
    ),0)
    on conflict (space,project,revision) do nothing
    returning revision
  ) select coalesce((select revision from saved),0)
$body$;

revoke all on function public.chemlab_read_snapshot(text,uuid,integer,integer) from public,anon,authenticated;
revoke all on function public.chemlab_write_snapshot(text,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.chemlab_read_snapshot(text,uuid,integer,integer) to service_role;
grant execute on function public.chemlab_write_snapshot(text,uuid,integer,text) to service_role;
commit;
