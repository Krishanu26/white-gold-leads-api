-- White & Gold AI Solutions - Task 1: Leads API
-- Run this migration in the Supabase SQL Editor, or apply it with the Supabase CLI.

create extension if not exists pgcrypto;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  phone text not null unique check (left(phone, 1) = '+' and char_length(phone) between 9 and 16 and substring(phone from 2) ~ '^[0-9]+$'),
  email text null check (email is null or char_length(email) <= 254),
  source text not null check (source in ('website', 'instagram', 'facebook', 'phone', 'referral')),
  budget numeric(14, 2) null check (budget is null or budget >= 0),
  looking_for text null check (looking_for is null or char_length(looking_for) <= 1000),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'qualified', 'closed_won', 'closed_lost')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lead_notes (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  note text not null check (char_length(btrim(note)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index if not exists leads_status_created_at_idx
  on public.leads (status, created_at desc, id desc);
create index if not exists leads_source_created_at_idx
  on public.leads (source, created_at desc, id desc);
create index if not exists leads_created_at_idx
  on public.leads (created_at desc, id desc);
create index if not exists leads_status_source_created_at_idx
  on public.leads (status, source, created_at desc, id desc);
create index if not exists lead_notes_lead_id_created_at_idx
  on public.lead_notes (lead_id, created_at asc, id asc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists leads_set_updated_at on public.leads;
create trigger leads_set_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

-- Performs status changes and note insertion inside one database transaction.
-- SELECT ... FOR UPDATE prevents concurrent requests from bypassing the transition rules.
create or replace function public.patch_lead(
  p_lead_id uuid,
  p_status text default null,
  p_note text default null
)
returns jsonb
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_lead public.leads%rowtype;
  v_notes jsonb;
begin
  select *
    into v_lead
    from public.leads
   where id = p_lead_id
   for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'LEAD_NOT_FOUND';
  end if;

  if p_status is null and p_note is null then
    raise exception using errcode = '22023', message = 'PATCH_REQUIRES_STATUS_OR_NOTE';
  end if;

  if p_note is not null and char_length(btrim(p_note)) = 0 then
    raise exception using errcode = '22023', message = 'NOTE_CANNOT_BE_EMPTY';
  end if;

  if p_status is not null and p_status <> v_lead.status then
    if not (
      (v_lead.status = 'new' and p_status in ('contacted', 'closed_lost'))
      or (v_lead.status = 'contacted' and p_status in ('qualified', 'closed_lost'))
      or (v_lead.status = 'qualified' and p_status in ('closed_won', 'closed_lost'))
    ) then
      raise exception using errcode = 'P0001', message = 'INVALID_STATUS_TRANSITION';
    end if;
  end if;

  -- A repeated status-only PATCH is a true no-op and does not bump updated_at.
  if (p_status is not null and p_status <> v_lead.status) or p_note is not null then
    update public.leads
       set status = coalesce(p_status, status),
           updated_at = now()
     where id = p_lead_id
     returning * into v_lead;
  end if;

  if p_note is not null then
    insert into public.lead_notes (lead_id, note)
    values (p_lead_id, btrim(p_note));
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'lead_id', n.lead_id,
        'note', n.note,
        'created_at', n.created_at
      ) order by n.created_at asc, n.id asc
    ),
    '[]'::jsonb
  )
    into v_notes
    from public.lead_notes n
   where n.lead_id = p_lead_id;

  return jsonb_build_object('lead', to_jsonb(v_lead), 'notes', v_notes);
end;
$$;

-- The API uses the service-role key only on the server. No browser/client policies are created.
alter table public.leads enable row level security;
alter table public.lead_notes enable row level security;

revoke all on table public.leads, public.lead_notes from anon, authenticated;
grant all on table public.leads, public.lead_notes to service_role;
revoke all on function public.patch_lead(uuid, text, text) from public, anon, authenticated;
grant execute on function public.patch_lead(uuid, text, text) to service_role;
