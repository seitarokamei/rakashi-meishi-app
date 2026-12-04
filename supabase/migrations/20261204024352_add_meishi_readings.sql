alter table public.business_cards
  add column if not exists name_kana text,
  add column if not exists company_kana text;
