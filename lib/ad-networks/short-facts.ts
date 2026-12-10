// The short, scannable version of each network's joining rules and pay terms, for the network page.
// Each value is a few words. The full facts and their sources stay in network-facts.ts; keep the two
// in step when a network changes a rule. A list may be empty when the network publishes nothing.

export type AdNetworkShortFact = { label: string; value: string };
export type AdNetworkShortFacts = { join: AdNetworkShortFact[]; pay: AdNetworkShortFact[] };

// Keyed by network slug.
export const adNetworkShortFacts: Record<string, AdNetworkShortFacts> = {
  adapex: {
    join: [
      { label: "Google account", value: "Google Ad Manager through MCM" },
      { label: "How to apply", value: "Online sign-up form" },
      { label: "Contract", value: "No long-term contract to start" },
    ],
    pay: [
      { label: "Your share", value: "Set per publisher" },
      { label: "Pay day", value: "Net 60, paid monthly" },
    ],
  },
  aditude: { join: [{ label: "How to apply", value: "Book a demo or contact sales" }], pay: [] },
  adnimation: {
    join: [
      { label: "Traffic", value: "Large sites; no official number" },
      { label: "MAP traffic", value: "Reviewed, no pageview minimum" },
      { label: "Content", value: "No gambling, porn, drugs or similar" },
      { label: "Google policy", value: "Follow relevant Google guidelines" },
      { label: "Analytics", value: "Share analytics; link Ad Manager" },
    ],
    pay: [
      { label: "Pay day", value: "Standard: 35 days after month end" },
      { label: "Paid by", value: "US ACH, international wire, PayPal" },
    ],
  },
  adpushup: {
    join: [
      { label: "Ad revenue", value: "At least $5,000 a month (FAQ)" },
      { label: "Traffic", value: "No pageview minimum published" },
      { label: "How to apply", value: "Site review, then install code" },
      { label: "Content", value: "No illegal or infringing content" },
      { label: "Safety", value: "No porn, hate, fraud, invalid traffic" },
    ],
    pay: [
      { label: "Pay day", value: "45 days after month end; 2021 terms" },
      { label: "Minimum payout", value: "$50 USD or equivalent, 2021 terms" },
      { label: "Paid by", value: "Direct deposit, wire, PayPal" },
    ],
  },
  "amazon-publisher-services": {
    join: [
      { label: "How to apply", value: "Invite code, approved site" },
      { label: "Google account", value: "Ad Manager, direct or exclusive" },
      { label: "Visitors from", value: "Worldwide; demand varies by country" },
    ],
    pay: [
      { label: "Pay day", value: "Net 60" },
      { label: "Minimum payout", value: "$5 USD" },
      { label: "Fee", value: "10% on SSP and Amazon bid prices" },
    ],
  },
  "anymind-anymanager": {
    join: [
      { label: "How to apply", value: "Contact AnyMind, no sign-up" },
      { label: "Must connect", value: "AnyManager tag or app SDK" },
    ],
    pay: [
      { label: "Pay day", value: "60 days after month end" },
      { label: "Minimum payout", value: "USD 100, unless agreed otherwise" },
    ],
  },
  "buysellads-carbon-ads": {
    join: [
      { label: "Traffic", value: "10,000 monthly pageviews to start" },
      { label: "How to apply", value: "Invite-only, 7 business day reply" },
      { label: "Exclusivity", value: "Carbon must be the only ads" },
      { label: "Content", value: "Ad relevance and active upkeep" },
      { label: "Visitors from", value: "English-speaking; US, Canada, Europe" },
    ],
    pay: [
      { label: "Pay day", value: "Posted in 30 days, withdraw in 60" },
      { label: "Minimum payout", value: "$1 base; method minimums vary" },
      { label: "Paid by", value: "PayPal, check, wire transfer" },
    ],
  },
  clickio: {
    join: [
      { label: "Traffic", value: "Guide: 100K to 1M pageviews a month" },
      { label: "Ad revenue", value: "Over $500 a month if traffic is low" },
      { label: "Analytics", value: "Six months of reports" },
      { label: "Content", value: "Follow AdSense policies" },
      { label: "Revenue proof", value: "May need $500 a month for 3 months" },
    ],
    pay: [
      { label: "Your share", value: "Varies by demand partner" },
      { label: "Pay day", value: "Net 60" },
      { label: "Minimum payout", value: "$10 WebMoney; $100 ACH; $200 wire" },
      { label: "Paid by", value: "ACH, PayPal, wire" },
    ],
  },
  concert: { join: [{ label: "How to apply", value: "No public sign-up form" }], pay: [] },
  dokira: {
    join: [
      { label: "Traffic", value: "No rule; blog says about 500K views" },
      { label: "Visitors from", value: "Mostly big markets like US, UK" },
      { label: "Must connect", value: "One script tag and ads.txt lines" },
      { label: "How to apply", value: "Sign up, then a person reviews it" },
      { label: "Exclusivity", value: "Non-exclusive" },
    ],
    pay: [
      { label: "Your share", value: "80% of net revenue by default" },
      { label: "Pay day", value: "Net 60, after month end" },
      { label: "Minimum payout", value: "€100, or $100 if paid in USD" },
      { label: "Paid by", value: "Bank transfer through Stripe" },
    ],
  },
  ethicalads: {
    join: [
      { label: "Traffic", value: "At least 50,000 pageviews/month" },
      { label: "Content", value: "Developer-focused, meets policy" },
      { label: "How to apply", value: "Install ad client after applying" },
      { label: "Review", value: "Near 50K or fast-growing may qualify" },
    ],
    pay: [
      { label: "Your share", value: "70%" },
      { label: "Pay day", value: "Monthly, aiming for 15th" },
      { label: "Minimum payout", value: "$50" },
      { label: "Paid by", value: "PayPal, GitHub Sponsors" },
    ],
  },
  ezoic: {
    join: [
      { label: "Traffic", value: "New sites: 250K monthly active users" },
      { label: "Content", value: "Original, supported language" },
      { label: "Google account", value: "Follow Google and AdSense policies" },
      { label: "Analytics", value: "Connect Google Analytics" },
      { label: "Review", value: "Ezoic about 10 days, MCM up to 18" },
    ],
    pay: [
      { label: "Your share", value: "At least 82% display-ad revenue" },
      { label: "Pay day", value: "About 35 days after advertiser pay" },
      { label: "Minimum payout", value: "$20" },
      { label: "Paid by", value: "Wise, PayPal, Payoneer" },
    ],
  },
  freestar: {
    join: [
      { label: "Visitors from", value: "50%+ US, UK, Canada, NZ or Australia" },
      { label: "Traffic source", value: "At least 50% organic" },
      { label: "Content", value: "Original, long-form, brand-safe" },
      { label: "Analytics", value: "GA4, traffic/revenue; partner status" },
    ],
    pay: [],
  },
  "geniee-ssp": {
    join: [
      { label: "How to apply", value: "Signup with accurate site details" },
      { label: "Content", value: "No false, obscene, illegal content" },
      { label: "Integration", value: "Install and retain Geniee tags" },
    ],
    pay: [
      { label: "Pay day", value: "End of month 2 after calculation" },
      { label: "Minimum payout", value: "$100 PayPal/Payoneer; $200 wire" },
      { label: "Paid by", value: "Bank, PayPal, Payoneer" },
    ],
  },
  "google-adsense": {
    join: [
      { label: "Traffic", value: "No minimum on eligibility checklist" },
      { label: "Content", value: "Original, high-quality, policy-safe" },
      { label: "Google account", value: "No invalid-traffic or policy closure" },
      { label: "Applicant", value: "18+, or an adult applies for you" },
      { label: "Review", value: "Usually days, sometimes 2 to 4 weeks" },
    ],
    pay: [
      { label: "Your share", value: "80% after advertiser platform fee" },
      { label: "Pay day", value: "21st to 26th each month" },
      { label: "Minimum payout", value: "$100 USD or equivalent" },
      { label: "Paid by", value: "Check, EFT, Wire" },
    ],
  },
  infolinks: {
    join: [
      { label: "Traffic", value: "No pageview or visitor minimum" },
      { label: "Review", value: "Usually within 48 hours" },
      { label: "Content", value: "Not illegal, offensive or infringing" },
      { label: "Prior platform", value: "No termination in 24 months" },
      { label: "How to apply", value: "Install JavaScript after approval" },
    ],
    pay: [
      { label: "Your share", value: "70% In-Text, per 2015 deal" },
      { label: "Pay day", value: "45 days after month end" },
      { label: "Minimum payout", value: "$50 most; $100 wire/Western Union" },
      { label: "Paid by", value: "PayPal, bank wire, Payoneer" },
    ],
  },
  "journey-by-mediavine": {
    join: [
      { label: "Traffic", value: "5,000 sessions in 30 days" },
      { label: "Visitors from", value: "US, UK, Canada, Australia, Germany, France, Netherlands" },
      { label: "Site age", value: "Domain at least 4 months old" },
      { label: "How to apply", value: "Connect Google Analytics (GA4)" },
      { label: "Platform", value: "Not Wix or Blogspot" },
      { label: "Content", value: "Original, human-written, brand-safe" },
      { label: "Google account", value: "No active AdSense/Ad Exchange issues" },
    ],
    pay: [
      { label: "Your share", value: "70%" },
      { label: "Pay day", value: "Net 65" },
    ],
  },
  "media-net": {
    join: [
      { label: "Traffic", value: "Mostly organic, no published minimum" },
      { label: "Content", value: "Original, no restricted content" },
      { label: "Ads.txt", value: "Authorized ads.txt or app-ads.txt" },
      { label: "Prior provider", value: "No prior suspension or termination" },
    ],
    pay: [{ label: "Pay day", value: "Net 30, monthly on click revenue" }],
  },
  mediavine: {
    join: [
      { label: "Ad revenue", value: "$5,000 in annual ad revenue" },
      { label: "Content", value: "Original, brand-safe" },
      { label: "Google account", value: "Good standing, no policy issues" },
      { label: "Traffic", value: "Official: no traffic minimum" },
      { label: "Analytics", value: "Read-only Google Analytics access" },
    ],
    pay: [
      { label: "Your share", value: "75% to 90% by tier; old deals differ" },
      { label: "Pay day", value: "65 days after month end" },
      { label: "Minimum payout", value: "$100; $200 eCheck or local" },
      { label: "Paid by", value: "PayPal, ACH, Wise" },
    ],
  },
  mgid: {
    join: [
      { label: "Traffic", value: "3,000 unique a day or 90,000 a month" },
      { label: "Content", value: "At least 10 articles" },
      { label: "Review", value: "Email reply within 24 hours" },
      { label: "How to apply", value: "Install MGID ad-unit code" },
    ],
    pay: [
      { label: "Your share", value: "65% in the Brazil offer" },
      { label: "Pay day", value: "Net 30 after payment, Brazil offer" },
      { label: "Minimum payout", value: "$50 to $1,000, by method" },
      { label: "Paid by", value: "Paymaster24, PayPal, Tipalti" },
    ],
  },
  "monetizemore-pubguru": {
    join: [
      { label: "Ad revenue", value: "$5,000 a month" },
      { label: "Traffic", value: "2 million pageviews a month" },
    ],
    pay: [{ label: "Your share", value: "Custom, performance-based" }],
  },
  monumetric: {
    join: [
      { label: "Traffic", value: "Propel: 10K to 80K pageviews a month" },
      { label: "Visitors from", value: "50%+ from US, UK, Australia, Canada" },
      { label: "Content", value: "English; no pornography, drugs, hate" },
      { label: "Propel setup", value: "WordPress/Blogger, 300px sidebar, $99 fee" },
    ],
    pay: [
      { label: "Pay day", value: "Net 60, first 10 business days" },
      { label: "Minimum payout", value: "$10, balance carries forward" },
      { label: "Paid by", value: "Direct deposit in US, PayPal abroad" },
    ],
  },
  "newor-media": {
    join: [
      { label: "Traffic", value: "Elevate: no minimum; review required" },
      { label: "Traffic tiers", value: "60K and 420K US pageviews/month" },
      { label: "Content", value: "English site per Elevate FAQ" },
      { label: "Google account", value: "Google Ad Manager account" },
      { label: "Review", value: "Manual; exclusivity required" },
    ],
    pay: [
      { label: "Pay day", value: "Net 30 FAQ; Net 45 agreement" },
      { label: "Paid by", value: "PayPal, Payoneer, wire transfer" },
    ],
  },
  nitropay: {
    join: [
      { label: "Traffic", value: "100,000 pageviews a month (blog FAQ)" },
      { label: "Visitors from", value: "Reviewed; regions not listed" },
      { label: "Content", value: "Bars adult, illegal, violent; 1% IVT cap" },
      { label: "Google account", value: "Ad Manager network code needed" },
      { label: "Analytics", value: "GA4 access speeds review" },
    ],
    pay: [
      { label: "Pay day", value: "Net 7" },
      { label: "Minimum payout", value: "No fixed minimum; exceed fee" },
      { label: "Paid by", value: "ACH, SEPA, SWIFT wire" },
    ],
  },
  "opti-digital": {
    join: [
      { label: "Traffic", value: "No numeric minimum published" },
      { label: "How to apply", value: "Demand Hub: CMP, ads.txt, bidders" },
      { label: "Referral", value: "Referral: 3 months live, 3 ads/page" },
    ],
    pay: [
      { label: "Pay day", value: "Net 45" },
      { label: "Your share", value: "Share of gross programmatic revenue" },
    ],
  },
  playwire: {
    join: [
      { label: "Traffic", value: "500K pageviews; apps: 1K daily users" },
      { label: "Visitors from", value: "20%+ US for higher earnings" },
      { label: "Content", value: "Unique, original; IVT 7% or lower" },
      { label: "Google account", value: "Not blacklisted by Google or others" },
      { label: "Must connect", value: "Playwire SDK; no AdSense or AdX" },
    ],
    pay: [
      { label: "Your share", value: "50% direct; 75% indirect sales" },
      { label: "Pay day", value: "60 days after month end" },
    ],
  },
  pubfuture: {
    join: [
      { label: "Traffic", value: "100,000 pageviews a month" },
      { label: "Content", value: "Safe content, no nudity" },
      { label: "Setup", value: "Add PubFuture lines to ads.txt" },
      { label: "How to apply", value: "Create account, submit for review" },
    ],
    pay: [{ label: "Pay day", value: "30 days after month end" }],
  },
  pubgalaxy: { join: [{ label: "Status", value: "Redirects to Improve Digital" }], pay: [] },
  publift: {
    join: [
      { label: "Ad revenue", value: "More than $2,000 USD a month" },
      { label: "Traffic", value: "500K monthly pageviews; secondary" },
      { label: "Content", value: "Original, brand-safe" },
      { label: "How to apply", value: "Enquiry form: revenue, traffic" },
    ],
    pay: [
      { label: "Your share", value: "80/20 guide; order sets actual split" },
      { label: "Pay day", value: "Google Net 30, other Net 90" },
      { label: "Minimum payout", value: "$200 USD" },
      { label: "Paid by", value: "Bank transfer" },
    ],
  },
  publir: {
    join: [
      { label: "Traffic", value: "No traffic limit" },
      { label: "How to apply", value: "Install software and ad tags" },
      { label: "Exclusivity", value: "Non-exclusive" },
      { label: "Notice", value: "30 days' notice, either party" },
    ],
    pay: [
      { label: "Pay day", value: "At least monthly, Net 60" },
      { label: "Your share", value: "85% of programmatic, before costs" },
      { label: "Custom ads", value: "50/50" },
      { label: "Crowdfunding", value: "Publir retains 15%" },
    ],
  },
  "publisher-collective": {
    join: [
      { label: "Traffic", value: "3M monthly views outside core genres" },
      { label: "Content", value: "Unique, high-quality, no bots" },
      { label: "Must connect", value: "Install their JavaScript tags" },
      { label: "How to apply", value: "Send a partner enquiry" },
    ],
    pay: [
      { label: "Your share", value: "Set individually in the agreement" },
      { label: "Pay day", value: "After advertiser pays, no fixed date" },
      { label: "Minimum payout", value: "€500" },
      { label: "Paid by", value: "Bank transfer in GBP, EUR, USD" },
    ],
  },
  pubnation: { join: [{ label: "Status", value: "No longer available" }], pay: [] },
  pubpower: {
    join: [
      { label: "Traffic", value: "No strict rule; old guide said 100K" },
      { label: "Content", value: "Follow policy; no pop-ups/redirects" },
      { label: "Must connect", value: "Add ads.txt lines and install ad tag" },
      { label: "How to apply", value: "Create account, add domain, wait" },
      { label: "Restricted", value: "Limits explicit, violent or gambling" },
      { label: "Legal", value: "Illegal/infringing restricted" },
    ],
    pay: [
      { label: "Your share", value: "Essential: tailored; Advanced: none" },
      { label: "Pay day", value: "Net 0 above $3K; otherwise Net 30" },
      { label: "Minimum payout", value: "$1K bank; $100 PayPal; $50 Payoneer" },
      { label: "Paid by", value: "Bank, PayPal, Payoneer" },
    ],
  },
  raptive: {
    join: [
      { label: "Traffic", value: "25,000+ pageviews a month" },
      { label: "Visitors from", value: "40% to 50% from US, UK, CA, NZ, AU" },
      { label: "Content", value: "Original, human-led content" },
      { label: "Analytics", value: "Read-only Google Analytics" },
      { label: "Site age", value: "At least six months" },
    ],
    pay: [
      { label: "Your share", value: "75%" },
      { label: "Pay day", value: "15th; Net 45" },
      { label: "Minimum payout", value: "$25; $100 for wire transfer" },
      { label: "Paid by", value: "US direct deposit, eCheck, PayPal" },
    ],
  },
  refinery89: {
    join: [
      { label: "Visitors from", value: "Worldwide" },
      { label: "Must connect", value: "Single Tag for sites, SDK for apps" },
      { label: "How to apply", value: "Get Started form: pageviews, country" },
    ],
    pay: [
      { label: "Pay day", value: "Ask your Publisher Success Manager" },
      { label: "Minimum payout", value: "€250 or $250 a month, by region" },
      { label: "Paid by", value: "Bank transfer, eCheck, PayPal" },
    ],
  },
  revcontent: {
    join: [
      { label: "Traffic", value: "No minimum pageviews" },
      { label: "Content", value: "No porn, obscene drugs or gambling" },
      { label: "How to apply", value: "Domain approval, then widget code" },
      { label: "Review", value: "Human review, no timing given" },
      { label: "Legal", value: "No illegal or infringing content" },
    ],
    pay: [
      { label: "Minimum payout", value: "$250 in agreement" },
      { label: "Method minimum", value: "$100 ACH, $100 PayPal, $1,000 wire" },
      { label: "Paid by", value: "ACH, PayPal, wire" },
      { label: "Your share", value: "Set in account or order terms" },
    ],
  },
  setupad: {
    join: [
      { label: "Traffic", value: "Self-Serve: 10M+ visits/month" },
      { label: "Visitors from", value: "Mainly US, UK, Canada, Australia" },
      { label: "Content", value: "Low-quality sites not accepted" },
      { label: "Google account", value: "Own Ad Manager, Self-Serve" },
      { label: "How to apply", value: "Online form, Self-Serve only" },
    ],
    pay: [
      { label: "Fee terms", value: "20% reseller; direct €0.05 CPM" },
      { label: "Pay day", value: "Net 60 managed" },
      { label: "Minimum payout", value: "$100 for managed service" },
      { label: "Paid by", value: "Bank, PayPal, Payoneer" },
    ],
  },
  "she-media": {
    join: [
      { label: "Traffic", value: "50K standard; smaller sites reviewed" },
      { label: "Visitors from", value: "At least 30% US" },
      { label: "Site age", value: "At least 90 days" },
      { label: "Contract", value: "Exclusive banners; 12-mo auto-renew" },
      { label: "Content", value: "Original, brand-safe; AI disclosure" },
      { label: "Analytics", value: "Google Analytics access" },
    ],
    pay: [
      { label: "Your share", value: "2023: 75% open; up to 75% direct/PMP" },
      { label: "Pay day", value: "35 days after month end" },
      { label: "Minimum payout", value: "$20" },
      { label: "Paid by", value: "ACH, check, PayPal" },
    ],
  },
  "snack-media": {
    join: [
      { label: "Traffic", value: "No minimum in standard deal" },
      { label: "Referral", value: "1 million impressions" },
      { label: "Content", value: "No porn, hate, illegal or infringing" },
      { label: "Analytics", value: "Share live traffic stats" },
      { label: "Setup", value: "Tags live 14 days from agreement" },
    ],
    pay: [{ label: "Pay day", value: "Within 30 days after funds arrive" }],
  },
  sovrn: {
    join: [
      { label: "Traffic", value: "Ad Exchange: over 100K visits/month" },
      { label: "Content", value: "Published in last 4 months" },
      { label: "Must connect", value: "Business domain; current ads.txt" },
      { label: "Review", value: "No fixed estimate" },
      { label: "How to apply", value: "Create platform account first" },
    ],
    pay: [
      { label: "Minimum payout", value: "$25; $50 for wire" },
      { label: "Paid by", value: "PayPal, ACH, wire" },
    ],
  },
  sparteo: {
    join: [
      { label: "Traffic", value: "No traffic minimum published" },
      { label: "How to apply", value: "Contact sales, no self-serve sign-up" },
    ],
    pay: [],
  },
  taboola: {
    join: [
      { label: "Traffic", value: "No traffic minimum" },
      { label: "Content", value: "Own or licensed, follow policy" },
      { label: "How to apply", value: "Install Taboola widget code" },
      { label: "Applicant age", value: "At least 18 years old" },
      { label: "Review", value: "Reply within 48 hours" },
    ],
    pay: [
      { label: "Your share", value: "Set in publisher Order" },
      { label: "Pay day", value: "45 days after launch month end" },
      { label: "Paid by", value: "Payoneer, most publishers" },
    ],
  },
  teads: {
    join: [{ label: "How to apply", value: "Partnerships via sales team" }],
    pay: [
      { label: "Your share", value: "Varies by contract" },
      { label: "Pay day", value: "Set in contract" },
    ],
  },
  "the-moneytizer": {
    join: [
      { label: "Traffic", value: "300K organic unique visitors/30 days" },
      { label: "Visitors from", value: "US, UK or Canada" },
      { label: "Content", value: "Own domain and server access" },
      { label: "Must connect", value: "Install ads.txt and ad tags" },
      { label: "How to apply", value: "Register, add site, quality review" },
    ],
    pay: [
      { label: "Your share", value: "At least 70% of pre-tax billings" },
      { label: "Pay day", value: "60 days after invoice issue" },
      { label: "Minimum payout", value: "€50 or $50, market-specific" },
      { label: "Paid by", value: "Bank transfer, PayPal" },
    ],
  },
  venatus: {
    join: [
      { label: "Review", value: "Must pass human audit" },
      { label: "Content", value: "No hate or adult content" },
      { label: "Restricted content", value: "No drugs, tobacco or firearms" },
      { label: "Security", value: "No illegal filesharing or hacking" },
    ],
    pay: [],
  },
};
