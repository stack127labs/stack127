-- Add Dokira (ReVantage GmbH, Vienna) to the ad-network identity catalog.
-- Matches scripts/ad-networks/network-identities.mjs; the reviewed sync refuses a target that differs.
-- Only dokira.com identifies Dokira. The revantage.io SSP and the separate RevBid network
-- (revbid.net, RevMedia GmbH) also carry other companies' sites, so they are not aliases.
-- This writes no page registry row. ad-networks/dokira stays unpublished (404) until the
-- directory publisher creates and publishes it after the owner approves its copy.
BEGIN;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL lock_timeout = '10s';
SET LOCAL statement_timeout = '60s';

INSERT INTO public.ad_networks (
  slug, name, official_url, summary, manager_domains, ad_system_domains,
  program_signatures, identity_sources, identity_reviewed_at
) VALUES (
  'dokira',
  'Dokira',
  'https://dokira.com/publishers',
  'Managed ad monetization and Google AdX access for publishers.',
  ARRAY['dokira.com']::text[],
  ARRAY['dokira.com']::text[],
  '[]'::jsonb,
  '[{"url":"https://dokira.com/sellers.json","kind":"official_sellers_json"},{"url":"https://dokira.com/publishers","kind":"official_program"}]'::jsonb,
  '2026-12-08T00:00:00+00:00'
)
ON CONFLICT (slug) DO NOTHING;

DO $dokira_guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.ad_networks
    WHERE slug = 'dokira' AND name = 'Dokira'
      AND manager_domains = ARRAY['dokira.com']::text[]
      AND ad_system_domains = ARRAY['dokira.com']::text[]
      AND program_signatures = '[]'::jsonb
  ) THEN
    RAISE EXCEPTION 'public.ad_networks: dokira differs from the reviewed identity';
  END IF;
  IF EXISTS (SELECT 1 FROM public.stack127_pages WHERE slug = 'ad-networks/dokira' AND is_published) THEN
    RAISE EXCEPTION 'ad-networks/dokira must stay unpublished until its copy is approved';
  END IF;
END;
$dokira_guard$;

COMMIT;
