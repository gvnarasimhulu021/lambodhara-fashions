-- Lambodhara Fashions — Dynamic Settings upgrade
-- Run this ONCE in Supabase Dashboard -> SQL Editor.
-- Safe to run multiple times (idempotent).
-- Adds the editable website settings columns to public.settings (id = 1)
-- and ensures grants / RLS policies allow public reads and admin upserts.

alter table public.settings add column if not exists whatsapp_number text default '+918374253673';
alter table public.settings add column if not exists contact_number text default '+918374253673';
alter table public.settings add column if not exists shop_name text default 'Lambodhara Fashions';
alter table public.settings add column if not exists location text default 'Vempalli, Andhra Pradesh';
alter table public.settings add column if not exists tagline text default 'Thoughtful style, right here in Vempalli.';
alter table public.settings add column if not exists address text default 'Vempalli, Andhra Pradesh';
alter table public.settings add column if not exists business_hours text default 'Open daily · 10:00 AM – 8:00 PM';
alter table public.settings add column if not exists instagram_url text default '';
alter table public.settings add column if not exists announcement_text text default '';
alter table public.settings add column if not exists hero_title text default E'Good things\nlook good on you.';
alter table public.settings add column if not exists hero_subtitle text default 'Pieces to love, wear, and make your own. Find your next favourite at Lambodhara Fashions.';
alter table public.settings add column if not exists whatsapp_message_template text default 'Hi! I''m interested in {product_name} ({price}). {url}';

-- Make sure row id = 1 exists (existing whatsapp/contact numbers are preserved)
insert into public.settings (id, whatsapp_number, contact_number)
values (1, '+918374253673', '+918374253673')
on conflict (id) do nothing;

-- Fill any NULL values with sensible defaults so nothing is ever blank
update public.settings
set
  whatsapp_number = coalesce(nullif(btrim(whatsapp_number), ''), '+918374253673'),
  contact_number = coalesce(nullif(btrim(contact_number), ''), '+918374253673'),
  shop_name = coalesce(nullif(btrim(shop_name), ''), 'Lambodhara Fashions'),
  location = coalesce(nullif(btrim(location), ''), 'Vempalli, Andhra Pradesh'),
  tagline = coalesce(nullif(btrim(tagline), ''), 'Thoughtful style, right here in Vempalli.'),
  address = coalesce(nullif(btrim(address), ''), 'Vempalli, Andhra Pradesh'),
  business_hours = coalesce(nullif(btrim(business_hours), ''), 'Open daily · 10:00 AM – 8:00 PM'),
  instagram_url = coalesce(instagram_url, ''),
  announcement_text = coalesce(announcement_text, ''),
  hero_title = coalesce(nullif(btrim(hero_title), ''), E'Good things\nlook good on you.'),
  hero_subtitle = coalesce(nullif(btrim(hero_subtitle), ''), 'Pieces to love, wear, and make your own. Find your next favourite at Lambodhara Fashions.'),
  whatsapp_message_template = coalesce(nullif(btrim(whatsapp_message_template), ''), 'Hi! I''m interested in {product_name} ({price}). {url}')
where id = 1;

-- Table privileges
grant usage on schema public to anon, authenticated;
grant select on public.settings to anon, authenticated;
grant insert, update on public.settings to authenticated;

-- Row Level Security
alter table public.settings enable row level security;

drop policy if exists "Public can view settings" on public.settings;
create policy "Public can view settings"
  on public.settings for select to anon, authenticated using (true);

drop policy if exists "Admins manage settings" on public.settings;
create policy "Admins manage settings"
  on public.settings for all to authenticated using (true) with check (true);
