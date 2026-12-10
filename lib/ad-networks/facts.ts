// Network facts that change rarely: joining rules and pay terms, with sources.
// The page shows these numbers; the MDX words never repeat them. Use null for
// anything the network does not publish, and the page shows "Not public".

export type AdNetworkKeyNumber = {
  label: string; // "Sessions to join", "Your share", "Paid"
  value: string; // "50,000", "75%", "Net 65"
  note?: string; // "a month", "of ad revenue"
  sourceUrl: string;
};

export type AdNetworkFacts = {
  checkedAt: string; // YYYY-MM-DD, the day the sources were read
  keyNumbers: AdNetworkKeyNumber[]; // up to three, most useful first
  joining: { label: string; value: string; note?: string; sourceUrl: string | null }[];
  // Monthly, for sorting by how easy a network is to join. 0 only when the network says it has no
  // minimum; null when it publishes none. `label` keeps the network's own wording, such as
  // "More than 100,000 visits a month", wherever the rule is shown.
  minTraffic: {
    amount: number;
    unit: "sessions" | "pageviews" | "visitors" | "visits" | "monthly active users";
    label?: string;
  } | null;
  // The joining rule in one phrase, for a rule with alternative ways in that a single number would
  // drop, such as "$5,000 ad revenue or 2 million pageviews a month". Shown before any other rule.
  joinSummary?: string;
  revenueShare: string | null;
  paymentTerms: string | null;
  paymentThreshold: string | null;
  paymentMethods: string[];
  sources: { label: string; url: string }[];
};

// Keyed by network slug.
export const adNetworkFacts: Record<string, AdNetworkFacts> = {
  adapex: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Pay day",
        value: "Net 60",
        note: "Adapex publishes a revenue-share model but does not publish its payout minimum or exact share.",
        sourceUrl: "https://adapex.io/faqs/",
      },
    ],
    joining: [
      {
        label: "Application",
        value:
          "The sign-up form asks for monthly revenue, monthly pageviews, and share of US traffic",
        note: "Adapex doesn't say what numbers it accepts.",
        sourceUrl: "https://adapex.io/get-in-touch/",
      },
      {
        label: "Traffic",
        value: "No minimum published. Adapex pitches itself to mid-sized publishers.",
        sourceUrl: "https://adapex.io/faqs/",
      },
      {
        label: "Must connect",
        value: "Google Ad Manager through MCM",
        note: "Adapex says it works with existing AdSense, AdX and Prebid.",
        sourceUrl: "https://adapex.io/faqs/",
      },
      {
        label: "Contract",
        value: "No long-term contract required to start; longer terms can be offered",
        sourceUrl: "https://adapex.io/faqs/",
      },
    ],
    revenueShare:
      "Revenue share; the specific percentage is agreed with each publisher and is not public",
    paymentTerms: "Net 60, paid monthly by the payment method you set up",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Publisher FAQ", url: "https://adapex.io/faqs/" },
      { label: "Contact", url: "https://adapex.io/get-in-touch/" },
    ],
    minTraffic: null,
  },
  aditude: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Application",
        value: "Book a demo or contact sales. There's no self-serve sign-up.",
        note: "Aditude covers websites and apps, with service set up for each publisher.",
        sourceUrl: "https://www.aditude.com/contact",
      },
      {
        label: "Traffic",
        value: "No traffic minimum published.",
        sourceUrl: "https://www.aditude.com/case-studies",
      },
      {
        label: "Publisher types",
        value: "Case studies cover media, gaming, audio and apps.",
        sourceUrl: "https://www.aditude.com/case-studies",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "Aditude publisher guidance",
        url: "https://www.aditude.com/blog/the-5-questions-every-publisher-should-ask-their-monetization-partner",
      },
      { label: "Publisher platform", url: "https://www.aditude.com/" },
      { label: "Website terms", url: "https://www.aditude.com/policies/terms" },
      { label: "Case studies", url: "https://www.aditude.com/case-studies" },
      { label: "Dexerto case study", url: "https://www.aditude.com/case-studies/dexerto" },
      { label: "Publisher contact", url: "https://www.aditude.com/contact" },
    ],
    minTraffic: null,
  },
  adnimation: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Pay day",
        value: "Net 35",
        note: "For the standard managed service. MAP has its own terms.",
        sourceUrl: "https://www.adnimation.com/faqs/",
      },
    ],
    joining: [
      {
        label: "Standard traffic",
        value: "Large sites; no official number.",
        note: "Adnimation's CEO once called 1 to 20 million monthly visitors its sweet spot. That's not a cutoff.",
        sourceUrl:
          "https://www.adnimation.com/adnimation-co-founder-talks-plans-for-growth-with-mergermarket/",
      },
      {
        label: "MAP traffic",
        value: "No pageview minimum; every site is reviewed.",
        sourceUrl: "https://www.adnimation.com/map/",
      },
      {
        label: "Content",
        value: "No gambling, pornography, drugs or similar content.",
        sourceUrl: "https://www.adnimation.com/faqs/",
      },
      {
        label: "Google standing",
        value: "Follow relevant Google policy guidelines",
        sourceUrl: "https://www.adnimation.com/faqs/",
      },
      {
        label: "Must connect",
        value:
          "Share analytics access and connect Google Ad Manager, or have one created; install the ad code",
        sourceUrl: "https://www.adnimation.com/faqs/",
      },
    ],
    revenueShare: "Revenue share; the percentage isn't public",
    paymentTerms: "Net 35 after month end",
    paymentThreshold: null,
    paymentMethods: ["ACH (US)", "International wire", "PayPal by arrangement"],
    sources: [
      { label: "Publisher FAQ", url: "https://www.adnimation.com/faqs/" },
      { label: "MAP program", url: "https://www.adnimation.com/map/" },
      { label: "MAP terms", url: "https://www.adnimation.com/map-terms-conditions/" },
      {
        label: "Co-founder interview",
        url: "https://www.adnimation.com/adnimation-co-founder-talks-plans-for-growth-with-mergermarket/",
      },
      { label: "Case study", url: "https://www.adnimation.com/case-study/" },
    ],
    minTraffic: null,
  },
  adpushup: {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Ad revenue to join",
        value: "$5,000/month",
        note: "Existing monthly ad revenue minimum from AdPushup's official FAQ.",
        sourceUrl: "https://adpushup.com/frequently-asked-questions",
      },
      {
        label: "Payment minimum",
        value: "$50 USD or equivalent",
        note: "Monthly minimum in the terms revised April 20, 2021.",
        sourceUrl: "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
      },
      {
        label: "Pay day",
        value: "Within 45 days after month-end",
        note: "From the terms revised April 20, 2021.",
        sourceUrl: "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
      },
    ],
    joining: [
      {
        label: "Revenue",
        value: "At least $5,000 a month in existing ad revenue, per AdPushup's official FAQ.",
        note: "An older AdPushup blog post mentions $3,000 a month; the FAQ states $5,000.",
        sourceUrl: "https://adpushup.com/frequently-asked-questions",
      },
      {
        label: "Traffic",
        value: "No pageview minimum published.",
        note: "AdPushup evaluates baseline ad revenue rather than a pageview cutoff.",
        sourceUrl: "https://adpushup.com/frequently-asked-questions",
      },
      {
        label: "Application",
        value: "Submit your site for review, then install the approved code.",
        sourceUrl: "https://www.adpushup.com/publisher/get-started/",
      },
      {
        label: "Content",
        value:
          "No illegal, pornographic, hateful, fraudulent, or infringing content; no invalid activity",
        sourceUrl: "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
      },
      {
        label: "Must connect",
        value: "Install AdPushup code on approved sites",
        note: "AdPushup can approve or reject a site.",
        sourceUrl: "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
      },
    ],
    revenueShare: "Set in a separate publisher agreement; not public",
    paymentTerms: "Within 45 days after month-end, from the terms revised April 20, 2021",
    paymentThreshold: "$50 USD or equivalent, from the terms revised April 20, 2021",
    paymentMethods: ["Direct deposit", "Wire transfer", "PayPal"],
    sources: [
      {
        label: "AdPushup FAQ",
        url: "https://adpushup.com/frequently-asked-questions",
      },
      {
        label: "AdPushup blog: ad networks for small publishers",
        url: "https://www.adpushup.com/blog/best-ad-networks-for-small-publishers/",
      },
      {
        label: "Terms (revised 2021)",
        url: "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
      },
      { label: "Onboarding", url: "https://www.adpushup.com/publisher/get-started/" },
    ],
    joinSummary: "$5,000 a month in ad revenue",
    minTraffic: null,
  },
  "amazon-publisher-services": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "UAM fee",
        value: "10%",
        note: "The current UAM page states a 10% transaction fee from SSP and Amazon bid prices before the auction.",
        sourceUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
      {
        label: "Payment minimum",
        value: "$5 USD",
        note: "From the current UAM page.",
        sourceUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
      {
        label: "Pay day",
        value: "Net 60",
        note: "From the current UAM page.",
        sourceUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
    ],
    joining: [
      {
        label: "Application",
        value: "Invitation only. You need an invite code and an approved site.",
        sourceUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
      {
        label: "Must connect",
        value: "Google Ad Manager. You must represent the site directly or exclusively.",
        sourceUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
      {
        label: "Geography",
        value: "Worldwide availability; bidder demand varies by country.",
        sourceUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
    ],
    revenueShare: null,
    paymentTerms: "Net 60",
    paymentThreshold: "$5 USD",
    paymentMethods: [],
    sources: [
      {
        label: "UAM FAQ / fee terms",
        url: "https://aps.amazon.com/aps/wp-content/uploads/2023/01/aps_uam_update_011123-FINAL.pdf",
      },
      {
        label: "Current UAM page",
        url: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      },
    ],
    minTraffic: null,
  },
  "anymind-anymanager": {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Product fit",
        value:
          "Ads for websites and apps, with 150+ ad partners, an app SDK, video, and private marketplace deals.",
        sourceUrl: "https://anymindgroup.com/products/anymanager/",
      },
      {
        label: "Application",
        value: "Contact AnyMind. There's no self-serve sign-up.",
        sourceUrl: "https://anymindgroup.com/products/anymanager/",
      },
      {
        label: "Regional fit",
        value: "Mainly Asia-Pacific, with wider coverage on offer.",
        sourceUrl: "https://anymindgroup.com/case-study/?business=publishergrowth&pa=2",
      },
      {
        label: "Must connect",
        value: "AnyManager tag for web or SDK for apps",
        sourceUrl: "https://anymindgroup.com/news/press-release/anymanagergames-launch/",
      },
    ],
    revenueShare: "Fixed percentage agreed per publisher; not public",
    paymentTerms:
      "If AnyMind is responsible for payment, it uses commercially reasonable efforts to pay within 60 days after month-end, subject to reconciliation and required documents.",
    paymentThreshold: "USD 100 unless otherwise agreed in writing",
    paymentMethods: [],
    sources: [
      { label: "AnyMind IR FAQ", url: "https://anymindgroup.com/ir/faq/" },
      { label: "AnyManager overview", url: "https://anymindgroup.com/news/press-release/11388/" },
      {
        label: "AnyManager Games launch and SDK",
        url: "https://anymindgroup.com/news/press-release/anymanagergames-launch/",
      },
      {
        label: "AnyManager AI reporting and integration overview",
        url: "https://anymindgroup.com/news/press-release/anymanager-ai-reporting-agent",
      },
      { label: "AnyManager product", url: "https://anymindgroup.com/products/anymanager/" },
      {
        label: "Publisher cases",
        url: "https://anymindgroup.com/case-study/?business=publishergrowth&pa=2",
      },
      { label: "AnyManager terms", url: "https://anymanager.io/terms-of-service/" },
    ],
    minTraffic: null,
  },
  "buysellads-carbon-ads": {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Traffic to apply",
        value: "10,000",
        note: "pageviews in the last 30 days.",
        sourceUrl: "https://www.carbonads.net/faq",
      },
      {
        label: "Withdrawal balance",
        value: "$1",
        note: "Method minimums: $20 PayPal, $50 check, $500 wire; fees may apply.",
        sourceUrl: "https://www.carbonads.net/faq",
      },
      {
        label: "Earnings timing",
        value: "30 / 60 days",
        note: "Posted within 30 days of month-end; withdrawable within 60 days.",
        sourceUrl: "https://www.carbonads.net/faq",
      },
    ],
    joining: [
      {
        label: "Application",
        value: "Invite-only; replies within 7 business days.",
        note: "Carbon checks traffic, ad relevance, upkeep, and its own capacity.",
        sourceUrl: "https://www.carbonads.net/faq",
      },
      {
        label: "Audience",
        value:
          "English-speaking developer and design audiences. Demand is strongest in the US, Canada, and Europe.",
        note: "Other regions depend on demand. There's no fixed country list.",
        sourceUrl: "https://www.carbonads.net/faq",
      },
      {
        label: "Exclusivity",
        value: "Carbon must be the only ads on the site, with nothing filling unsold space.",
        sourceUrl: "https://www.carbonads.net/faq",
      },
      {
        label: "Traffic",
        value: "Applications start at 10,000 monthly pageviews.",
        sourceUrl: "https://www.carbonads.net/join",
      },
      {
        label: "Content",
        value: "Sites are reviewed for ad relevance and whether they are actively maintained",
        sourceUrl: "https://www.carbonads.net/faq",
      },
      {
        label: "Must connect",
        value: "Use the Carbon Tag or API",
        sourceUrl: "https://www.buysellads.com/publishers",
      },
    ],
    revenueShare: null,
    paymentTerms: "Earnings posted monthly within 30 days; withdrawal within 60 days",
    paymentThreshold: "$1, then each payment method's own minimum",
    paymentMethods: ["PayPal", "Check", "Wire transfer", "Open Collective, quarterly by request"],
    sources: [
      { label: "FAQ", url: "https://www.carbonads.net/faq" },
      { label: "Join", url: "https://www.carbonads.net/join" },
      { label: "Placement policy", url: "https://www.carbonads.net/placement-policy" },
      { label: "Carbon API guide", url: "https://www.carbonads.net/docs" },
      { label: "BuySellAds publisher page", url: "https://www.buysellads.com/publishers" },
      { label: "About", url: "https://www.carbonads.net/about" },
    ],
    minTraffic: {
      amount: 10000,
      unit: "pageviews",
      label: "Applications start at 10,000 monthly pageviews",
    },
  },
  clickio: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Traffic guide",
        value: "100,000–1,000,000 monthly pageviews",
        note: "For the Fully Managed plan; varies by country. Meeting it doesn't guarantee approval.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Smaller sites",
        value: ">$500 monthly ad revenue",
        note: "Below the traffic guide. You may need to show this for 3 months in a row.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Pay day",
        value: "Net 60",
        sourceUrl: "https://docs.clickio.com/books/get-started/page/payments-billing",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "100,000 pageviews a month for the UK, France, US, Australia, and Canada; 250,000 for Italy and Spain; 300,000 for the rest of Europe; 500,000 for Portugal; 750,000 for Brazil, Colombia, and Mexico; 1 million for the rest of Latin America and the world.",
        note: "Clickio calls these a guide, not a strict cutoff.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Revenue alternative",
        value: "More than $500 a month in ad revenue, if you're below the traffic guide",
        note: "Clickio may ask you to show at least $500 in each of three months in a row.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Verification",
        value:
          "Six months of Google Analytics reports may be used if other checks aren't available.",
        note: "This is proof of traffic, not a rule on site age.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Technical",
        value: "An ads.txt file, an IAB-approved consent tool (CMP), and over 50% viewability.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Visitor location",
        value: "Sanctioned countries excluded",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Content",
        value: "Follow AdSense policies and third-party rights rules",
        note: "Adult, shocking, or racially intolerant content cannot be monetized.",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
    ],
    joinSummary: "Pageview guide varies by country, or more than $500 a month in ad revenue",
    revenueShare: "Varies with each demand partner's rates",
    paymentTerms: "Net 60",
    paymentThreshold:
      "$100 by ACH, eCheck, SEPA, check, or PayPal; $200 by wire; $10 by WebMoney; £100 by Payoneer",
    paymentMethods: ["ACH", "eCheck", "SEPA", "Wire", "Check", "PayPal", "WebMoney", "Payoneer"],
    sources: [
      {
        label: "Entry standards",
        url: "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
      },
      {
        label: "Payments",
        url: "https://docs.clickio.com/books/get-started/page/payments-billing",
      },
      { label: "Publisher agreement", url: "https://legal.clickio.com/PublisherAgreement/" },
      {
        label: "How to join Clickio",
        url: "https://docs.clickio.com/books/get-started/chapter/how-to-join-clickio",
      },
    ],
    minTraffic: null,
  },
  concert: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Product",
        value: "An ad exchange (SSP) run by publishers, for premium publisher ad space.",
        sourceUrl:
          "https://www.voxmedia.com/2022/6/7/23157157/vox-media-concert-ssp-publisher-led-supply-side-platform-trade-desk-as-an-exclusive-launch-partner/",
      },
      {
        label: "Application",
        value: "No public sign-up form or requirements.",
        note: "Concert's published terms are for advertisers.",
        sourceUrl: "https://admanager.concert.io/terms",
      },
      {
        label: "Publisher fit",
        value: "Launch partners were large media groups. Concert doesn't publish a minimum size.",
        sourceUrl:
          "https://www.voxmedia.com/about-vox-media/2018/5/31/17413008/top-digital-publishers-join-concert-to-create-largest-premium-advertising-marketplace-online/",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "SSP launch",
        url: "https://www.voxmedia.com/2022/6/7/23157157/vox-media-concert-ssp-publisher-led-supply-side-platform-trade-desk-as-an-exclusive-launch-partner/",
      },
      { label: "Advertiser terms", url: "https://admanager.concert.io/terms" },
      {
        label: "Concert media kit",
        url: "https://cdn.vox-cdn.com/uploads/chorus_asset/file/22462899/Media_Kit_April_2021pdf.pdf",
      },
      {
        label: "Publisher group",
        url: "https://www.voxmedia.com/about-vox-media/2018/5/31/17413008/top-digital-publishers-join-concert-to-create-largest-premium-advertising-marketplace-online/",
      },
    ],
    minTraffic: null,
  },
  dokira: {
    checkedAt: "2026-12-08",
    keyNumbers: [
      {
        label: "Blog traffic guide",
        value: "About 500,000",
        note: "monthly pageviews or more, from Dokira's blog in October 2026. Not a cutoff.",
        sourceUrl: "https://dokira.com/blog/adsense-alternative-high-traffic",
      },
      {
        label: "Your share",
        value: "80%",
        note: "of net revenue by default, in the publisher terms; another share can be agreed in writing",
        sourceUrl: "https://dokira.com/agb",
      },
      {
        label: "Pay day",
        value: "Net 60",
        note: "60 days after month end",
        sourceUrl: "https://dokira.com/agb",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "No traffic minimum on the publisher page, FAQ, or policies. Dokira's blog says it generally works with sites of roughly 500,000 monthly pageviews or more on their own domain.",
        note: "Blog guidance from October 2026, not a published rule.",
        sourceUrl: "https://dokira.com/blog/adsense-alternative-high-traffic",
      },
      {
        label: "Visitor location",
        value: "Most traffic from tier-one markets",
        note: "Dokira doesn't define tier-one. Its blog gives the US, UK, Canada, Australia, and Western Europe as examples.",
        sourceUrl: "https://dokira.com/publishers",
      },
      {
        label: "Content",
        value:
          "Original editorial, commerce, or tool content on a site you own. No arbitrage or made-for-advertising pages.",
        note: "Sexually explicit material or nudity, illegal, hateful, and pirated content is barred, and so are sites selling weapons, drugs, tobacco, or counterfeit goods. Gambling only if licensed and agreed in advance. No sites aimed at children under 16.",
        sourceUrl: "https://dokira.com/richtlinien",
      },
      {
        label: "Must connect",
        value: "Add one Dokira script tag and its ads.txt lines",
        sourceUrl: "https://dokira.com/faq",
      },
      {
        label: "Application",
        value:
          "Create an account with your site, name, and email. A person reviews the site, and nothing serves until it's approved.",
        sourceUrl: "https://dokira.com/apply",
      },
      {
        label: "Exclusivity",
        value: "No exclusivity",
        note: "The tag and ads.txt lines must stay in place for the contract term.",
        sourceUrl: "https://dokira.com/publishers",
      },
      {
        label: "Notice",
        value: "Either side can end it, or remove one site, with 30 days' notice by email",
        sourceUrl: "https://dokira.com/agb",
      },
    ],
    revenueShare:
      "80% of net revenue by default, per the publisher terms; another share can be agreed in writing",
    paymentTerms: "Net 60: payable 60 days after month end",
    paymentThreshold:
      "€100, or $100 for publishers paid in US dollars; smaller amounts carry forward",
    paymentMethods: ["Bank transfer through Stripe"],
    sources: [
      { label: "For publishers", url: "https://dokira.com/publishers" },
      { label: "Publisher FAQ", url: "https://dokira.com/faq" },
      { label: "Publisher terms (AGB)", url: "https://dokira.com/agb" },
      { label: "Publisher policies", url: "https://dokira.com/richtlinien" },
      { label: "Ad formats", url: "https://dokira.com/ad-formats" },
      { label: "Demand partners", url: "https://dokira.com/demand" },
      {
        label: "2026 blog post with traffic guidance",
        url: "https://dokira.com/blog/adsense-alternative-high-traffic",
      },
      { label: "Create account", url: "https://dokira.com/apply" },
    ],
    minTraffic: null,
  },
  ethicalads: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Traffic",
        value: "50,000 monthly pageviews",
        sourceUrl: "https://www.ethicalads.io/publishers/faq/",
      },
      {
        label: "Share",
        value: "70%",
        note: "From the publisher policy.",
        sourceUrl: "https://www.ethicalads.io/publisher-policy/",
      },
      {
        label: "Payment minimum",
        value: "$50",
        note: "Paid monthly, aiming for the 15th.",
        sourceUrl: "https://www.ethicalads.io/publisher-policy/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "At least 50,000 pageviews a month.",
        sourceUrl: "https://www.ethicalads.io/publishers/faq/",
        note: "Developer sites close to it, or growing fast, may get an exception.",
      },
      {
        label: "Audience",
        value: "Developer-focused: software, OSS, DevOps, security, data science.",
        sourceUrl: "https://www.ethicalads.io/publisher-guide/",
      },
      {
        label: "Placement",
        value: "One EthicalAds placement per page, with no competing ad on the same page.",
        sourceUrl: "https://www.ethicalads.io/publisher-policy/",
      },
      {
        label: "Content",
        value: "Developer-focused sites that meet the publisher policy",
        note: "The policy sets ad placement and click-through requirements",
        sourceUrl: "https://www.ethicalads.io/publishers/faq/",
      },
      {
        label: "Must connect",
        value: "Install the EthicalAds ad client after applying",
        sourceUrl: "https://www.ethicalads.io/publisher-guide/",
      },
    ],
    revenueShare: "70%",
    paymentTerms: "Monthly, aiming for the 15th",
    paymentThreshold: "$50",
    paymentMethods: [
      "PayPal",
      "Open Collective",
      "GitHub Sponsors",
      "Stripe Connect/bank transfer",
    ],
    sources: [
      { label: "FAQ", url: "https://www.ethicalads.io/publishers/faq/" },
      { label: "Policy", url: "https://www.ethicalads.io/publisher-policy/" },
      { label: "Guide", url: "https://www.ethicalads.io/publisher-guide/" },
      { label: "Terms", url: "https://www.ethicalads.io/terms-of-service/" },
    ],
    minTraffic: { amount: 50000, unit: "pageviews" },
    joinSummary: "50,000 pageviews a month; developer sites close to it may get an exception",
  },
  ezoic: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "New sites need",
        value: "250,000 monthly active users",
        sourceUrl:
          "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      },
      {
        label: "Share",
        value: "At least 82%",
        note: "Of net display-ad revenue, unless you sign a separate agreement.",
        sourceUrl: "https://www.ezoic.com/terms",
      },
      {
        label: "Payment minimum",
        value: "$20",
        note: "From Ezoic's terms.",
        sourceUrl: "https://www.ezoic.com/terms",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "New sites generally need 250,000 monthly active users. Ezoic counts users, not pageviews or sessions.",
        sourceUrl:
          "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      },
      {
        label: "Incubator",
        value:
          "For sites below that bar. Up to 20 sites a month, picked on growth, site value, backend quality, and publisher profile.",
        sourceUrl: "https://support.ezoic.com/kb/article/ezoic-incubator-program",
      },
      {
        label: "Grandfathering",
        value:
          "Sites earning with Ezoic before February 19, 2026 may keep access if Ezoic stays installed. Removing it for more than 7 days can end that.",
        sourceUrl:
          "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      },
      {
        label: "Content",
        value: "Original content in a supported language.",
        sourceUrl:
          "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      },
      {
        label: "Google standing",
        value:
          "Comply with Google and AdSense policies; AdSense approval is not required for most sites",
        sourceUrl:
          "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      },
      {
        label: "Must connect",
        value:
          "Connect Google Analytics to verify traffic, set up Google MCM, and add Ezoic's JavaScript",
        sourceUrl: "https://support.ezoic.com/kb/article/ezoic-site-requirements-for-monetization",
      },
      {
        label: "Approval time",
        value:
          "Ezoic review usually finishes within 10 days; Google MCM review can take up to 18 days",
        sourceUrl: "https://support.ezoic.com/kb/article/ezoic-site-requirements-for-monetization",
      },
    ],
    revenueShare: "At least 82% of net display-ad revenue",
    paymentTerms:
      "About 35 days after advertiser payment; payment help also describes Net30 and optional longer cycles",
    paymentThreshold: "$20",
    paymentMethods: ["Wise", "PayPal", "Payoneer", "Check"],
    sources: [
      {
        label: "Requirements",
        url: "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      },
      {
        label: "Site requirements and review timing",
        url: "https://support.ezoic.com/kb/article/ezoic-site-requirements-for-monetization",
      },
      { label: "Terms", url: "https://www.ezoic.com/terms" },
      {
        label: "Payment help",
        url: "https://support.ezoic.com/kb/article/ezoic-payments?lang=en-US",
      },
      { label: "Incubator", url: "https://support.ezoic.com/kb/article/ezoic-incubator-program" },
    ],
    minTraffic: {
      amount: 250000,
      unit: "monthly active users",
      label: "250,000 monthly active users",
    },
    joinSummary:
      "250,000 monthly active users for new sites; a small Incubator program for smaller sites",
  },
  freestar: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Typical scale",
        value: "About 1m monthly pageviews",
        note: "Typical size, not a minimum.",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Target-market share",
        value: "50%",
        note: "From the US, UK, Canada, New Zealand, and Australia.",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Organic audience",
        value: "50%",
        note: "Counts social, Google News and Discover, YouTube, Reddit, and syndication, not only search.",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "Typically about 1 million pageviews a month; sites of any size can apply.",
        sourceUrl: "https://freestar.com/contact-us/",
      },
      {
        label: "Geography",
        value: "At least half of traffic from the US, UK, Canada, New Zealand, or Australia.",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Traffic source",
        value: "At least 50% from organic audiences.",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Content",
        value: "Original, written for people, mostly long-form, and brand-safe.",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Google standing",
        value: "Good standing with all major ad providers",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Must connect",
        value: "Provide GA4 access, traffic and revenue history, and demand-partner status",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
      },
      {
        label: "Approval time",
        value: "About 3 to 6 weeks from kickoff to launch",
        note: "From kickoff to launch, not just the review.",
        sourceUrl: "https://freestar.com/contact-us/",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "Quality requirements",
        url: "https://freestar.com/publisher-quality-requirements/",
      },
      { label: "Contact/onboarding", url: "https://freestar.com/contact-us/" },
    ],
    minTraffic: null,
  },
  "geniee-ssp": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Payment minimum",
        value: "$100 PayPal/Payoneer; $200 wire",
        note: "The 2025 publisher terms set these thresholds.",
        sourceUrl: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
      },
      {
        label: "Payment timing",
        value: "Two months",
        note: "By the end of the second month after earnings are calculated, per Geniee's 2025 terms.",
        sourceUrl: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
      },
    ],
    joining: [
      {
        label: "Application",
        value: "Submit publisher signup and accurate site details.",
        sourceUrl: "https://admin.genieessp.com/app/signup/en_US",
      },
      {
        label: "Traffic",
        value: "No traffic minimum published.",
        sourceUrl: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
      },
      {
        label: "Content",
        value: "No false, obscene, infringing or illegal material.",
        sourceUrl: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
      },
      {
        label: "Integration",
        value: "Install and retain Geniee tags.",
        sourceUrl: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
      },
    ],
    revenueShare: null,
    paymentTerms:
      "By the end of the second month after earnings are calculated, once the advertiser pays (2025 terms)",
    paymentThreshold: "$100 by PayPal or Payoneer; $200 by wire",
    paymentMethods: ["Bank transfer", "PayPal", "Payoneer", "Wire transfer"],
    sources: [
      { label: "Publisher signup", url: "https://admin.genieessp.com/app/signup/en_US" },
      {
        label: "Publisher terms, 2025",
        url: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
      },
      { label: "SSP overview", url: "https://en.geniee.co.jp/services/publishers/" },
    ],
    minTraffic: null,
  },
  "google-adsense": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Publisher share",
        value: "80%",
        note: "For AdSense for Content, after the advertiser's platform fee. About 68% when the ad comes from Google Ads.",
        sourceUrl: "https://support.google.com/adsense/answer/180195?hl=en",
      },
      {
        label: "Payment minimum",
        value: "$100 USD",
        note: "Equivalent thresholds vary by account currency.",
        sourceUrl: "https://support.google.com/adsense/answer/1709871?hl=en",
      },
      {
        label: "Pay day",
        value: "21st–26th each month",
        note: "Once your balance passes the minimum and there are no holds.",
        sourceUrl: "https://support.google.com/adsense/answer/7164701?hl=en",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "No traffic minimum on Google's eligibility checklist.",
        note: "Google doesn't say outright that there's no minimum.",
        sourceUrl:
          "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
      },
      {
        label: "Content",
        value: "Original, high-quality content and publisher-policy compliance.",
        sourceUrl:
          "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
      },
      {
        label: "Applicant",
        value: "You must be 18 or older, or have an adult apply for you.",
        sourceUrl:
          "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
      },
      {
        label: "Review",
        value: "Usually a few days, sometimes 2 to 4 weeks. Finish setup within 6 months.",
        sourceUrl: "https://support.google.com/adsense/answer/7402256?hl=en-AG",
      },
      {
        label: "Visitor location",
        value: "Sign-up is available in listed countries",
        sourceUrl: "https://support.google.com/adsense/answer/13402307?hl=en",
      },
      {
        label: "Google standing",
        value: "Your account must not have been closed for invalid traffic or policy violations",
        sourceUrl: "https://support.google.com/adsense/answer/81904?hl=en",
      },
      {
        label: "Must connect",
        value: "Access to the site HTML",
        note: "Add the verification code or ad code and request a site review",
        sourceUrl: "https://support.google.com/adsense/answer/7584263?hl=en",
      },
    ],
    revenueShare: "80% after advertiser platform fee for AdSense for Content",
    paymentTerms: "Monthly, between the 21st and 26th, once you pass the minimum and holds clear",
    paymentThreshold: "$100 USD or account-currency equivalent",
    paymentMethods: ["Check", "EFT", "SEPA", "Wire", "PayPal Hyperwallet where available"],
    sources: [
      { label: "Share", url: "https://support.google.com/adsense/answer/180195?hl=en" },
      {
        label: "Payment threshold",
        url: "https://support.google.com/adsense/answer/1709871?hl=en",
      },
      { label: "Payment schedule", url: "https://support.google.com/adsense/answer/7164701?hl=en" },
      { label: "Eligibility", url: "https://support.google.com/adsense/answer/9724?hl=en" },
      {
        label: "Signup countries",
        url: "https://support.google.com/adsense/answer/13402307?hl=en",
      },
      {
        label: "Account restrictions after invalid traffic or policy termination",
        url: "https://support.google.com/adsense/answer/81904?hl=en",
      },
      {
        label: "Site review timing",
        url: "https://support.google.com/adsense/answer/7402256?hl=en",
      },
      {
        label: "Site verification and review steps",
        url: "https://support.google.com/adsense/answer/7584263?hl=en",
      },
      {
        label: "Payment methods",
        url: "https://support.google.com/adsense/answer/1714397?hl=en-EN",
      },
      {
        label: "Eligibility",
        url: "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
      },
      {
        label: "Activation and review",
        url: "https://support.google.com/adsense/answer/7402256?hl=en-AG",
      },
    ],
    minTraffic: null,
  },
  infolinks: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Traffic",
        value: "No pageview or visitor minimum",
        note: "Infolinks' help center says sites of any size can apply.",
        sourceUrl:
          "https://sites0001.infolinks.com/support/quality/what-are-the-eligibility-criteria-for-my-site-to-qualify-with-infolinks",
      },
      {
        label: "Payment minimum",
        value: "$50 / $100",
        note: "$50 for most methods; $100 for wire or Western Union.",
        sourceUrl: "https://sites0001.infolinks.com/support/payments/what-are-my-payment-options",
      },
      {
        label: "Pay timing",
        value: "45 days after month-end",
        note: "Infolinks' help center says 45 days after month-end. Its older 2015 agreement says 45 working days.",
        sourceUrl: "https://sites0001.infolinks.com/service-agreement",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "No pageview or visitor minimum. Every site is reviewed and can be declined.",
        sourceUrl:
          "https://sites0001.infolinks.com/support/quality/what-are-the-eligibility-criteria-for-my-site-to-qualify-with-infolinks",
      },
      {
        label: "Review",
        value: "Usually within 48 hours.",
        sourceUrl:
          "https://sites0001.infolinks.com/support/account/how-do-i-sign-up-as-an-infolinks-publisher",
      },
      {
        label: "Content",
        value: "No illegal, adult/offensive, hateful or infringing content.",
        sourceUrl: "https://sites0001.infolinks.com/service-agreement",
      },
      {
        label: "Integration",
        value: "Install Infolinks JavaScript after approval.",
        sourceUrl:
          "https://sites0001.infolinks.com/support/integration/how-do-i-integrate-infolinks-into-my-website",
      },
      {
        label: "Google standing",
        value:
          "Publisher or related entities must not have been terminated by another monetization platform in the prior 24 months",
        note: "The agreement names Google AdSense as an example.",
        sourceUrl: "https://sites0001.infolinks.com/service-agreement",
      },
    ],
    revenueShare: "70% for In-Text ads, from the 2015 agreement; other formats vary",
    paymentTerms:
      "45 days after month-end in the help center; 45 working days in the 2015 agreement",
    paymentThreshold: "$50 for most methods; $100 for wire or Western Union",
    paymentMethods: ["PayPal", "Bank wire", "eCheck", "ACH", "Payoneer", "Western Union"],
    sources: [
      {
        label: "Eligibility",
        url: "https://sites0001.infolinks.com/support/quality/what-are-the-eligibility-criteria-for-my-site-to-qualify-with-infolinks",
      },
      {
        label: "Publisher agreement (2015)",
        url: "https://sites0001.infolinks.com/service-agreement",
      },
      {
        label: "Signup",
        url: "https://sites0001.infolinks.com/support/account/how-do-i-sign-up-as-an-infolinks-publisher",
      },
      {
        label: "Integration",
        url: "https://sites0001.infolinks.com/support/integration/how-do-i-integrate-infolinks-into-my-website",
      },
      {
        label: "Payments",
        url: "https://sites0001.infolinks.com/support/payments/what-are-my-payment-options",
      },
      {
        label: "Payment thresholds",
        url: "https://sites0001.infolinks.com/support/payments/what-is-the-infolinks-payment-threshold",
      },
      {
        label: "Payment fees",
        url: "https://sites0001.infolinks.com/support/payments/do-i-pay-fees-when-receiving-my-infolinks-payment",
      },
    ],
    minTraffic: { amount: 0, unit: "pageviews" },
  },
  "journey-by-mediavine": {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Sessions to apply",
        value: "5,000 sessions in 30 days",
        note: "From the U.S., U.K., Canada, Australia, Germany, France or the Netherlands. Raised from 1,000 on November 18, 2026.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Share",
        value: "70%",
        sourceUrl: "https://www.journeymv.com/getting-started-with-journey-by-mediavine/",
      },
      {
        label: "Pay day",
        value: "Net 65",
        sourceUrl: "https://www.journeymv.com/getting-started-with-journey-by-mediavine/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "At least 5,000 sessions in 30 days from the U.S., the U.K., Canada, Australia, Germany, France or the Netherlands.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Visitor location",
        value:
          "Only sessions from the U.S., U.K., Canada, Australia, Germany, France and the Netherlands count.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Site age",
        value: "Domain at least 4 months old.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Must connect",
        value: "Connect Google Analytics 4 (GA4) when you apply.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Platform",
        value: "Wix and Blogspot sites are turned down.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Content",
        value:
          "Original, brand-safe, regularly updated content with an engaged audience; no heavy use of AI.",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Google standing",
        value: "No active AdSense or Ad Exchange policy issues",
        sourceUrl: "https://help.mediavine.com/what-does-it-take-to-get-approved-by-mediavine/",
      },
      {
        label: "Application",
        value: "One Mediavine application routes sites to Journey or Mediavine; Grow is optional.",
        sourceUrl: "https://www.mediavine.com/application-requirements/",
      },
    ],
    revenueShare: "70%",
    paymentTerms: "Net 65",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "Journey minimum requirements",
        url: "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      },
      {
        label: "Mediavine application requirements",
        url: "https://www.mediavine.com/application-requirements/",
      },
      {
        label: "Approval criteria",
        url: "https://help.mediavine.com/what-does-it-take-to-get-approved-by-mediavine/",
      },
      {
        label: "Journey setup and terms",
        url: "https://www.journeymv.com/getting-started-with-journey-by-mediavine/",
      },
      { label: "Journey FAQ", url: "https://www.journeymv.com/affiliates-faq/" },
    ],
    joinSummary: "5,000 sessions in 30 days",
    minTraffic: null,
  },
  "media-net": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Pay day",
        value: "Net 30",
        note: "Paid monthly on click revenue Media.net has collected, per its publisher agreement.",
        sourceUrl: "https://www.media.net/legal/",
      },
    ],
    joining: [
      {
        label: "Traffic source",
        value: "Mostly organic traffic. No traffic minimum published.",
        sourceUrl: "https://www.media.net/legal/inventorypolicies/",
      },
      {
        label: "Content",
        value: "Original, high-quality, and easy to navigate. Restricted content isn't allowed.",
        sourceUrl: "https://www.media.net/legal/inventorypolicies/",
      },
      {
        label: "Ads.txt",
        value: "An authorized ads.txt or app-ads.txt file is required.",
        sourceUrl: "https://www.media.net/legal/inventorypolicies/",
      },
      {
        label: "Prior provider history",
        value: "No prior suspension or termination by another monetization provider",
        sourceUrl: "https://www.media.net/legal/",
        note: "The agreement also asks you to disclose certain past traffic or policy suspensions",
      },
    ],
    revenueShare: null,
    paymentTerms: "Net 30, paid monthly on collected click revenue",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Publisher agreement", url: "https://www.media.net/legal/" },
      { label: "Inventory policy", url: "https://www.media.net/legal/inventorypolicies/" },
      { label: "Publisher page", url: "https://www.media.net/publishers" },
    ],
    minTraffic: null,
  },
  mediavine: {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Ad revenue for Official",
        value: "$5,000",
        note: "Minimum annual ad revenue. Sites below that route to Journey through the same application.",
        sourceUrl: "https://www.mediavine.com/application-requirements/",
      },
      {
        label: "Official tier share",
        value: "75%",
        note: "For new Official sites in 2026. Select, Signature, and Premiere pay more; older contracts differ.",
        sourceUrl: "https://help.mediavine.com/revenue-share",
      },
      {
        label: "Pay day",
        value: "Net 65",
        note: "Processed from month end.",
        sourceUrl: "https://help.mediavine.com/when-am-i-getting-paid-0",
      },
    ],
    joining: [
      {
        label: "Revenue",
        value: "Generate at least $5,000 in annual ad revenue.",
        note: "One application routes sites to Mediavine or Journey. New sites can start at Select with documented prior-partner revenue.",
        sourceUrl: "https://www.mediavine.com/application-requirements/",
      },
      {
        label: "Content",
        value: "Original, audience-first, human, and brand-safe.",
        sourceUrl: "https://help.mediavine.com/mediavine-official",
      },
      {
        label: "Google standing",
        value: "Good standing with AdSense and Ad Exchange; no active policy issues.",
        sourceUrl: "https://help.mediavine.com/mediavine-official",
      },
      {
        label: "Traffic",
        value: "No pageview or session minimum for Official. The revenue rule is what counts.",
        sourceUrl: "https://help.mediavine.com/programs-and-the-publisher-path-to-growth",
      },
      {
        label: "Visitor location",
        value: "No fixed mix; traffic origin is reviewed",
        note: "Mediavine evaluates traffic location, sources, and demographics",
        sourceUrl: "https://help.mediavine.com/what-does-it-take-to-get-approved-by-mediavine",
      },
      {
        label: "Must connect",
        value: "Provide read-only Google Analytics access during review",
        sourceUrl: "https://prod.mediavine.com/blog/mediavine-application-process-faq/",
      },
    ],
    revenueShare:
      "75% for new Official sites in 2026; 80% Select, 85% Signature, 90% Premiere and Premiere Plus; older contracts differ",
    paymentTerms: "Net 65 from month end, processed on the first business day",
    paymentThreshold: "$100 for most methods; $200 for eCheck or local transfer",
    paymentMethods: [
      "PayPal",
      "Domestic ACH",
      "Wise",
      "US wire",
      "eCheck/local bank transfer",
      "International wire",
    ],
    sources: [
      {
        label: "Mediavine application requirements",
        url: "https://www.mediavine.com/application-requirements/",
      },
      {
        label: "Approval criteria, including Journey",
        url: "https://help.mediavine.com/what-does-it-take-to-get-approved-by-mediavine",
      },
      {
        label: "2026 programs and revenue eligibility",
        url: "https://www.mediavine.com/programs/",
      },
      { label: "Revenue share", url: "https://help.mediavine.com/revenue-share" },
      { label: "Payment timing", url: "https://help.mediavine.com/when-am-i-getting-paid-0" },
      { label: "Payment methods", url: "https://help.mediavine.com/mediavine-payment-methods" },
      {
        label: "Application and Google Analytics access",
        url: "https://prod.mediavine.com/blog/mediavine-application-process-faq/",
      },
      {
        label: "Google MCM onboarding",
        url: "https://help.mediavine.com/google-mcm-what-you-need-to-know",
      },
      {
        label: "Publisher Path and previous-year revenue",
        url: "https://help.mediavine.com/programs-and-the-publisher-path-to-growth",
      },
      { label: "Official criteria", url: "https://help.mediavine.com/mediavine-official" },
    ],
    joinSummary: "$5,000 in annual ad revenue",
    minTraffic: null,
  },
  mgid: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Visitor routes",
        value: "3,000 / 90,000",
        note: "Unique visitors a day, or visitors a month.",
        sourceUrl: "https://help.mgid.com/publishers-general-information",
      },
      {
        label: "Publisher share",
        value: "65% (Brazil offer)",
        note: "From MGID's Brazil offer. Elsewhere, your insertion order sets the share.",
        sourceUrl: "https://pr.mgid.com/monetize",
      },
      {
        label: "Payment minimum",
        value: "$50–$1,000",
        note: "Depends on payment method, in the Brazil offer.",
        sourceUrl: "https://pr.mgid.com/monetize",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "3,000 unique visitors a day, or 90,000 visitors a month.",
        sourceUrl: "https://help.mgid.com/publishers-general-information",
      },
      {
        label: "Content",
        value:
          "At least 10 articles with relevant content. No adult content, streaming or torrent sites, redirect sites, or sites with low information value.",
        sourceUrl: "https://help.mgid.com/publishers-general-information",
      },
      {
        label: "Geography",
        value: "MGID serves publishers in 200+ countries and supports 70+ languages.",
        sourceUrl: "https://www.mgid.com/publishers",
      },
      {
        label: "Review",
        value:
          "Usually an email reply within 24 hours. Weekend applications hear back the next business day.",
        sourceUrl: "https://help.mgid.com/publishers-general-information",
      },
      {
        label: "Must connect",
        value: "Install MGID ad-unit code using the Dashboard instructions",
        sourceUrl: "https://www.mgid.com/services/publishers-tos",
      },
    ],
    revenueShare: "65% in the Brazil offer; elsewhere, your insertion order sets it",
    paymentTerms:
      "Net 30 post-payment in the Brazil offer; elsewhere, your insertion order sets it",
    paymentThreshold:
      "In the Brazil offer: $50 by Paymaster24; $100 by PayPal or Tipalti; $1,000 by ACH or international transfer",
    paymentMethods: ["Paymaster24", "PayPal", "Tipalti", "ACH", "International transfer"],
    sources: [
      {
        label: "Publisher information",
        url: "https://help.mgid.com/publishers-general-information",
      },
      {
        label: "Publisher terms updated July 2026",
        url: "https://www.mgid.com/services/publishers-tos",
      },
      { label: "Brazil publisher offer", url: "https://pr.mgid.com/monetize" },
      { label: "Publisher program", url: "https://www.mgid.com/publishers" },
      {
        label: "Older publisher requirements, last updated 2020",
        url: "https://www.mgid.com/services/publisher-requirements",
      },
    ],
    minTraffic: null,
    joinSummary: "3,000 unique visitors a day OR 90,000 visitors a month",
  },
  "monetizemore-pubguru": {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Entry options",
        value: "$5,000 / 2M",
        note: "$5,000 a month in ad revenue, or 2 million pageviews a month.",
        sourceUrl: "https://www.monetizemore.com/solutions/pubguru-premium/",
      },
      {
        label: "Revenue share",
        value: "Custom performance-based share",
        note: "Rate not public.",
        sourceUrl: "https://www.monetizemore.com/frequently-asked-questions/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "PubGuru Premium: 2 million pageviews a month, or $5,000 a month in ad revenue.",
        note: "MonetizeMore's /premium/ overview page lists 5M+ monthly pageviews while its PubGuru Premium page lists 2 million; the $5,000/month revenue rule matches on both.",
        sourceUrl: "https://www.monetizemore.com/solutions/pubguru-premium/",
      },
      {
        label: "Product fit",
        value: "Managed yield optimization for larger, growing publishers.",
        sourceUrl: "https://www.monetizemore.com/solutions/pubguru-premium/",
      },
      {
        label: "Terms",
        value:
          "The share and contract terms are set for each publisher. Lock-in and notice periods are in your signed agreement.",
        sourceUrl: "https://www.monetizemore.com/frequently-asked-questions/",
      },
      {
        label: "Must connect",
        value: "Flexible setup through the publisher's Google Ad Manager and demand partners",
        sourceUrl: "https://www.monetizemore.com/blog/header-bidding-platforms/",
      },
    ],
    joinSummary: "$5,000 monthly ad revenue OR 2 million monthly pageviews",
    revenueShare: "A custom, performance-based share; no fixed percentage published",
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "PubGuru Premium requirements",
        url: "https://www.monetizemore.com/solutions/pubguru-premium/",
      },
      {
        label: "MonetizeMore Premium overview",
        url: "https://www.monetizemore.com/premium/",
      },
      {
        label: "PubGuru and header-bidding setup",
        url: "https://www.monetizemore.com/blog/header-bidding-platforms/",
      },
      {
        label: "MonetizeMore revenue model",
        url: "https://www.monetizemore.com/blog/ezoic-vs-adsense-vs-monetizemore/",
      },
      {
        label: "MonetizeMore FAQ",
        url: "https://www.monetizemore.com/frequently-asked-questions/",
      },
      {
        label: "Publisher case",
        url: "https://www.monetizemore.com/case-study/if-publab-can-5x-their-ad-revenue-using-pubguru-so-can-you/",
      },
    ],
    minTraffic: { amount: 2000000, unit: "pageviews" },
  },
  monumetric: {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Propel traffic",
        value: "10,000–80,000 pageviews/month",
        note: "For 3 months in a row. Other programs need more.",
        sourceUrl: "https://www.monumetric.com/monumetric-program-overview/",
      },
      {
        label: "Payment minimum",
        value: "$10",
        note: "Balance carries forward if below minimum.",
        sourceUrl: "https://www.monumetric.com/payment-terms-and-how-you-are-paid/",
      },
      {
        label: "Pay day",
        value: "Net 60",
        note: "Paid monthly within first 10 business days.",
        sourceUrl: "https://www.monumetric.com/payment-terms-and-how-you-are-paid/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "10,000 to 80,000 pageviews a month for 3 months in a row, for Propel.",
        sourceUrl: "https://www.monumetric.com/monumetric-program-overview/",
      },
      {
        label: "Top markets",
        value: "At least 50% of traffic from the US, UK, Australia, or Canada.",
        sourceUrl: "https://www.monumetric.com/what-are-the-requirements-to-work-with-monumetric/",
      },
      {
        label: "Content",
        value: "English; no pornography, drugs, hate or copyright violations.",
        sourceUrl: "https://www.monumetric.com/what-are-the-requirements-to-work-with-monumetric/",
      },
      {
        label: "Propel setup",
        value:
          "WordPress or Blogger, a 300px sidebar, six ad slots, approval from a major ad provider, and a $99 setup fee.",
        sourceUrl: "https://www.monumetric.com/requirements-for-the-propel-program/",
      },
    ],
    revenueShare: null,
    paymentTerms: "Net 60; monthly within first 10 business days",
    paymentThreshold: "$10",
    paymentMethods: ["US direct deposit", "International PayPal"],
    sources: [
      {
        label: "Eligibility",
        url: "https://www.monumetric.com/what-are-the-requirements-to-work-with-monumetric/",
      },
      {
        label: "Propel requirements",
        url: "https://www.monumetric.com/requirements-for-the-propel-program/",
      },
      {
        label: "Google MCM setup",
        url: "https://www.monumetric.com/what-googles-switch-to-mcm-means-for-publishers/",
      },
      {
        label: "Payment terms",
        url: "https://www.monumetric.com/payment-terms-and-how-you-are-paid/",
      },
      { label: "Program overview", url: "https://www.monumetric.com/monumetric-program-overview/" },
      { label: "Join (apply)", url: "https://www.monumetric.com/join/" },
    ],
    joinSummary: "10,000 pageviews/month for 3 consecutive months (Propel)",
    minTraffic: { amount: 10000, unit: "pageviews" },
  },
  "newor-media": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Catapult",
        value: "60,000",
        note: "US pageviews a month; Elevate has no pageview minimum.",
        sourceUrl: "https://newormedia.com/programs",
      },
      {
        label: "Premier",
        value: "420,000",
        note: "US pageviews a month.",
        sourceUrl: "https://newormedia.com/programs",
      },
      {
        label: "Pay timing",
        value: "Net 30 / Net 45",
        note: "Newor's FAQ says Net 30. Its platform agreement says Net 45. Your signed contract decides.",
        sourceUrl: "https://newormedia.com/faqs/what-are-your-payment-terms",
      },
    ],
    joining: [
      {
        label: "Elevate traffic",
        value: "No pageview minimum; manual review.",
        sourceUrl: "https://newormedia.com/elevatefaqs",
      },
      {
        label: "Catapult/Premier",
        value: "60,000 and 420,000 US pageviews a month.",
        sourceUrl: "https://newormedia.com/programs",
      },
      {
        label: "Elevate criteria",
        value:
          "An English site with clear navigation, Google policy compliance, at least two ad units a page, a Google Ad Manager account, and exclusivity.",
        sourceUrl: "https://newormedia.com/elevatefaqs",
      },
      {
        label: "Language",
        value:
          "The Elevate FAQ says sites must be in English. An August 2025 Newor blog post says non-English sites with 50% of traffic from the US, UK, Canada, or Australia may be accepted.",
        sourceUrl: "https://newormedia.com/blog/ad-monetization-onboarding-with-newor-media/",
      },
      {
        label: "Visitor location",
        value: "Traffic origin is reviewed; no fixed country share stated",
        sourceUrl: "https://newormedia.com/elevatefaqs",
      },
      {
        label: "Approval time",
        value: "Usually responds within 24 to 48 hours",
        note: "That's when they reply, not when you're approved.",
        sourceUrl: "https://newormedia.com/elevatefaqs",
      },
    ],
    revenueShare: null,
    paymentTerms: "Net 30 in the FAQ; Net 45 in the platform agreement",
    paymentThreshold: null,
    paymentMethods: ["PayPal", "Payoneer", "Direct wire transfer"],
    sources: [
      { label: "Programs", url: "https://newormedia.com/programs" },
      { label: "Elevate FAQ", url: "https://newormedia.com/elevatefaqs" },
      { label: "Platform agreement", url: "https://newormedia.com/node/296" },
      {
        label: "Payment terms FAQ",
        url: "https://newormedia.com/faqs/what-are-your-payment-terms",
      },
      { label: "Payment methods FAQ", url: "https://newormedia.com/faqs/how-do-you-make-payments" },
      {
        label: "2025 onboarding blog",
        url: "https://newormedia.com/blog/ad-monetization-onboarding-with-newor-media/",
      },
    ],
    joinSummary:
      "Elevate: no pageview minimum, but manual review, English only, Google Ad Manager, and exclusivity",
    minTraffic: {
      amount: 0,
      unit: "pageviews",
      label: "Elevate has no pageview minimum; individual review",
    },
  },
  nitropay: {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Traffic to join",
        value: "100,000",
        note: "monthly pageviews, from Nitro's official blog FAQ",
        sourceUrl:
          "https://blog.nitropay.com/gaming-ad-networks-vs-general-ad-networks-which-is-right-for-your-site/",
      },
      { label: "Pay day", value: "Net 7", sourceUrl: "https://nitropay.com/docs/" },
      {
        label: "Payout minimum",
        value: "None",
        note: "above transaction fees",
        sourceUrl: "https://nitropay.com/docs/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "100,000 monthly pageviews, per Nitro's official blog FAQ.",
        note: "Nitro's docs and sign-up page review pageviews and sessions without stating a separate cutoff.",
        sourceUrl:
          "https://blog.nitropay.com/gaming-ad-networks-vs-general-ad-networks-which-is-right-for-your-site/",
      },
      {
        label: "Visitor location",
        value: "Traffic geography is reviewed; accepted regions are not listed",
        sourceUrl: "https://nitropay.com/docs/",
      },
      {
        label: "Content",
        value:
          "Site content and niche are reviewed; guidelines bar adult, illegal, violent, or infringing content and cap invalid traffic at 1%",
        sourceUrl: "https://blog.nitropay.com/guidelines/",
      },
      {
        label: "Must connect",
        value:
          "Install Nitro ad tags and provide a Google Ad Manager network code for Google MCM; GA4 access can speed review",
        sourceUrl: "https://nitropay.com/docs/",
      },
      {
        label: "Approval time",
        value:
          "Review time isn't published. After acceptance, going live takes 5 to 7 business days on average.",
        sourceUrl: "https://nitropay.com/docs/",
      },
    ],
    revenueShare: null,
    paymentTerms: "Net 7; paid seven days after the start of each month",
    paymentThreshold: "No fixed minimum; earnings must exceed the transaction fee",
    paymentMethods: [
      "ACH (US)",
      "EFT (Canada)",
      "FPS (UK)",
      "NPP (Australia)",
      "BECS (New Zealand)",
      "FPSHK (Hong Kong)",
      "SEPA (Europe)",
      "IACH",
      "SWIFT wire",
    ],
    sources: [
      {
        label: "Nitro blog FAQ: minimum traffic to join",
        url: "https://blog.nitropay.com/gaming-ad-networks-vs-general-ad-networks-which-is-right-for-your-site/",
      },
      {
        label: "Nitro Docs Archive: approval, onboarding, and payments",
        url: "https://nitropay.com/docs/",
      },
      { label: "Publisher Guidelines", url: "https://blog.nitropay.com/guidelines/" },
      { label: "Publisher application form", url: "https://nitropay.com/publishers/" },
    ],
    minTraffic: { amount: 100000, unit: "pageviews", label: "100,000 pageviews a month" },
  },
  "opti-digital": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Pay day, Managed Inventory",
        value: "Net 45",
        sourceUrl:
          "https://knowledge-base.optidigital.com/knowledge/understanding-your-payment-terms",
      },
      {
        label: "Pay day, Managed Account",
        value: "Net 60",
        note: "for Opti demand; Google pays its own revenue on a 25-day cycle",
        sourceUrl:
          "https://knowledge-base.optidigital.com/knowledge/understanding-your-payment-terms",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "No universal numeric minimum published",
        sourceUrl: "https://optidigital.com/request-demo/",
      },
      {
        label: "Must connect",
        value: "Demand Hub needs CMP, ads.txt, and bidder setup",
        note: "This is for Demand Hub only. Opti Digital doesn't publish general sign-up rules.",
        sourceUrl:
          "https://knowledge-base.optidigital.com/knowledge/getting-started-with-demand-hub",
      },
      {
        label: "Referral offer",
        value:
          "For referrals only: tags live for 3 months on most traffic, an eligible country, good-quality ad space, 3 ads a page, and a registered company",
        sourceUrl: "https://optidigital.com/refer-a-publisher/",
      },
    ],
    revenueShare: "Share of gross programmatic revenue; percentage not public",
    paymentTerms:
      "Net 45 for Managed Inventory; Net 60 for Opti demand under Managed Account; Google pays direct on its 25-day cycle",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "Payment terms by setup",
        url: "https://knowledge-base.optidigital.com/knowledge/understanding-your-payment-terms",
      },
      {
        label: "Revenue-share and invoice flow",
        url: "https://knowledge-base.optidigital.com/knowledge/how-is-the-invoicing-working-at-opti-digital-when-will-i-get-paid",
      },
      {
        label: "Demand Hub publisher integration",
        url: "https://knowledge-base.optidigital.com/knowledge/getting-started-with-demand-hub",
      },
      {
        label: "Opti Digital publisher referral page (referral terms only)",
        url: "https://optidigital.com/refer-a-publisher/",
      },
      { label: "Publisher monetization review", url: "https://optidigital.com/request-demo/" },
    ],
    minTraffic: null,
  },
  playwire: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Traffic to join",
        value: "500,000",
        note: "monthly website pageviews; apps need 1,000 daily active users",
        sourceUrl: "https://www.playwire.com/faq",
      },
      {
        label: "Your share",
        value: "50% / 75%",
        note: "of net direct-sales / indirect-sales revenue",
        sourceUrl: "https://www.playwire.com/terms-of-service",
      },
      { label: "Pay day", value: "Net 60", sourceUrl: "https://www.playwire.com/terms-of-service" },
    ],
    joining: [
      {
        label: "Traffic",
        value: "500,000 pageviews a month, or 1,000 daily active users for apps.",
        note: "Playwire's qualification page suggests applying at around 100,000 pageviews to get full value. It doesn't call that a minimum.",
        sourceUrl: "https://www.playwire.com/faq",
      },
      {
        label: "Visitor location",
        value: "At least 20% US traffic is linked to higher earnings.",
        note: "Playwire doesn't make it a requirement.",
        sourceUrl: "https://www.playwire.com/qualification-criteria",
      },
      {
        label: "Content",
        value: "Unique, original content; invalid traffic (IVT) no higher than 7%",
        sourceUrl: "https://www.playwire.com/faq",
      },
      {
        label: "Google standing",
        value: "Not blacklisted by Google or other major ad providers",
        sourceUrl: "https://www.playwire.com/faq",
      },
      {
        label: "Must connect",
        value:
          "Playwire says its SDK is required to access its demand. AdSense or AdX cannot run on the site alongside Playwire's script and ads.",
        sourceUrl: "https://www.playwire.com/faq",
      },
      {
        label: "Application",
        value: "The application has separate paths for websites, mobile apps, and desktop apps.",
        sourceUrl: "https://www.playwire.com/apply",
      },
    ],
    revenueShare: "50% of net direct-sales revenue; 75% of net indirect-sales revenue",
    paymentTerms: "Net 60 after month-end; paid in US dollars",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Publisher FAQ", url: "https://www.playwire.com/faq" },
      { label: "Qualification criteria", url: "https://www.playwire.com/qualification-criteria" },
      { label: "Publisher terms of service", url: "https://www.playwire.com/terms-of-service" },
      { label: "Apply Now page", url: "https://www.playwire.com/apply" },
    ],
    minTraffic: { amount: 500000, unit: "pageviews" },
    joinSummary: "Websites: 500,000 monthly pageviews; apps: 1,000 daily active users",
  },
  pubfuture: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Traffic to join",
        value: "100,000",
        note: "monthly pageviews",
        sourceUrl: "https://pubfuture.com/home",
      },
      {
        label: "Pay day",
        value: "Net 30",
        note: "January earnings are released at the end of February.",
        sourceUrl: "https://pubfuture.com/home",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "At least 100,000 pageviews a month",
        sourceUrl: "https://pubfuture.com/home",
      },
      {
        label: "Content",
        value: "Safe content with no nudity",
        sourceUrl: "https://pubfuture.com/home",
      },
      {
        label: "Must connect",
        value:
          "Add PubFuture lines to ads.txt; tags work inside Google Ad Manager and other ad servers",
        sourceUrl: "https://pubfuture.com/home",
      },
      {
        label: "Application",
        value: "Create a publisher account and submit the website for review",
        sourceUrl: "https://ssp.pubfuture.com/auth/signup",
      },
    ],
    revenueShare: null,
    paymentTerms: "Net 30; January earnings released at the end of February",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Publisher FAQ", url: "https://pubfuture.com/home" },
      {
        label: "H5 game vendor case study",
        url: "https://blog.pubfuture.com/the-secret-to-400-more-revenue-for-h5-game-sites-pubfutures-winning-formula/1007/",
      },
      { label: "Publisher contact form", url: "https://pubfuture.com/contact" },
      {
        label: "Publisher onboarding and ads.txt article",
        url: "https://blog.pubfuture.com/ads-txt-and-ad-revenue-what-every-publisher-should-know/1236/",
      },
      { label: "Publisher sign-up form", url: "https://ssp.pubfuture.com/auth/signup" },
    ],
    minTraffic: { amount: 100000, unit: "pageviews" },
  },
  pubgalaxy: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Traffic",
        value:
          "PubGalaxy's website now redirects to Improve Digital, which offers publisher services.",
        sourceUrl: "https://www.pubgalaxy.com/",
      },
      {
        label: "Application",
        value:
          "Apply through Improve Digital instead. It has separate access requests for Yield and SSP.",
        sourceUrl: "https://improvedigital.com/",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      {
        label: "PubGalaxy domain, redirects to Improve Digital",
        url: "https://www.pubgalaxy.com/",
      },
      { label: "Current Improve Digital publisher offering", url: "https://improvedigital.com/" },
    ],
    minTraffic: null,
    joinSummary: "PubGalaxy's website now redirects to Improve Digital",
  },
  publift: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Revenue to join",
        value: "More than $2,000",
        note: "monthly ad revenue, in USD",
        sourceUrl: "https://www.publift.com/blog/publift-requirements",
      },
      {
        label: "Revenue split",
        value: "80/20",
        note: "from a 2026 Publift comparison post; your order sets the actual split",
        sourceUrl: "https://www.publift.com/blog/best-mediavine-alternatives",
      },
      {
        label: "Payment minimum",
        value: "$200",
        sourceUrl: "https://www.publift.com/blog/the-best-cpm-ad-network-for-publishers",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "500,000 pageviews a month counts, but revenue matters more.",
        sourceUrl: "https://www.publift.com/blog/publift-requirements",
      },
      {
        label: "Visitor location",
        value: "Best fit: majority of traffic from the Americas, Europe, or Australia/New Zealand",
        note: "Publift says it works best with this mix. It doesn't set a strict country rule.",
        sourceUrl: "https://www.publift.com/how-it-works",
      },
      {
        label: "Content",
        value: "Useful, original, appropriate, and brand-safe content",
        sourceUrl: "https://www.publift.com/blog/publift-requirements",
      },
      {
        label: "Approval time",
        value: "Ad tags provided within five days",
        note: "Publift doesn't say how much of that is review time.",
        sourceUrl: "https://www.publift.com/blog/the-best-cpm-ad-network-for-publishers",
      },
      {
        label: "Ad revenue",
        value: "More than $2,000 a month",
        note: "The main rule, in USD.",
        sourceUrl: "https://www.publift.com/blog/publift-requirements",
      },
      {
        label: "Application",
        value:
          "The enquiry form asks for monthly revenue, monthly pageviews, and where most traffic comes from.",
        sourceUrl: "https://www.publift.com/lets-talk",
      },
    ],
    revenueShare: "80/20, from a 2026 Publift comparison post; your order sets the actual split",
    paymentTerms: "Google revenue: Net 30; other ad-network revenue: Net 90",
    paymentThreshold: "$200 USD",
    paymentMethods: ["Direct bank transfer"],
    sources: [
      { label: "Publift requirements", url: "https://www.publift.com/blog/publift-requirements" },
      { label: "How it works and publisher fit", url: "https://www.publift.com/how-it-works" },
      {
        label: "2026 Mediavine alternatives comparison and revenue split",
        url: "https://www.publift.com/blog/best-mediavine-alternatives",
      },
      {
        label: "2026 CPM network payment and tag timing comparison",
        url: "https://www.publift.com/blog/the-best-cpm-ad-network-for-publishers",
      },
      {
        label: "2026 payment comparison",
        url: "https://www.publift.com/blog/ezoic-vs-adsense-vs-publift",
      },
      { label: "Publisher enquiry form", url: "https://www.publift.com/lets-talk" },
    ],
    minTraffic: null,
    joinSummary: "More than $2,000 monthly ad revenue; pageviews are secondary",
  },
  publir: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Programmatic share",
        value: "85%",
        note: "publisher share; Publir retains 15%, before applicable service costs",
        sourceUrl: "https://publir.com/service_agreement",
      },
      {
        label: "Custom ad share",
        value: "50/50",
        note: "publisher and Publir; Net 60",
        sourceUrl: "https://publir.com/service_agreement",
      },
      {
        label: "Pro fee",
        value: "15%",
        note: "separate from custom ad sales",
        sourceUrl: "https://publir.com/app/pricing",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "No traffic limit on the pricing page.",
        sourceUrl: "https://publir.com/app/pricing",
        note: "Publir doesn't publish all of its acceptance rules.",
      },
      {
        label: "Must connect",
        value: "Install Publir's software and ad tags",
        sourceUrl: "https://publir.com/service_agreement",
      },
      {
        label: "Exclusivity",
        value: "Non-exclusive service agreement",
        sourceUrl: "https://publir.com/service_agreement",
      },
      {
        label: "Notice",
        value: "Either party may end it with 30 days' notice",
        sourceUrl: "https://publir.com/service_agreement",
      },
    ],
    revenueShare:
      "Programmatic and subscriptions: 85% to publisher before service costs; custom ads: 50/50; crowdfunding: Publir retains 15%",
    paymentTerms:
      "Programmatic and custom ads: at least monthly on Net 60; subscriptions: paid at least monthly",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Pricing", url: "https://publir.com/app/pricing" },
      { label: "Service agreement", url: "https://publir.com/service_agreement" },
    ],
    minTraffic: null,
  },
  "publisher-collective": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Daily revenue they look for",
        value: "About €300",
        note: "A day. A guide, not a cutoff.",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Payment minimum",
        value: "€500",
        sourceUrl: "https://www.publisher-collective.com/partners-terms-conditions",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "Outside the listed core genres, sites need 3 million page views a month. The FAQ gives no pageview figure for core genres.",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Visitor location",
        value: "Works with publishers globally",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Content",
        value: "Unique, high-quality content and reputable traffic",
        note: "No bots or fraudulent traffic; partner terms also prohibit specified content",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Must connect",
        value: "Add Publisher Collective JavaScript tags to the site",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Approval time",
        value:
          "Decision time isn't public. Setup is aimed to finish within 10 to 14 days; your site will be fully ramped within 30 days.",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Niches",
        value:
          "Technology, video gaming, hobbies and casual games, knowledge and education, sports, health and wellbeing",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Ad revenue",
        value:
          "About €300 a day is a guide. Sites earning less may still be accepted for growth or quality.",
        sourceUrl: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Application",
        value: "Send a partner enquiry. A sales team reviews it.",
        sourceUrl: "https://www.publisher-collective.com/publisher-contact",
      },
    ],
    revenueShare: "Set individually in the Advertising Representation Agreement",
    paymentTerms: "Paid after the advertiser pays; the partner terms set no fixed interval",
    paymentThreshold: "€500",
    paymentMethods: ["Bank transfer; GBP, EUR, or USD"],
    sources: [
      {
        label: "Publisher FAQ and current eligibility",
        url: "https://www.publisher-collective.com/faq",
      },
      {
        label: "Partner terms",
        url: "https://www.publisher-collective.com/partners-terms-conditions",
      },
      {
        label: "Publisher contact form",
        url: "https://www.publisher-collective.com/publisher-contact",
      },
    ],
    joinSummary: "Other genres need 3 million pageviews a month",
    minTraffic: null,
  },
  pubnation: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Availability",
        value:
          "Mediavine says the PubNation migration is complete and the offering is no longer available.",
        sourceUrl: "https://help.mediavine.com/",
      },
      {
        label: "Application",
        value: 'The homepage still shows "Apply Now."',
        sourceUrl: "https://www.pubnation.com/",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Official publisher homepage", url: "https://www.pubnation.com/" },
      { label: "Mediavine migration status", url: "https://help.mediavine.com/" },
    ],
    minTraffic: null,
    joinSummary:
      'Mediavine says PubNation is no longer available; its homepage still shows "Apply Now"',
  },
  pubpower: {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Old traffic figure",
        value: "100,000",
        note: "Monthly visitors, from a help page about three years old. Not a cutoff.",
        sourceUrl: "https://help.pubpower.io/article/website-requirements",
      },
      {
        label: "Pay day",
        value: "Net 0 or Net 30",
        note: "Net 0 above $3,000 a month in revenue",
        sourceUrl: "https://help.pubpower.io/article/payment-methods-terms",
      },
      {
        label: "Payoneer minimum",
        value: "$50",
        sourceUrl: "https://help.pubpower.io/article/payment-methods-terms",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "About 100,000 monthly visitors, from a help page last updated about three years ago",
        note: "It may not be a strict rule today.",
        sourceUrl: "https://help.pubpower.io/article/website-requirements",
      },
      {
        label: "Content",
        value: "Follow PubPower's content policy; no pop-ups or redirects",
        note: "Policy bars or restricts sexual, explicit, violent, illegal, gambling, and infringing content.",
        sourceUrl: "https://help.pubpower.io/article/website-requirements",
      },
      {
        label: "Must connect",
        value: "Add PubPower ads.txt lines and install its ad tag",
        sourceUrl: "https://help.pubpower.io/article/quick-start-to-your-monetization",
      },
      {
        label: "Approval time",
        value: "Usually 24–48 hours to 2–4 days",
        note: "The quick-start guide says 24 to 48 hours. The FAQ says 2 to 4 days, longer over weekends.",
        sourceUrl: "https://help.pubpower.io/article/quick-start-to-your-monetization",
      },
      {
        label: "Application",
        value:
          "Create a PubPower publisher account, add the domain, then wait for PubPower's quality review.",
        sourceUrl: "https://help.pubpower.io/article/quick-start-to-your-monetization",
      },
      {
        label: "Account volume (TOS)",
        value:
          "Terms of service let PubPower end an account delivering under 750,000 impressions a month across its sites.",
        sourceUrl: "https://pubpower.io/term.html",
      },
    ],
    revenueShare:
      "Essential publisher revenue share is tailored; Advanced custom bidders have no revenue share",
    paymentTerms: "Net 0 above $3,000 monthly revenue; otherwise Net 30",
    paymentThreshold:
      "Bank: $1,000; PayPal: $100; Payoneer: $50; crypto: BCH $100, BTC $1,000, USDT-ERC20 $1,000",
    paymentMethods: [
      "Bank transfer",
      "PayPal",
      "Payoneer",
      "Cryptocurrency (BCH, BTC, USDT-ERC20)",
    ],
    sources: [
      {
        label: "PubPower publisher packages and revenue-sharing model",
        url: "https://pubpower.io/",
      },
      {
        label: "Website requirements",
        url: "https://help.pubpower.io/article/website-requirements",
      },
      { label: "Content policies", url: "https://help.pubpower.io/article/content-policies" },
      {
        label: "Quick-start and domain review",
        url: "https://help.pubpower.io/article/quick-start-to-your-monetization",
      },
      {
        label: "Publisher FAQ and review timing",
        url: "https://help.pubpower.io/article/getting-started-faqs",
      },
      {
        label: "Payment methods and terms",
        url: "https://help.pubpower.io/article/payment-methods-terms",
      },
      { label: "Publisher account registration", url: "https://apps.pubpower.io/register" },
      { label: "Terms of service", url: "https://pubpower.io/term.html" },
    ],
    minTraffic: null,
  },
  raptive: {
    checkedAt: "2026-10-23",
    keyNumbers: [
      {
        label: "Traffic to join",
        value: "25,000",
        note: "monthly pageviews",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
      {
        label: "Your share",
        value: "75%",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360035078152-Getting-Started-with-Raptive",
      },
      {
        label: "Pay day",
        value: "Net 45",
        sourceUrl: "https://help.raptive.com/hc/en-us/articles/202052255-When-do-I-get-paid",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "At least 25,000 pageviews a month",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
      {
        label: "Visitor location",
        value:
          "At least 50% of traffic from five countries at 25,000 to 99,999 pageviews; 40% at 100,000 or more",
        note: "US, UK, Canada, New Zealand, or Australia",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
      {
        label: "Content",
        value: "High-quality, original, human-led content",
        note: "Sites at 25,000 to 99,999 pageviews need long-form content on most pages.",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
      {
        label: "Must connect",
        value: "Google Analytics access",
        note: "Read-only access",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/6681661647515-Applying-to-Raptive-with-Google-Analytics",
      },
      {
        label: "Domain age",
        value: "At least six months",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
      {
        label: "Application",
        value:
          "Apply in the Raptive dashboard once you meet the traffic, country share, domain age, and Google Analytics rules.",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
    ],
    revenueShare: "75%",
    paymentTerms: "Net 45; paid on the 15th",
    paymentThreshold: "$25 for most methods; $100 for wire transfer",
    paymentMethods: [
      "US direct deposit",
      "eCheck or local bank transfer",
      "PayPal",
      "Paper check",
      "Wire transfer",
    ],
    sources: [
      {
        label: "Creator eligibility",
        url: "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
      },
      {
        label: "Applying with Google Analytics",
        url: "https://help.raptive.com/hc/en-us/articles/6681661647515-Applying-to-Raptive-with-Google-Analytics",
      },
      {
        label: "Getting started and share",
        url: "https://help.raptive.com/hc/en-us/articles/360035078152-Getting-Started-with-Raptive",
      },
      {
        label: "Payment timing",
        url: "https://help.raptive.com/hc/en-us/articles/202052255-When-do-I-get-paid",
      },
      {
        label: "Payment methods",
        url: "https://help.raptive.com/hc/en-us/articles/360013465192-Payment-Methods",
      },
      {
        label: "Payment thresholds",
        url: "https://help.raptive.com/hc/en-us/articles/360025379831-Why-didn-t-I-get-my-Raptive-payment",
      },
      {
        label: "Raptive application in the publisher dashboard",
        url: "https://dashboard.raptive.com/",
      },
    ],
    minTraffic: { amount: 25000, unit: "pageviews" },
  },
  refinery89: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Payment minimum",
        value: "€250 or $250",
        note: "a month, by region",
        sourceUrl:
          "https://refinery89.com/docs/faqs/finance/is-there-a-minimum-threshold-for-getting-paid/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "No traffic minimum published. Contact the team to discuss your needs and goals.",
        sourceUrl: "https://refinery89.com/docs/faqs/requirements/am-i-eligible/",
      },
      {
        label: "Visitor location",
        value: "Worldwide service availability; no qualifying country share published",
        sourceUrl:
          "https://refinery89.com/docs/faqs/about-refinery89/where-does-refinery89-operate-and-offer-its-services/",
      },
      {
        label: "Must connect",
        value: "Single Tag for websites or SDK for apps",
        sourceUrl:
          "https://refinery89.com/docs/faqs/onboarding/how-can-i-start-working-with-refinery89/",
      },
      {
        label: "Application",
        value:
          "The Get Started form takes a site or app and asks for a pageview range and country.",
        sourceUrl: "https://refinery89.com/get-started/",
      },
    ],
    revenueShare: null,
    paymentTerms: "Ask your Publisher Success Manager; no standard schedule is published",
    paymentThreshold: "€250 or $250, based on region",
    paymentMethods: ["Bank transfer", "eCheck", "Wire transfer", "PayPal"],
    sources: [
      { label: "Eligibility", url: "https://refinery89.com/docs/faqs/requirements/am-i-eligible/" },
      {
        label: "Publisher service locations",
        url: "https://refinery89.com/docs/faqs/about-refinery89/where-does-refinery89-operate-and-offer-its-services/",
      },
      {
        label: "How to start and connect",
        url: "https://refinery89.com/docs/faqs/onboarding/how-can-i-start-working-with-refinery89/",
      },
      {
        label: "Payment threshold",
        url: "https://refinery89.com/docs/faqs/finance/is-there-a-minimum-threshold-for-getting-paid/",
      },
      {
        label: "Payment timing",
        url: "https://refinery89.com/docs/faqs/finance/when-do-publishers-get-paid/",
      },
      {
        label: "Payment methods",
        url: "https://refinery89.com/docs/faqs/finance/what-are-the-payment-methods-available/",
      },
      { label: "Publisher and app Get Started form", url: "https://refinery89.com/get-started/" },
    ],
    minTraffic: null,
  },
  revcontent: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Payment minimum",
        value: "$250",
        note: "in the agreement; payment methods have their own minimums",
        sourceUrl: "https://help.revcontent.com/knowledge/publisher-terms",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "No minimum pageviews or traffic; publisher account and every domain are reviewed case by case",
        sourceUrl: "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
      },
      {
        label: "Content",
        value:
          "No illegal, infringing, pornographic, obscene, illicit-drug, or gambling-related content unless it is legal in the location offered.",
        sourceUrl: "https://help.revcontent.com/knowledge/publisher-terms",
      },
      {
        label: "Must connect",
        value: "After domain approval, Revcontent sends placement choices and widget code",
        sourceUrl: "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
      },
      {
        label: "Approval time",
        value: "A human team reviews each application and domain; no timing is stated",
        sourceUrl: "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
      },
    ],
    revenueShare: "Set in the applicable account or order terms; no standard public rate",
    paymentTerms: null,
    paymentThreshold:
      "$250 in the agreement; method minimums are $100 for US ACH, $100 for international PayPal, and $1,000 for international wire",
    paymentMethods: ["ACH (US)", "PayPal (international)", "Wire transfer (international)"],
    sources: [
      {
        label: "Publisher account creation and approval",
        url: "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
      },
      { label: "Publisher terms", url: "https://help.revcontent.com/knowledge/publisher-terms" },
      {
        label: "Publisher payment requirements and methods",
        url: "https://help.revcontent.com/knowledge/publisher-payment-requirements-methods",
      },
    ],
    minTraffic: { amount: 0, unit: "pageviews" },
  },
  setupad: {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Self-Serve entry",
        value: "10M+ monthly visits",
        note: "For the free Self-Serve plan, not the managed service.",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
      },
      {
        label: "Business Self-Serve fee",
        value: "€0.05 per 1,000 ad requests",
        note: "€50 minimum prepayment",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
      },
      {
        label: "Enterprise spend",
        value: "€1,000 minimum monthly spend",
        note: "50M+ visits; separate self-serve offer",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "Self-Serve plans start at 10 million visits a month. The managed service has no clear minimum.",
        note: "Setupad's referral page asks for 100,000+ monthly visitors, and older guides cite 100,000 visitors or sessions.",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
      },
      {
        label: "Visitor location",
        value: "Main traffic from the US, UK, Canada, or Australia",
        sourceUrl: "https://setupad.com/blog/best-ad-networks-for-publishers/",
      },
      {
        label: "Content",
        value: "Follow Setupad's quality policy; low-quality sites are not accepted",
        sourceUrl: "https://setupad.com/blog/best-ad-networks-for-publishers/",
      },
      {
        label: "Must connect",
        value: "Add ads.txt and use Setupad demand sources, including Google",
        sourceUrl: "https://setupad.com/blog/best-ad-networks-for-publishers/",
      },
      {
        label: "Self-Serve",
        value:
          "Needs your own Google Ad Manager, direct SSP deals, a high-quality site, and Setupad's approval",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
      },
      {
        label: "Application",
        value:
          "The online form is for Self-Serve. It asks for a plan and Google Analytics verification of your domain.",
        sourceUrl: "https://signup.setupad.com/?lang=en&type=7",
      },
    ],
    revenueShare:
      "Optional Setupad reseller demand takes 20%; Self-Serve direct demand uses a €0.05 CPM fee",
    paymentTerms:
      "Net 60 for published managed terms and optional reseller demand; direct SSP partners pay under their own agreements",
    paymentThreshold: "$100 for the managed service; no minimum stated for reseller demand",
    paymentMethods: ["Bank transfer", "PayPal", "Payoneer", "Wise", "Revolut", "Paysera"],
    sources: [
      {
        label: "Setupad publisher requirements and payment guidance",
        url: "https://setupad.com/blog/best-ad-networks-for-publishers/",
      },
      {
        label: "Setupad Self-Serve plans, requirements and billing",
        url: "https://setupad.com/setupad-self-serve/",
      },
      { label: "Setupad current platform overview", url: "https://setupad.com/" },
      { label: "Setupad SSP guide", url: "https://setupad.com/blog/top-ssps-for-publishers/" },
      {
        label: "Setupad Self-Serve application",
        url: "https://signup.setupad.com/?lang=en&type=7",
      },
      {
        label: "Older Setupad traffic comparison",
        url: "https://setupad.com/blog/ezoic-vs-adsense-vs-setupad/",
      },
      {
        label: "Setupad referral program qualification",
        url: "https://setupad.com/?p=1128",
      },
    ],
    minTraffic: null,
    joinSummary: "Self-Serve: 10M+ monthly visits; managed service has no clear public minimum",
  },
  "she-media": {
    checkedAt: "2026-12-10",
    keyNumbers: [
      {
        label: "Traffic to join",
        value: "50,000+",
        note: "monthly pageviews",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Your share",
        value: "75%",
        note: "of gross open-marketplace programmatic revenue, from SHE Media's March 2023 guide",
        sourceUrl: "https://www.shemedia.com/member-spotlight/member-guide-for-partners",
      },
      {
        label: "Pay day",
        value: "Net 35",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "At least 50,000 pageviews a month for standard approval",
        note: "Smaller sites can get a case-by-case review. No lower number is published.",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Visitor location",
        value: "At least 30% US traffic",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Content",
        value: "Original, high-quality, brand-safe, human-led content",
        note: "AI-generated images need a clear disclaimer",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Google standing",
        value: "Good track record with Google ad products and platforms",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Must connect",
        value: "Google MCM and ads.txt",
        sourceUrl:
          "https://support.shemedia.com/hc/en-us/articles/19361668032027-Onboarding-Guide-for-Wordpress-Sites",
      },
      {
        label: "Approval time",
        value: "3–4 weeks for a response",
        note: "That's when you hear back, not a promised decision.",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Analytics",
        value: "Google Analytics access",
        sourceUrl: "https://apply.shemedia.com/",
      },
      {
        label: "Site age",
        value: "At least 90 days",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Ad inventory",
        value: "Exclusive mobile and desktop banner ads",
        note: "Affiliate links and banners are exceptions",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Contract",
        value:
          "12-month auto-renewing agreement (60 days' notice to cancel); rejected sites wait 6 months to reapply",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Payout countries",
        value: "Applicants must live in a PayPal-supported country",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
      },
      {
        label: "Application",
        value:
          "The form asks for average monthly Google Analytics pageviews, current ad networks, and your platform. Sites built on Wix aren't eligible.",
        sourceUrl: "https://apply.shemedia.com/",
      },
    ],
    revenueShare:
      "75% of gross open-marketplace programmatic revenue; up to 75% of direct and private marketplace revenue, from the 2023 Member Guide",
    paymentTerms: "Net 35 after the month closes",
    paymentThreshold: "$20, from the 2023 Member Guide",
    paymentMethods: [
      "US direct deposit/ACH",
      "US check if ACH is unavailable",
      "PayPal for international publishers",
      "Wise/ACH or wire for international publishers if approved",
    ],
    sources: [
      { label: "Partner FAQ", url: "https://www.shemedia.com/partner-network/faqs" },
      { label: "Publisher application", url: "https://apply.shemedia.com/" },
      {
        label: "WordPress onboarding guide",
        url: "https://support.shemedia.com/hc/en-us/articles/19361668032027-Onboarding-Guide-for-Wordpress-Sites",
      },
      {
        label: "Blogger onboarding guide",
        url: "https://support.shemedia.com/hc/en-us/articles/30950543170971-Onboarding-Guide-for-Blogger-Sites",
      },
      {
        label: "Member Guide, updated March 2023",
        url: "https://www.shemedia.com/member-spotlight/member-guide-for-partners",
      },
      {
        label: "International payment options, updated April 2025",
        url: "https://support.shemedia.com/hc/en-us/articles/35987097977627-Payment-Options-for-Publishers-Outside-the-US",
      },
    ],
    joinSummary: "50,000 pageviews a month; smaller sites need individual review",
    minTraffic: { amount: 50000, unit: "pageviews" },
  },
  "snack-media": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Referral program traffic",
        value: "1 million",
        note: "impressions, only for the referral program; not a general minimum",
        sourceUrl: "https://www.snack-media.com/referral/",
      },
      {
        label: "Notice to leave",
        value: "30 days",
        sourceUrl:
          "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value:
          "No traffic minimum in the 2025 publisher agreement. The 1 million impressions rule is only for the referral program.",
        sourceUrl:
          "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
      },
      {
        label: "Content",
        value: "No hateful, pornographic, illegal, or infringing content",
        note: "The referral program also excludes sensitive and gambling sites",
        sourceUrl: "https://www.snack-media.com/brand-safety-policy/",
      },
      {
        label: "Google standing",
        value: "Must comply with Google policies for the referral program",
        sourceUrl: "https://www.snack-media.com/referral/",
      },
      {
        label: "Must connect",
        value: "Share live traffic stats and install network tags",
        note: "Tags must be live within 14 days of the agreement date",
        sourceUrl:
          "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
      },
      {
        label: "Exclusivity",
        value:
          "The standard agreement gives Snack exclusive rights for its listed services and ad sales. The details are on your contract's cover sheet.",
        sourceUrl:
          "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
      },
    ],
    revenueShare: null,
    paymentTerms: "Within 30 days after the month when Snack Media receives the advertiser funds",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Publisher referral eligibility", url: "https://www.snack-media.com/referral/" },
      { label: "Brand safety policy", url: "https://www.snack-media.com/brand-safety-policy/" },
      {
        label: "2025 publisher agreement terms",
        url: "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
      },
      {
        label: "Terms page",
        url: "https://www.snack-media.com/Ad_Network_Terms_and_Conditions_for_Publishers/",
      },
      { label: "Snack publisher services", url: "https://www.snack-media.com/publishers/" },
    ],
    minTraffic: null,
  },
  sovrn: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Visits to join",
        value: "More than 100,000",
        note: "visits a month, strictly more than 100,000",
        sourceUrl:
          "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
      },
      {
        label: "Payment minimum",
        value: "$25",
        note: "$50 for wire",
        sourceUrl: "https://knowledge.sovrn.com/kb/what-is-the-minimum-payment-threshold-for-sovrn",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "More than 100,000 visits a month for Ad Exchange",
        sourceUrl:
          "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
        note: "Sovrn counts visits, not sessions.",
      },
      {
        label: "Content",
        value:
          "Content published in the last 4 months, privacy and brand-safety policies, and not made for children or only for under-16s",
        sourceUrl:
          "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
      },
      {
        label: "Must connect",
        value:
          "Provide an operational business domain and current ads.txt ownership details; intermediaries also need sellers.json",
        sourceUrl:
          "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
      },
      {
        label: "Approval time",
        value:
          "Depends on external checks and possible manual review; no fixed estimate. File updates often show within about two business days.",
        sourceUrl:
          "https://knowledge.sovrn.com/kb/what-is-sovrn-s-approval-process-for-the-ad-exchange",
      },
      {
        label: "Application",
        value:
          "Create a platform account first, then start Ad Exchange onboarding; Sovrn Commerce is a separate product.",
        sourceUrl: "https://platform.sovrn.com/account/signup",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: "$25 standard; $50 for wire transfer",
    paymentMethods: [
      "PayPal",
      "ACH (US)",
      "Wire transfer",
      "eCheck/local transfer",
      "Paper check (US)",
    ],
    sources: [
      {
        label: "Property approval requirements",
        url: "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
      },
      {
        label: "Approval process and timing",
        url: "https://knowledge.sovrn.com/kb/what-is-sovrn-s-approval-process-for-the-ad-exchange",
      },
      {
        label: "Current payment methods",
        url: "https://knowledge.sovrn.com/kb/how-do-i-get-paid-for-the-ad-exchange",
      },
      {
        label: "Payment thresholds",
        url: "https://knowledge.sovrn.com/kb/what-is-the-minimum-payment-threshold-for-sovrn",
      },
      { label: "Ad Exchange account sign-up", url: "https://platform.sovrn.com/account/signup" },
    ],
    minTraffic: { amount: 100000, unit: "visits", label: "More than 100,000 visits a month" },
  },
  sparteo: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Traffic",
        value: "No traffic minimum published.",
        sourceUrl: "https://corporate.sparteo.com/",
      },
      {
        label: "Application",
        value: "Contact the sales team. There's no self-serve sign-up.",
        sourceUrl: "https://corporate.sparteo.com/contact",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Company and publisher services", url: "https://corporate.sparteo.com/" },
      {
        label: "Publisher technology privacy notice",
        url: "https://corporate.sparteo.com/services-privacy-notice",
      },
      {
        label: "Publisher platform case study",
        url: "https://corporate.sparteo.com/post/w3schools-rpm-uplift-unified-monetisation-stack",
      },
      {
        label: "Company expansion update",
        url: "https://corporate.sparteo.com/post/sparteo-strengthens-supply-leadership-to-accelerate-global-expansion",
      },
      { label: "Sparteo company LinkedIn", url: "https://www.linkedin.com/company/sparteo" },
      { label: "Publisher contact form", url: "https://corporate.sparteo.com/contact" },
    ],
    minTraffic: null,
  },
  taboola: {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Pay day",
        value: "45 days after the end of your launch month",
        sourceUrl: "https://pubhelp.taboola.com/hc/en-us/articles/360003179673-Payment-Schedule",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "No traffic minimum in Taboola's account guide",
        sourceUrl:
          "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      },
      {
        label: "Content",
        value: "Own or properly license content and follow the Publisher Policy",
        sourceUrl:
          "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      },
      {
        label: "Must connect",
        value: "Install Taboola widget code",
        sourceUrl: "https://developers.taboola.com/web-integrations/docs/welcome",
      },
      {
        label: "Approval time",
        value: "Team responds within 48 hours",
        note: "That's a reply, not final approval.",
        sourceUrl:
          "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      },
      {
        label: "Applicant age",
        value: "At least 18 years old",
        sourceUrl:
          "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      },
      {
        label: "Exclusivity",
        value:
          "Exclusive only against other third-party recommendation services under current guide",
        sourceUrl:
          "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      },
    ],
    revenueShare: "Set in the applicable publisher Order; no standard public percentage",
    paymentTerms:
      "First payment 45 days after the end of your launch month; invoices usually sent around the 10th",
    paymentThreshold: null,
    paymentMethods: ["Payoneer (most publishers); exceptions vary by location"],
    sources: [
      {
        label: "New publisher account guide",
        url: "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      },
      {
        label: "Publisher policy",
        url: "https://pubhelp.taboola.com/hc/en-us/articles/360033751274-Taboola-Publisher-Policy",
      },
      {
        label: "Web integration guide",
        url: "https://developers.taboola.com/web-integrations/docs/welcome",
      },
      {
        label: "Account setup and payment methods",
        url: "https://pubhelp.taboola.com/hc/en-us/articles/360003157054-Account-Set-Up",
      },
      {
        label: "Payment schedule",
        url: "https://pubhelp.taboola.com/hc/en-us/articles/360003179673-Payment-Schedule",
      },
    ],
    minTraffic: null,
  },
  teads: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Traffic",
        value: "Partnerships go through sales. No traffic minimum published.",
        sourceUrl: "https://www.teads.com/media-owners",
      },
    ],
    revenueShare:
      "Terms vary by contract; revenue-share rates may vary with pageview volume or total revenue",
    paymentTerms:
      "Negotiated in the media-partner contract; no standard payment interval is published",
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Media owner partnership", url: "https://www.teads.com/media-owners" },
      {
        label: "2025 annual filing describing publisher agreements and negotiated payment timing",
        url: "https://www.sec.gov/Archives/edgar/data/1454938/000145493826000015/tead-20251231.htm",
      },
    ],
    minTraffic: null,
  },
  "the-moneytizer": {
    checkedAt: "2026-11-02",
    keyNumbers: [
      {
        label: "Organic audience to join",
        value: "300,000 unique visitors",
        note: "organic, in the last 30 days, from the US, UK, and Canada",
        sourceUrl: "https://us.themoneytizer.com/faq/validation-criteria",
      },
      {
        label: "Publisher share",
        value: "At least 70%",
        note: "of pre-tax advertiser billings",
        sourceUrl: "https://www.themoneytizer.com/cgu",
      },
      {
        label: "Payout threshold",
        value: "€50 or $50",
        note: "market-specific",
        sourceUrl: "https://us.themoneytizer.com/category/payments-invoices",
      },
    ],
    joining: [
      {
        label: "Traffic",
        value: "At least 300,000 organic unique visitors in the 30 days before you register",
        sourceUrl: "https://us.themoneytizer.com/faq/validation-criteria",
      },
      {
        label: "Visitor location",
        value: "Qualifying organic unique visitors must be from the US, UK, or Canada",
        sourceUrl: "https://us.themoneytizer.com/faq/validation-criteria",
      },
      {
        label: "Content",
        value:
          "Your own domain and server access, enough current content, and none of the restricted categories",
        sourceUrl: "https://us.themoneytizer.com/faq/validation-criteria",
      },
      {
        label: "Must connect",
        value: "Install ads.txt and ad tags; use a consent banner for EU traffic",
        sourceUrl: "https://us.themoneytizer.com/publisherguide",
      },
      {
        label: "Approval time",
        value: "A quality review follows website registration; no timing stated",
        sourceUrl: "https://us.themoneytizer.com/publisherguide",
      },
      {
        label: "Application",
        value:
          "Register an account, add the owned website in the portal, then wait for a quality review.",
        sourceUrl: "https://us.themoneytizer.com/",
      },
    ],
    revenueShare: "At least 70% of the pre-tax amount billed to advertisers under published Terms",
    paymentTerms:
      "An invoice is generated automatically at the threshold and is payable 60 days after its issue date",
    paymentThreshold: "€50 in the terms; $50 in the US publisher FAQ",
    paymentMethods: ["Bank transfer", "PayPal"],
    sources: [
      { label: "Publisher terms and conditions", url: "https://www.themoneytizer.com/cgu" },
      { label: "Publisher guide", url: "https://us.themoneytizer.com/publisherguide" },
      { label: "US payments FAQ", url: "https://us.themoneytizer.com/category/payments-invoices" },
      {
        label: "US validation criteria",
        url: "https://us.themoneytizer.com/faq/validation-criteria",
      },
      { label: "US publisher sign-up page", url: "https://us.themoneytizer.com/" },
    ],
    minTraffic: null,
    joinSummary: "300,000 unique organic visitors in 30 days from the US, UK, or Canada",
  },
  venatus: {
    checkedAt: "2026-11-02",
    keyNumbers: [],
    joining: [
      {
        label: "Traffic",
        value: "Sales-led publisher review; no numeric threshold published",
        sourceUrl: "https://www.venatus.com/contact/for-publishers",
      },
      {
        label: "Content",
        value:
          "Must pass a human audit; prohibited content includes hate speech, adult, illegal filesharing/downloads/streaming or hacking, and promotion of drugs/tobacco/firearms",
        sourceUrl: "https://www.venatus.com/brand-safety",
      },
    ],
    revenueShare: null,
    paymentTerms: null,
    paymentThreshold: null,
    paymentMethods: [],
    sources: [
      { label: "Publisher brand-safety standards", url: "https://www.venatus.com/brand-safety" },
      { label: "Publisher contact page", url: "https://www.venatus.com/contact/for-publishers" },
      { label: "Venatus company site", url: "https://www.venatus.com/" },
      { label: "Venatus company LinkedIn", url: "https://www.linkedin.com/company/we-are-venatus" },
    ],
    minTraffic: null,
  },
};
