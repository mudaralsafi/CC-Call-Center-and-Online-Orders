-- Exported from the LIVE Supabase migration history.
-- Version: 20260815173708
-- Name: add_android_cloud_ui_config

create table if not exists public.cc_android_ui_config_versions (
  version bigint generated always as identity primary key,
  config jsonb not null,
  note text not null default '',
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.cc_android_ui_config_versions enable row level security;

create unique index if not exists cc_android_ui_config_one_active
  on public.cc_android_ui_config_versions ((is_active))
  where is_active = true;

insert into public.cc_android_ui_config_versions (config, note, is_active)
select
'{"schemaVersion":1,"name":"City Center Operational UI","theme":{"bg":"#F5F6F8","surface":"#FFFFFF","surfaceAlt":"#F9FAFB","text":"#111827","muted":"#6B7280","line":"#E5E7EB","lineStrong":"#CBD5E1","secondary":"#F3F4F6","red":"#E51C2A","redDark":"#B91C1C","redSoft":"#FFF1F2","redLight":"#FCA5A5","green":"#16A34A","greenDark":"#15803D","greenSoft":"#ECFDF5","greenLight":"#86EFAC","orange":"#EA580C","orangeDark":"#C2410C","orangeSoft":"#FFF7ED","orangeLight":"#FED7AA","warningText":"#92400E","yellow":"#FDE047","yellowLight":"#FDE68A","slate":"#94A3B8","blue":"#2563EB","blueSoft":"#EFF6FF","dark":"#161A22"},"radii":{"card":16,"button":12},"components":{"branchStatus":{"readyBg":"#16A34A","readyBorder":"#86EFAC","busyBg":"#E51C2A","busyBorder":"#FCA5A5","delayBg":"#EA580C","delayBorder":"#FDE68A","busyDelayBorder":"#FDE047"},"delayCancel":{"bg":"#E51C2A","border":"#B91C1C","text":"#FFFFFF","borderWidth":3,"heightDp":60,"textSizeSp":14,"elevationDp":6}}}'::jsonb,
'Initial cloud-controlled theme matching Android v5.10 / v44',
true
where not exists (select 1 from public.cc_android_ui_config_versions where is_active = true);

comment on table public.cc_android_ui_config_versions is 'Versioned cloud UI configuration for the City Center Android branch app. RLS intentionally has no client policies; access is through the Edge Function/service role.';

