-- Remove six discontinued tools: three SaaS calculators and three KDP tools.
-- The deletion events stay queued so the cache worker confirms each URL is gone
-- and refreshes /saas-tools and /kdp-tools.
delete from public.stack127_tool_catalog_memberships
where tool_page_id in (select id from public.stack127_pages where slug in (
  'arpu-arpa-calculator', 'burn-multiple-calculator', 'revenue-churn-calculator',
  'kdp-book-title-analyzer', 'kdp-minimum-list-price-calculator', 'kdp-price-profit-calculator'));

delete from public.stack127_tool_pages
where page_id in (select id from public.stack127_pages where slug in (
  'arpu-arpa-calculator', 'burn-multiple-calculator', 'revenue-churn-calculator',
  'kdp-book-title-analyzer', 'kdp-minimum-list-price-calculator', 'kdp-price-profit-calculator'));

delete from public.stack127_pages
where slug in (
  'arpu-arpa-calculator', 'burn-multiple-calculator', 'revenue-churn-calculator',
  'kdp-book-title-analyzer', 'kdp-minimum-list-price-calculator', 'kdp-price-profit-calculator');

-- Update rounded tool counts in catalog titles: saas-tools (20 -> 17) and kdp-tools (17 -> 14).
update public.stack127_pages
set meta_title = '15+ free SaaS calculators for MRR, churn, LTV, and CAC'
where slug = 'saas-tools'
  and meta_title = '20+ free SaaS calculators for MRR, churn, LTV, and CAC';

update public.stack127_catalog_pages
set title = '15+ free <mark>SaaS calculators</mark> for revenue, churn, and growth'
where page_id = (select id from public.stack127_pages where slug = 'saas-tools')
  and title = '20+ free <mark>SaaS calculators</mark> for revenue, churn, and growth';

update public.stack127_pages
set meta_title = '10+ free KDP tools for royalties, covers, and listings'
where slug = 'kdp-tools'
  and meta_title = '15+ free KDP tools for royalties, covers, and listings';

update public.stack127_catalog_pages
set title = '10+ free <mark>KDP tools</mark> to set up, check, and price your book'
where page_id = (select id from public.stack127_pages where slug = 'kdp-tools')
  and title = '15+ free <mark>KDP tools</mark> to set up, check, and price your book';
