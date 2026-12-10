// Compact source facts copied from content_docs/ad-networks/recommendation-profiles-{a,b}.json.
// Research prose and observations are intentionally excluded from the browser bundle.
import type { AdNetworkProfile } from "./types.ts";

export const profileFacts: Record<
  string,
  Pick<AdNetworkProfile, "applyUrl" | "bars" | "alsoNeeds" | "sources" | "joiningSourceUrls">
> = {
  adapex: {
    applyUrl: "https://adapex.io/get-in-touch/",
    bars: [],
    alsoNeeds: ["content_policies", "own_gam"],
    sources: [
      { label: "Adapex: Publisher FAQ", url: "https://adapex.io/faqs/", checkedAt: "2026-10-22" },
      {
        label: "Adapex: Contact route",
        url: "https://adapex.io/contact/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Adapex: publisher question",
        url: "https://www.reddit.com/r/adops/comments/yvtwkr",
        checkedAt: "2026-10-22",
      },
      { label: "Adapex: Contact", url: "https://adapex.io/get-in-touch/", checkedAt: "2026-10-22" },
    ],
    joiningSourceUrls: ["https://adapex.io/faqs/", "https://adapex.io/get-in-touch/"],
  },
  aditude: {
    applyUrl: "https://www.aditude.com/contact",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "Aditude: Publisher platform",
        url: "https://www.aditude.com/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Aditude: Case studies",
        url: "https://www.aditude.com/case-studies",
        checkedAt: "2026-10-22",
      },
      {
        label: "Aditude: Dexerto case study",
        url: "https://www.aditude.com/case-studies/dexerto",
        checkedAt: "2026-10-22",
      },
      {
        label: "Aditude: Visual design app ad discussion",
        url: "https://www.reddit.com/r/adops/comments/1ozpww8",
        checkedAt: "2026-10-22",
      },
      {
        label: "Aditude: Publisher contact",
        url: "https://www.aditude.com/contact",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: ["https://www.aditude.com/", "https://www.aditude.com/contact"],
  },
  adnimation: {
    applyUrl: "https://www.adnimation.com/get-started/",
    bars: [
      {
        metric: "none",
        comparator: "none",
        amount: null,
        currency: null,
        period: null,
        scope: "all site sizes subject to review",
        program: "MAP",
        kind: "requirement",
        sourceUrl: "https://www.adnimation.com/map/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "Adnimation: Publisher FAQ",
        url: "https://www.adnimation.com/faqs/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Adnimation: MAP program",
        url: "https://www.adnimation.com/map/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Adnimation: Co-founder interview",
        url: "https://www.adnimation.com/adnimation-co-founder-talks-plans-for-growth-with-mergermarket/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Adnimation: Case study",
        url: "https://www.adnimation.com/case-study/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: ["https://www.adnimation.com/faqs/", "https://www.adnimation.com/map/"],
  },
  adpushup: {
    applyUrl: "https://www.adpushup.com/publisher/get-started/",
    bars: [
      {
        metric: "ad_revenue_month",
        comparator: "at_least",
        amount: 3000,
        currency: "USD",
        period: "month",
        scope: "small publisher discussion",
        program: null,
        kind: "guidance",
        sourceUrl: "https://www.adpushup.com/blog/best-ad-networks-for-small-publishers/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "AdPushup: Onboarding",
        url: "https://www.adpushup.com/publisher/get-started/",
        checkedAt: "2026-10-22",
      },
      {
        label: "AdPushup: Small-publisher article",
        url: "https://www.adpushup.com/blog/best-ad-networks-for-small-publishers/",
        checkedAt: "2026-10-22",
      },
      {
        label: "AdPushup: Terms",
        url: "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
        checkedAt: "2026-10-22",
      },
      {
        label: "AdPushup: Publisher roster analysis",
        url: "https://adxdesk.com/blog/adpushup-review/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.adpushup.com/publisher/get-started/",
      "https://www.adpushup.com/blog/best-ad-networks-for-small-publishers/",
      "https://www.adpushup.com/wp-content/uploads/2022/04/Terms-of-Service.pdf",
    ],
  },
  "amazon-publisher-services": {
    applyUrl: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
    bars: [],
    alsoNeeds: ["direct_representation", "exclusive", "invitation_only", "own_gam"],
    sources: [
      {
        label: "Amazon Publisher Services: Current UAM page",
        url: "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
        checkedAt: "2026-10-22",
      },
      {
        label: "Amazon Publisher Services: UAM FAQ / fee terms",
        url: "https://aps.amazon.com/aps/wp-content/uploads/2023/01/aps_uam_update_011123-FINAL.pdf",
        checkedAt: "2026-10-22",
      },
      {
        label: "Amazon Publisher Services: UAM applicant report",
        url: "https://www.reddit.com/r/adops/comments/v0ec6t",
        checkedAt: "2026-10-22",
      },
      {
        label: "Amazon Publisher Services: TAM/UAM use",
        url: "https://www.reddit.com/r/adops/comments/1mss9ei",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://publishers.advertising.a2z.com/aps/unified-ad-marketplace/index.html",
      "https://aps.amazon.com/aps/wp-content/uploads/2023/01/aps_uam_update_011123-FINAL.pdf",
    ],
  },
  "anymind-anymanager": {
    applyUrl: "https://anymindgroup.com/contact/",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "AnyMind: AnyManager product",
        url: "https://anymindgroup.com/products/anymanager/",
        checkedAt: "2026-10-22",
      },
      {
        label: "AnyMind: Publisher cases",
        url: "https://anymindgroup.com/case-study/?business=publishergrowth&pa=2",
        checkedAt: "2026-10-22",
      },
      {
        label: "AnyMind: AnyManager terms",
        url: "https://anymanager.io/terms-of-service/",
        checkedAt: "2026-10-22",
      },
      {
        label: "AnyMind: IR FAQ",
        url: "https://anymindgroup.com/ir/faq/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://anymindgroup.com/products/anymanager/",
      "https://anymanager.io/terms-of-service/",
    ],
  },
  "buysellads-carbon-ads": {
    applyUrl: "https://www.carbonads.net/join",
    bars: [],
    alsoNeeds: ["english", "exclusive"],
    sources: [
      { label: "Carbon: FAQ", url: "https://www.carbonads.net/faq", checkedAt: "2026-10-22" },
      { label: "Carbon: About", url: "https://www.carbonads.net/about", checkedAt: "2026-10-22" },
      { label: "Carbon: Join", url: "https://www.carbonads.net/join", checkedAt: "2026-10-22" },
      {
        label: "Carbon: Partner comparison",
        url: "https://www.reddit.com/r/adops/comments/1oxy825",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.carbonads.net/faq",
      "https://www.carbonads.net/about",
      "https://www.carbonads.net/join",
    ],
  },
  clickio: {
    applyUrl: "https://clickio.com/contact/",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 100000,
        currency: null,
        period: "month",
        scope: "UK, France, US, Australia, Canada",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 250000,
        currency: null,
        period: "month",
        scope: "Italy, Spain",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 300000,
        currency: null,
        period: "month",
        scope: "rest of Europe",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 500000,
        currency: null,
        period: "month",
        scope: "Portugal",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 750000,
        currency: null,
        period: "month",
        scope: "Brazil, Colombia, Mexico",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 1000000,
        currency: null,
        period: "month",
        scope: "rest of Latin America and world",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        metric: "ad_revenue_month",
        comparator: "more_than",
        amount: 500,
        currency: "USD",
        period: "month",
        scope: "below regional PV guide",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "Clickio: Entry standards",
        url: "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
        checkedAt: "2026-10-22",
      },
      {
        label: "Clickio: Payments",
        url: "https://docs.clickio.com/books/get-started/page/payments-billing",
        checkedAt: "2026-10-22",
      },
      {
        label: "Clickio: Publisher agreement",
        url: "https://legal.clickio.com/PublisherAgreement/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Clickio: Publisher Clickio discussion",
        url: "https://www.reddit.com/r/adops/comments/vi0i7e",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://docs.clickio.com/books/clickio-entry-standards/page/clickio-entry-standards",
    ],
  },
  concert: {
    applyUrl: "https://www.voxmedia.com/brands/concert",
    bars: [],
    alsoNeeds: ["exclusive"],
    sources: [
      {
        label: "Concert: SSP launch",
        url: "https://www.voxmedia.com/2022/6/7/23157157/vox-media-concert-ssp-publisher-led-supply-side-platform-trade-desk-as-an-exclusive-launch-partner/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Concert: Publisher group",
        url: "https://www.voxmedia.com/about-vox-media/2018/5/31/17413008/top-digital-publishers-join-concert-to-create-largest-premium-advertising-marketplace-online/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Concert: Trade coverage",
        url: "https://www.marketingbrew.com/stories/2022/10/19/why-vox-media-continues-to-invest-in-ad-tech",
        checkedAt: "2026-10-22",
      },
      {
        label: "Concert: Advertiser terms",
        url: "https://admanager.concert.io/terms",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.voxmedia.com/2022/6/7/23157157/vox-media-concert-ssp-publisher-led-supply-side-platform-trade-desk-as-an-exclusive-launch-partner/",
      "https://www.voxmedia.com/about-vox-media/2018/5/31/17413008/top-digital-publishers-join-concert-to-create-largest-premium-advertising-marketplace-online/",
    ],
  },
  dokira: {
    applyUrl: "https://dokira.com/apply",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 500000,
        currency: null,
        period: "month",
        scope: "publisher site",
        program: null,
        kind: "guidance",
        sourceUrl: "https://dokira.com/blog/adsense-alternative-high-traffic",
        checkedAt: "2026-12-08",
      },
      {
        metric: "tier1_share",
        comparator: "more_than",
        amount: 50,
        currency: null,
        period: null,
        scope: "publisher audience",
        program: null,
        kind: "guidance",
        sourceUrl: "https://dokira.com/publishers",
        checkedAt: "2026-12-08",
      },
    ],
    alsoNeeds: ["content_policies", "own_domain"],
    sources: [
      {
        label: "Dokira: For publishers",
        url: "https://dokira.com/publishers",
        checkedAt: "2026-12-08",
      },
      { label: "Dokira: Publisher FAQ", url: "https://dokira.com/faq", checkedAt: "2026-12-08" },
      {
        label: "Dokira: Publisher terms (AGB)",
        url: "https://dokira.com/agb",
        checkedAt: "2026-12-08",
      },
      {
        label: "Dokira: Publisher policies",
        url: "https://dokira.com/richtlinien",
        checkedAt: "2026-12-08",
      },
      {
        label: "Dokira: Blog post with traffic guidance",
        url: "https://dokira.com/blog/adsense-alternative-high-traffic",
        checkedAt: "2026-12-08",
      },
      { label: "Dokira: Create account", url: "https://dokira.com/apply", checkedAt: "2026-12-08" },
    ],
    joiningSourceUrls: [
      "https://dokira.com/publishers",
      "https://dokira.com/richtlinien",
      "https://dokira.com/blog/adsense-alternative-high-traffic",
      "https://dokira.com/apply",
    ],
  },
  ethicalads: {
    applyUrl: "https://www.ethicalads.io/publishers/",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 50000,
        currency: null,
        period: "month",
        scope: "developer sites",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.ethicalads.io/publishers/faq/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "EthicalAds: FAQ",
        url: "https://www.ethicalads.io/publishers/faq/",
        checkedAt: "2026-10-22",
      },
      {
        label: "EthicalAds: Policy",
        url: "https://www.ethicalads.io/publisher-policy/",
        checkedAt: "2026-10-22",
      },
      {
        label: "EthicalAds: Guide",
        url: "https://www.ethicalads.io/publisher-guide/",
        checkedAt: "2026-10-22",
      },
      {
        label: "EthicalAds: Terms",
        url: "https://www.ethicalads.io/terms-of-service/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.ethicalads.io/publishers/faq/",
      "https://www.ethicalads.io/publisher-policy/",
      "https://www.ethicalads.io/publisher-guide/",
    ],
  },
  ezoic: {
    applyUrl: "https://www.ezoic.com/get-started/",
    bars: [
      {
        metric: "monthly_active_users",
        comparator: "at_least",
        amount: 250000,
        currency: null,
        period: "month",
        scope: "new sites",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies", "google_standing", "incubator_limited"],
    sources: [
      {
        label: "Ezoic: Requirements",
        url: "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
        checkedAt: "2026-10-22",
      },
      {
        label: "Ezoic: Incubator",
        url: "https://support.ezoic.com/kb/article/ezoic-incubator-program",
        checkedAt: "2026-10-23",
      },
      { label: "Ezoic: Terms", url: "https://www.ezoic.com/terms", checkedAt: "2026-10-22" },
      {
        label: "Ezoic: publisher earnings",
        url: "https://www.reddit.com/r/adops/comments/1ftuclz",
        checkedAt: "2026-10-22",
      },
      {
        label: "Ezoic: Incubator rejection",
        url: "https://www.reddit.com/r/Blogging/comments/1uv87ne",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://support.ezoic.com/kb/article/getting-started-ezoics-requirements?id=getting-started-ezoics-requirements&lang=es-ES",
      "https://support.ezoic.com/kb/article/ezoic-incubator-program",
    ],
  },
  freestar: {
    applyUrl: "https://freestar.com/contact-us/",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 1000000,
        currency: null,
        period: "month",
        scope: "typical publisher scale",
        program: null,
        kind: "guidance",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
        checkedAt: "2026-10-22",
      },
      {
        metric: "tier1_share",
        comparator: "at_least",
        amount: 50,
        currency: null,
        period: null,
        scope: "US/UK/Canada/NZ/Australia",
        program: null,
        kind: "requirement",
        sourceUrl: "https://freestar.com/publisher-quality-requirements/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies", "ga_access", "organic_audience_50"],
    sources: [
      {
        label: "Freestar: Quality requirements",
        url: "https://freestar.com/publisher-quality-requirements/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Freestar: Contact/onboarding",
        url: "https://freestar.com/contact-us/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Freestar: publisher discussion",
        url: "https://www.reddit.com/r/adops/comments/bxgb6c",
        checkedAt: "2026-10-22",
      },
      {
        label: "Freestar: comparison",
        url: "https://www.reddit.com/r/adops/comments/mcb34i",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://freestar.com/publisher-quality-requirements/",
      "https://freestar.com/contact-us/",
    ],
  },
  "geniee-ssp": {
    applyUrl: "https://admin.genieessp.com/app/signup/en_US",
    bars: [],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "Geniee SSP: SSP overview",
        url: "https://en.geniee.co.jp/services/publishers/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Geniee SSP: Geniee Japan SSP",
        url: "https://geniee.co.jp/products/ssp/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Geniee SSP: Publisher terms, 2025",
        url: "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
        checkedAt: "2026-10-22",
      },
      {
        label: "Geniee SSP: English publisher terms, older",
        url: "https://s.geniee.jp/aladdin/resources/GenieeInternational/terms_geniee_en.pdf",
        checkedAt: "2026-10-22",
      },
      {
        label: "Geniee SSP: Technology footprint estimate",
        url: "https://www.redvolcano.io/data/technologies/geniee-monetization/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://en.geniee.co.jp/services/publishers/",
      "https://geniee.co.jp/doc/terms_of_service_en20250831.pdf",
    ],
  },
  "google-adsense": {
    applyUrl: "https://www.google.com/adsense/start/",
    bars: [
      {
        metric: "none",
        comparator: "none",
        amount: null,
        currency: null,
        period: null,
        scope: "site",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "AdSense: Eligibility",
        url: "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
        checkedAt: "2026-10-22",
      },
      {
        label: "AdSense: Activation and review",
        url: "https://support.google.com/adsense/answer/7402256?hl=en-AG",
        checkedAt: "2026-10-22",
      },
      {
        label: "AdSense: Share",
        url: "https://support.google.com/adsense/answer/180195?hl=en",
        checkedAt: "2026-10-22",
      },
      {
        label: "AdSense: Calculator-site rejection report",
        url: "https://www.reddit.com/r/passive_income/comments/1tyq291",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://support.google.com/adsense/answer/9724/eligibility-requirements-for-adsense?hl=en-uk",
      "https://support.google.com/adsense/answer/7402256?hl=en-AG",
    ],
  },
  infolinks: {
    applyUrl: "https://www.infolinks.com/publishers/",
    bars: [
      {
        metric: "none",
        comparator: "none",
        amount: null,
        currency: null,
        period: null,
        scope: "all sizes subject to review",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://sites0001.infolinks.com/support/quality/what-are-the-eligibility-criteria-for-my-site-to-qualify-with-infolinks",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "Infolinks: Eligibility",
        url: "https://sites0001.infolinks.com/support/quality/what-are-the-eligibility-criteria-for-my-site-to-qualify-with-infolinks",
        checkedAt: "2026-10-22",
      },
      {
        label: "Infolinks: Signup",
        url: "https://sites0001.infolinks.com/support/account/how-do-i-sign-up-as-an-infolinks-publisher",
        checkedAt: "2026-10-22",
      },
      {
        label: "Infolinks: Payments",
        url: "https://sites0001.infolinks.com/support/payments/what-are-my-payment-options",
        checkedAt: "2026-10-22",
      },
      {
        label: "Infolinks: Publisher agreement",
        url: "https://sites0001.infolinks.com/service-agreement",
        checkedAt: "2026-10-22",
      },
      {
        label: "Infolinks: Publisher review page",
        url: "https://www.trustpilot.com/review/infolinks.com",
        checkedAt: "2026-10-22",
      },
      {
        label: "Infolinks: Software reviews",
        url: "https://www.g2.com/products/infolinks/reviews",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://sites0001.infolinks.com/support/quality/what-are-the-eligibility-criteria-for-my-site-to-qualify-with-infolinks",
      "https://sites0001.infolinks.com/support/account/how-do-i-sign-up-as-an-infolinks-publisher",
      "https://sites0001.infolinks.com/service-agreement",
    ],
  },
  "journey-by-mediavine": {
    applyUrl: "https://publishers.mediavine.com/join",
    bars: [
      {
        metric: "tier1_sessions_30d",
        comparator: "at_least",
        amount: 5000,
        currency: null,
        period: "30_days",
        scope: "the US/UK/Canada/Australia/Germany/France/the Netherlands",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
        checkedAt: "2026-11-19",
      },
    ],
    alsoNeeds: ["domain_age_4_months", "ga_access", "not_wix", "not_blogspot", "google_standing"],
    sources: [
      {
        label: "Journey: Minimum requirements",
        url: "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
        checkedAt: "2026-11-19",
      },
      {
        label: "Journey: Mediavine application requirements",
        url: "https://www.mediavine.com/application-requirements/",
        checkedAt: "2026-11-19",
      },
      {
        label: "Journey: setup and terms",
        url: "https://www.journeymv.com/getting-started-with-journey-by-mediavine/",
        checkedAt: "2026-11-19",
      },
      {
        label: "Journey: Approval criteria",
        url: "https://help.mediavine.com/what-does-it-take-to-get-approved-by-mediavine/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Journey: acceptance report",
        url: "https://www.reddit.com/r/Blogging/comments/1ezlcpk",
        checkedAt: "2026-10-22",
      },
      {
        label: "Journey: German Journey report",
        url: "https://www.reddit.com/r/Blogging/comments/1dkzgsl",
        checkedAt: "2026-10-22",
      },
      {
        label: "Journey: application routing report",
        url: "https://www.reddit.com/r/adops/comments/1vn39i3",
        checkedAt: "2026-10-22",
      },
      {
        label: "Journey: earnings report",
        url: "https://www.reddit.com/r/adops/comments/1wq2v87",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://journeymv.zendesk.com/hc/en-us/articles/24633185741723-Journey-Minimum-Requirements",
      "https://www.mediavine.com/application-requirements/",
      "https://help.mediavine.com/what-does-it-take-to-get-approved-by-mediavine/",
    ],
  },
  "media-net": {
    applyUrl: "https://www.media.net/publishers",
    bars: [],
    alsoNeeds: ["content_policies", "exclusive"],
    sources: [
      {
        label: "Media.net: Publisher page",
        url: "https://www.media.net/publishers",
        checkedAt: "2026-10-22",
      },
      {
        label: "Media.net: Inventory policy",
        url: "https://www.media.net/legal/inventorypolicies/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Media.net: Publisher agreement",
        url: "https://www.media.net/legal/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Media.net: Publisher support complaint",
        url: "https://www.reddit.com/r/adops/comments/15ql4jb",
        checkedAt: "2026-10-22",
      },
      {
        label: "Media.net: Header-bidding comparison",
        url: "https://www.reddit.com/r/adops/comments/ddntw5",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.media.net/publishers",
      "https://www.media.net/legal/inventorypolicies/",
      "https://www.media.net/legal/",
    ],
  },
  mediavine: {
    applyUrl: "https://www.mediavine.com/application-requirements/",
    bars: [
      {
        metric: "ad_revenue_previous_calendar_year",
        comparator: "at_least",
        amount: 5000,
        currency: "USD",
        period: "previous_calendar_year",
        scope: "site",
        program: null,
        kind: "requirement",
        sourceUrl: "https://help.mediavine.com/programs-and-the-publisher-path-to-growth",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies", "google_standing"],
    sources: [
      {
        label: "Mediavine: Publisher Path and previous-year revenue",
        url: "https://help.mediavine.com/programs-and-the-publisher-path-to-growth",
        checkedAt: "2026-10-22",
      },
      {
        label: "Mediavine: Official criteria",
        url: "https://help.mediavine.com/mediavine-official",
        checkedAt: "2026-10-22",
      },
      {
        label: "Mediavine: Revenue share",
        url: "https://help.mediavine.com/revenue-share",
        checkedAt: "2026-10-22",
      },
      {
        label: "Mediavine: Payment timing",
        url: "https://help.mediavine.com/when-am-i-getting-paid-0",
        checkedAt: "2026-10-22",
      },
      {
        label: "Mediavine: Official application routing discussion",
        url: "https://www.reddit.com/r/adops/comments/1wz7cw6",
        checkedAt: "2026-10-22",
      },
      {
        label: "Mediavine: New Mediavine-branded account start",
        url: "https://www.reddit.com/r/Blogging/comments/1s7kf5e",
        checkedAt: "2026-10-22",
      },
      {
        label: "Mediavine: Publisher reapplication complaint",
        url: "https://www.reddit.com/r/adops/comments/1xb1r9c",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://help.mediavine.com/programs-and-the-publisher-path-to-growth",
      "https://help.mediavine.com/mediavine-official",
    ],
  },
  mgid: {
    applyUrl: "https://www.mgid.com/publishers",
    bars: [
      {
        metric: "visitors",
        comparator: "at_least",
        amount: 3000,
        currency: null,
        period: "day",
        scope: "site",
        program: null,
        kind: "requirement",
        sourceUrl: "https://help.mgid.com/publishers-general-information",
        checkedAt: "2026-10-22",
      },
      {
        metric: "visitors",
        comparator: "at_least",
        amount: 90000,
        currency: null,
        period: "month",
        scope: "site",
        program: null,
        kind: "requirement",
        sourceUrl: "https://help.mgid.com/publishers-general-information",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies", "ten_current_articles"],
    sources: [
      {
        label: "MGID: Publisher information",
        url: "https://help.mgid.com/publishers-general-information",
        checkedAt: "2026-10-22",
      },
      {
        label: "MGID: Publisher terms updated July 2026",
        url: "https://www.mgid.com/services/publishers-tos",
        checkedAt: "2026-10-22",
      },
      {
        label: "MGID: Brazil publisher offer",
        url: "https://pr.mgid.com/monetize",
        checkedAt: "2026-10-22",
      },
      {
        label: "MGID: Publisher revenue question",
        url: "https://www.reddit.com/r/adops/comments/1bt3vnt",
        checkedAt: "2026-10-22",
      },
      {
        label: "MGID: Web app inquiry",
        url: "https://www.reddit.com/r/adops/comments/1vkueiv",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://help.mgid.com/publishers-general-information",
      "https://www.mgid.com/services/publishers-tos",
    ],
  },
  "monetizemore-pubguru": {
    applyUrl: "https://www.monetizemore.com/solutions/pubguru-premium/",
    bars: [
      {
        metric: "ad_revenue_month",
        comparator: "at_least",
        amount: 5000,
        currency: "USD",
        period: "month",
        scope: "publisher",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.monetizemore.com/solutions/pubguru-premium/",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 2000000,
        currency: null,
        period: "month",
        scope: "publisher",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.monetizemore.com/solutions/pubguru-premium/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "PubGuru: Premium requirements",
        url: "https://www.monetizemore.com/solutions/pubguru-premium/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubGuru: MonetizeMore FAQ",
        url: "https://www.monetizemore.com/frequently-asked-questions/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubGuru: Publisher case",
        url: "https://www.monetizemore.com/case-study/if-publab-can-5x-their-ad-revenue-using-pubguru-so-can-you/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubGuru: Panlasang Pinoy case",
        url: "https://www.monetizemore.com/case-study/200-increase-from-adsense-only-setups-with-panlasangpinoy/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.monetizemore.com/solutions/pubguru-premium/",
      "https://www.monetizemore.com/frequently-asked-questions/",
    ],
  },
  monumetric: {
    applyUrl: "https://www.monumetric.com/get-started/",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 10000,
        currency: null,
        period: "month",
        scope: "Propel",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.monumetric.com/monumetric-program-overview/",
        checkedAt: "2026-10-22",
      },
      {
        metric: "tier1_share",
        comparator: "at_least",
        amount: 50,
        currency: null,
        period: null,
        scope: "US/UK/Australia/Canada",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.monumetric.com/what-are-the-requirements-to-work-with-monumetric/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [
      "english",
      "propel_setup_fee_99_usd",
      "propel_six_ad_slots",
      "three_month_history",
      "propel_wordpress_or_blogger",
    ],
    sources: [
      {
        label: "Monumetric: Program overview",
        url: "https://www.monumetric.com/monumetric-program-overview/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Monumetric: Eligibility",
        url: "https://www.monumetric.com/what-are-the-requirements-to-work-with-monumetric/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Monumetric: Propel requirements",
        url: "https://www.monumetric.com/requirements-for-the-propel-program/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Monumetric: Payment terms",
        url: "https://www.monumetric.com/payment-terms-and-how-you-are-paid/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Monumetric: Publisher's personal-finance monetization history",
        url: "https://perfectionhangover.com/5-financial-adjustments-to-make-if-youve-been-laid-off-from-work/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Monumetric: Frequently asked questions",
        url: "https://www.monumetric.com/frequently-asked-questions/",
        checkedAt: "2026-10-23",
      },
    ],
    joiningSourceUrls: [
      "https://www.monumetric.com/monumetric-program-overview/",
      "https://www.monumetric.com/what-are-the-requirements-to-work-with-monumetric/",
      "https://www.monumetric.com/requirements-for-the-propel-program/",
      "https://www.monumetric.com/frequently-asked-questions/",
    ],
  },
  "newor-media": {
    applyUrl: "https://newormedia.com/programs",
    bars: [
      {
        metric: "us_pageviews",
        comparator: "at_least",
        amount: 60000,
        currency: null,
        period: "month",
        scope: "US",
        program: "Catapult",
        kind: "requirement",
        sourceUrl: "https://newormedia.com/programs",
        checkedAt: "2026-10-22",
      },
      {
        metric: "us_pageviews",
        comparator: "at_least",
        amount: 420000,
        currency: null,
        period: "month",
        scope: "US",
        program: "Premier",
        kind: "requirement",
        sourceUrl: "https://newormedia.com/programs",
        checkedAt: "2026-10-22",
      },
      {
        metric: "none",
        comparator: "none",
        amount: null,
        currency: null,
        period: null,
        scope: "Elevate",
        program: "Elevate",
        kind: "requirement",
        sourceUrl: "https://newormedia.com/elevatefaqs",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["exclusive", "own_gam"],
    sources: [
      {
        label: "Newor Media: Programs",
        url: "https://newormedia.com/programs",
        checkedAt: "2026-10-22",
      },
      {
        label: "Newor Media: Elevate FAQ",
        url: "https://newormedia.com/elevatefaqs",
        checkedAt: "2026-10-23",
      },
      {
        label: "Newor Media: 2025 onboarding blog",
        url: "https://newormedia.com/blog/ad-monetization-onboarding-with-newor-media/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Newor Media: Platform agreement",
        url: "https://newormedia.com/node/296",
        checkedAt: "2026-10-22",
      },
      {
        label: "Newor Media: Payment terms FAQ",
        url: "https://newormedia.com/faqs/what-are-your-payment-terms",
        checkedAt: "2026-10-22",
      },
      {
        label: "Newor Media: Newor rejections",
        url: "https://www.reddit.com/r/adops/comments/1vkm7no/skip_newor_media_by_any_means_possible/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Newor Media: Newor finance publisher report",
        url: "https://www.reddit.com/r/adops/comments/t8wisu",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://newormedia.com/programs",
      "https://newormedia.com/elevatefaqs",
      "https://newormedia.com/node/296",
    ],
  },
  nitropay: {
    applyUrl: "https://nitropay.com/publishers/",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "NitroPay: Approval and onboarding",
        url: "https://nitropay.com/docs/",
        checkedAt: "2026-10-22",
      },
      {
        label: "NitroPay: Publisher Guidelines",
        url: "https://blog.nitropay.com/guidelines/",
        checkedAt: "2026-10-22",
      },
      {
        label: "NitroPay: Gaming site reports 600k views and $133",
        url: "https://www.reddit.com/r/adops/comments/1vep1yo/gaming-site-getting-133-ad-revenue-despite-600k/",
        checkedAt: "2026-10-22",
      },
      {
        label: "NitroPay: Publisher application form",
        url: "https://nitropay.com/publishers/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://nitropay.com/docs/",
      "https://blog.nitropay.com/guidelines/",
      "https://nitropay.com/publishers/",
    ],
  },
  "opti-digital": {
    applyUrl: "https://optidigital.com/request-demo/",
    bars: [],
    alsoNeeds: ["own_gam"],
    sources: [
      {
        label: "Opti Digital: Publisher monetization review",
        url: "https://optidigital.com/request-demo/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Opti Digital: Payment terms by setup",
        url: "https://knowledge-base.optidigital.com/knowledge/understanding-your-payment-terms",
        checkedAt: "2026-10-22",
      },
      {
        label: "Opti Digital: publisher referral page",
        url: "https://optidigital.com/refer-a-publisher/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Opti Digital: 1XL case study",
        url: "https://optidigital.com/resources/case-studies/how-1xl-unlocked-incremental-premium-demand-with-opti-digital/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: ["https://optidigital.com/request-demo/"],
  },
  playwire: {
    applyUrl: "https://www.playwire.com/apply",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 500000,
        currency: null,
        period: "month",
        scope: "website",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.playwire.com/faq",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 100000,
        currency: null,
        period: "month",
        scope: "website",
        program: null,
        kind: "guidance",
        sourceUrl: "https://www.playwire.com/qualification-criteria",
        checkedAt: "2026-10-22",
      },
      {
        metric: "us_share",
        comparator: "at_least",
        amount: 20,
        currency: null,
        period: null,
        scope: "publisher audience",
        program: null,
        kind: "guidance",
        sourceUrl: "https://www.playwire.com/qualification-criteria",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["google_analytics", "https", "privacy_policy", "replace_adsense_adexchange"],
    sources: [
      {
        label: "Playwire: Publisher FAQ",
        url: "https://www.playwire.com/faq",
        checkedAt: "2026-10-22",
      },
      {
        label: "Playwire: Qualification criteria",
        url: "https://www.playwire.com/qualification-criteria",
        checkedAt: "2026-10-22",
      },
      {
        label: "Playwire: Publisher terms of service",
        url: "https://www.playwire.com/terms-of-service",
        checkedAt: "2026-10-22",
      },
      {
        label: "Playwire: Gaming publisher approaches and mixed results",
        url: "https://www.reddit.com/r/adops/comments/1wp5uz8/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Playwire: Apply Now page",
        url: "https://www.playwire.com/apply",
        checkedAt: "2026-10-22",
      },
      {
        label: "Playwire: publisher considering other gaming networks",
        url: "https://www.reddit.com/r/adops/comments/1sza527/venatus_vs_publisher_collective/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.playwire.com/faq",
      "https://www.playwire.com/qualification-criteria",
      "https://www.playwire.com/apply",
    ],
  },
  pubfuture: {
    applyUrl: "https://ssp.pubfuture.com/auth/signup",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 100000,
        currency: null,
        period: "month",
        scope: "website",
        program: null,
        kind: "requirement",
        sourceUrl: "https://pubfuture.com/home",
        checkedAt: "2026-10-23",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "PubFuture: Publisher FAQ",
        url: "https://pubfuture.com/home",
        checkedAt: "2026-10-23",
      },
      {
        label: "PubFuture: H5 game vendor case study",
        url: "https://blog.pubfuture.com/the-secret-to-400-more-revenue-for-h5-game-sites-pubfutures-winning-formula/1007/",
        checkedAt: "2026-10-16",
      },
      {
        label: "PubFuture: Publisher contact form",
        url: "https://pubfuture.com/contact",
        checkedAt: "2026-10-16",
      },
      {
        label: "PubFuture: Publisher sign-up form",
        url: "https://ssp.pubfuture.com/auth/signup",
        checkedAt: "2026-10-23",
      },
    ],
    joiningSourceUrls: ["https://pubfuture.com/home", "https://ssp.pubfuture.com/auth/signup"],
  },
  pubgalaxy: {
    applyUrl: "",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "PubGalaxy: Azerion announcement unifying publisher supply under Improve",
        url: "https://www.azerion.com/azerion-unifies-its-publisher-supply-business-under-improve-digital-launching-a-full-circle-solution-for-publishers/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubGalaxy: Current Improve Digital publisher offering",
        url: "https://improvedigital.com/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubGalaxy: Legacy publisher URL",
        url: "https://www.pubgalaxy.com/publishers/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.azerion.com/azerion-unifies-its-publisher-supply-business-under-improve-digital-launching-a-full-circle-solution-for-publishers/",
      "https://improvedigital.com/",
      "https://www.pubgalaxy.com/publishers/",
    ],
  },
  publift: {
    applyUrl: "https://www.publift.com/lets-talk",
    bars: [
      {
        metric: "ad_revenue_month",
        comparator: "more_than",
        amount: 2000,
        currency: "USD",
        period: "month",
        scope: "publisher site",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.publift.com/blog/publift-requirements",
        checkedAt: "2026-10-22",
      },
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 500000,
        currency: null,
        period: "month",
        scope: "publisher site",
        program: null,
        kind: "guidance",
        sourceUrl: "https://www.publift.com/blog/publift-requirements",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "Publift: requirements",
        url: "https://www.publift.com/blog/publift-requirements",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publift: How it works and publisher fit",
        url: "https://www.publift.com/how-it-works",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publift: Publisher inquiry and forecast",
        url: "https://www.reddit.com/r/adops/comments/1wp5uz8/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publift: Publisher reviews",
        url: "https://www.reddit.com/r/adops/comments/1w7fix0/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publift: Publisher enquiry form",
        url: "https://www.publift.com/lets-talk",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.publift.com/blog/publift-requirements",
      "https://www.publift.com/how-it-works",
    ],
  },
  publir: {
    applyUrl: "https://publir.com/app/pricing",
    bars: [],
    alsoNeeds: [],
    sources: [
      { label: "Publir: Pricing", url: "https://publir.com/app/pricing", checkedAt: "2026-10-22" },
      {
        label: "Publir: Service agreement",
        url: "https://publir.com/service_agreement",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: ["https://publir.com/app/pricing", "https://publir.com/service_agreement"],
  },
  "publisher-collective": {
    applyUrl: "https://www.publisher-collective.com/publisher-contact",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 3000000,
        currency: null,
        period: "month",
        scope: "outside core genres",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.publisher-collective.com/faq",
        checkedAt: "2026-10-22",
      },
      {
        metric: "ad_revenue_month",
        comparator: "at_least",
        amount: 300,
        currency: "EUR",
        period: "day",
        scope: "publisher site",
        program: null,
        kind: "guidance",
        sourceUrl: "https://www.publisher-collective.com/faq",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "Publisher Collective: Publisher FAQ and current eligibility",
        url: "https://www.publisher-collective.com/faq",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publisher Collective: Partner terms",
        url: "https://www.publisher-collective.com/partners-terms-conditions",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publisher Collective: Gaming publisher discussion",
        url: "https://www.reddit.com/r/adops/comments/1mpgmnn/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publisher Collective: Customer reviews",
        url: "https://www.trustpilot.com/review/www.publisher-collective.com",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publisher Collective: Publisher contact form",
        url: "https://www.publisher-collective.com/publisher-contact",
        checkedAt: "2026-10-22",
      },
      {
        label: "Publisher Collective: Gaming publisher comparing Publisher Collective and Venatus",
        url: "https://www.reddit.com/r/adops/comments/1sza527/venatus_vs_publisher_collective/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.publisher-collective.com/faq",
      "https://www.publisher-collective.com/partners-terms-conditions",
    ],
  },
  pubnation: {
    applyUrl: "",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "PubNation: Mediavine migration status",
        url: "https://help.mediavine.com/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubNation: Official publisher homepage",
        url: "https://www.pubnation.com/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubNation: historical acceptance report",
        url: "https://www.reddit.com/r/Blogging/comments/1s0ly5b/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: ["https://help.mediavine.com/", "https://www.pubnation.com/"],
  },
  pubpower: {
    applyUrl: "https://apps.pubpower.io/register",
    bars: [
      {
        metric: "visitors",
        comparator: "at_least",
        amount: 100000,
        currency: null,
        period: "month",
        scope: "publisher site",
        program: null,
        kind: "guidance",
        sourceUrl: "https://help.pubpower.io/article/website-requirements",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "PubPower: Website requirements",
        url: "https://help.pubpower.io/article/website-requirements",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubPower: Payment methods and terms",
        url: "https://help.pubpower.io/article/payment-methods-terms",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubPower: Quick-start and domain review",
        url: "https://help.pubpower.io/article/quick-start-to-your-monetization",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubPower: Anime publisher question",
        url: "https://www.reddit.com/r/adops/comments/1dpv6e3/",
        checkedAt: "2026-10-22",
      },
      {
        label: "PubPower: Publisher account registration",
        url: "https://apps.pubpower.io/register",
        checkedAt: "2026-10-23",
      },
      {
        label: "PubPower: publisher packages and revenue-sharing model",
        url: "https://pubpower.io/",
        checkedAt: "2026-10-23",
      },
    ],
    joiningSourceUrls: [
      "https://help.pubpower.io/article/website-requirements",
      "https://help.pubpower.io/article/quick-start-to-your-monetization",
      "https://apps.pubpower.io/register",
    ],
  },
  raptive: {
    applyUrl: "https://dashboard.raptive.com/",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 25000,
        currency: null,
        period: "month",
        scope: "publisher site",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
        checkedAt: "2026-10-22",
      },
      {
        metric: "tier1_share",
        comparator: "at_least",
        amount: 50,
        currency: null,
        period: null,
        scope: "under 100,000 pageviews a month",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
        checkedAt: "2026-10-22",
      },
      {
        metric: "tier1_share",
        comparator: "at_least",
        amount: 40,
        currency: null,
        period: null,
        scope: "from 100,000 pageviews a month",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["domain_age_6_months"],
    sources: [
      {
        label: "Raptive: Who is eligible",
        url: "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
        checkedAt: "2026-10-22",
      },
      {
        label: "Raptive: Payment timing",
        url: "https://help.raptive.com/hc/en-us/articles/202052255-When-do-I-get-paid",
        checkedAt: "2026-10-22",
      },
      {
        label: "Raptive: acceptance anecdote",
        url: "https://www.reddit.com/r/Blogging/comments/1x8brun/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Raptive: Getting started and share",
        url: "https://help.raptive.com/hc/en-us/articles/360035078152-Getting-Started-with-Raptive",
        checkedAt: "2026-10-23",
      },
      {
        label: "Raptive: Publisher application",
        url: "https://dashboard.raptive.com/",
        checkedAt: "2026-10-23",
      },
    ],
    joiningSourceUrls: [
      "https://help.raptive.com/hc/en-us/articles/360032840891-Who-is-eligible-for-Raptive",
    ],
  },
  refinery89: {
    applyUrl: "https://refinery89.com/get-started/",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "Refinery89: Eligibility",
        url: "https://refinery89.com/docs/faqs/requirements/am-i-eligible/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Refinery89: Publisher service locations",
        url: "https://refinery89.com/docs/faqs/about-refinery89/where-does-refinery89-operate-and-offer-its-services/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Refinery89: Payment threshold",
        url: "https://refinery89.com/docs/faqs/finance/is-there-a-minimum-threshold-for-getting-paid/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Refinery89: Publisher reviews",
        url: "https://www.trustpilot.com/review/refinery89.com",
        checkedAt: "2026-10-22",
      },
      {
        label: "Refinery89: Publisher and app Get Started form",
        url: "https://refinery89.com/get-started/",
        checkedAt: "2026-10-23",
      },
    ],
    joiningSourceUrls: [
      "https://refinery89.com/docs/faqs/requirements/am-i-eligible/",
      "https://refinery89.com/docs/faqs/about-refinery89/where-does-refinery89-operate-and-offer-its-services/",
      "https://refinery89.com/get-started/",
    ],
  },
  revcontent: {
    applyUrl: "https://www.revcontent.com/resources/revcontent-publisher-application",
    bars: [
      {
        metric: "none",
        comparator: "none",
        amount: null,
        currency: null,
        period: null,
        scope: "publisher account and every domain",
        program: null,
        kind: "requirement",
        sourceUrl: "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "Revcontent: Publisher account creation and approval",
        url: "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
        checkedAt: "2026-10-22",
      },
      {
        label: "Revcontent: Publisher application",
        url: "https://www.revcontent.com/resources/revcontent-publisher-application",
        checkedAt: "2026-10-22",
      },
      {
        label: "Revcontent: Publisher payment requirements and methods",
        url: "https://help.revcontent.com/knowledge/publisher-payment-requirements-methods",
        checkedAt: "2026-10-22",
      },
      {
        label: "Revcontent: Publisher payment dispute",
        url: "https://www.reddit.com/r/adops/comments/bx97d2/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://help.revcontent.com/knowledge/creating-a-revcontent-publisher-account",
      "https://www.revcontent.com/resources/revcontent-publisher-application",
    ],
  },
  setupad: {
    applyUrl: "https://signup.setupad.com/?lang=en&type=7",
    bars: [
      {
        metric: "visits",
        comparator: "at_least",
        amount: 10000000,
        currency: null,
        period: "month",
        scope: "Self-Serve Free plan entry",
        program: "Self-Serve",
        kind: "requirement",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
        checkedAt: "2026-10-22",
      },
      {
        metric: "visits",
        comparator: "at_least",
        amount: 50000000,
        currency: null,
        period: "month",
        scope: "Self-Serve Enterprise plan level",
        program: "Self-Serve",
        kind: "guidance",
        sourceUrl: "https://setupad.com/setupad-self-serve/",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: [],
    sources: [
      {
        label: "Setupad: Self-Serve plans",
        url: "https://setupad.com/setupad-self-serve/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Setupad: Self-Serve application",
        url: "https://signup.setupad.com/?lang=en&type=7",
        checkedAt: "2026-10-22",
      },
      {
        label: "Setupad: publisher requirements and payment guidance",
        url: "https://setupad.com/blog/best-ad-networks-for-publishers/",
        checkedAt: "2026-10-16",
      },
      {
        label: "Setupad: One-year publisher review",
        url: "https://medium.com/@vibrant_mango_impala_136/setupad-review-my-1-year-with-setupad-and-why-i-ultimately-switched-back-to-google-adsense-150fd77506d5",
        checkedAt: "2026-10-22",
      },
      {
        label: "Setupad: Self-Serve application",
        url: "https://signup.setupad.com/?lang=en&type=7",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://setupad.com/setupad-self-serve/",
      "https://signup.setupad.com/?lang=en&type=7",
      "https://setupad.com/blog/best-ad-networks-for-publishers/",
    ],
  },
  "she-media": {
    applyUrl: "https://apply.shemedia.com/",
    bars: [
      {
        metric: "pageviews",
        comparator: "at_least",
        amount: 50000,
        currency: null,
        period: "month",
        scope: "publisher website",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
        checkedAt: "2026-10-22",
      },
      {
        metric: "us_share",
        comparator: "at_least",
        amount: 30,
        currency: null,
        period: null,
        scope: "publisher audience",
        program: null,
        kind: "requirement",
        sourceUrl: "https://www.shemedia.com/partner-network/faqs",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["ga_access", "not_wix", "site_live_90_days"],
    sources: [
      {
        label: "SHE Media: Partner FAQ",
        url: "https://www.shemedia.com/partner-network/faqs",
        checkedAt: "2026-10-22",
      },
      {
        label: "SHE Media: Member Guide, updated March 2023",
        url: "https://www.shemedia.com/member-spotlight/member-guide-for-partners",
        checkedAt: "2026-10-22",
      },
      {
        label: "SHE Media: International payment options, updated April 2025",
        url: "https://support.shemedia.com/hc/en-us/articles/35987097977627-Payment-Options-for-Publishers-Outside-the-US",
        checkedAt: "2026-10-22",
      },
      {
        label: "SHE Media: publisher review",
        url: "https://imperfectidealist.com/she-media-review/",
        checkedAt: "2026-10-22",
      },
      {
        label: "SHE Media: Publisher application",
        url: "https://apply.shemedia.com/",
        checkedAt: "2026-10-23",
      },
    ],
    joiningSourceUrls: [
      "https://www.shemedia.com/partner-network/faqs",
      "https://apply.shemedia.com/",
    ],
  },
  "snack-media": {
    applyUrl: "https://www.snack-media.com/publishers/",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "Snack Media: Snack publisher services",
        url: "https://www.snack-media.com/publishers/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Snack Media: 2025 publisher agreement terms",
        url: "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
        checkedAt: "2026-10-22",
      },
      {
        label: "Snack Media: Publisher referral eligibility",
        url: "https://www.snack-media.com/referral/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.snack-media.com/publishers/",
      "https://cdn.snack-media.com/wp-content/uploads/2025/08/Snack-Ad-Network-Agreement-TCs.pdf",
    ],
  },
  sovrn: {
    applyUrl: "https://platform.sovrn.com/account/signup",
    bars: [
      {
        metric: "visits",
        comparator: "more_than",
        amount: 100000,
        currency: null,
        period: "month",
        scope: "publisher property",
        program: null,
        kind: "requirement",
        sourceUrl:
          "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["audience_age", "content_policies", "exclusive", "recent_content"],
    sources: [
      {
        label: "Sovrn: Property approval requirements",
        url: "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
        checkedAt: "2026-10-22",
      },
      {
        label: "Sovrn: Approval process and timing",
        url: "https://knowledge.sovrn.com/kb/what-is-sovrn-s-approval-process-for-the-ad-exchange",
        checkedAt: "2026-10-16",
      },
      {
        label: "Sovrn: Current payment methods",
        url: "https://knowledge.sovrn.com/kb/how-do-i-get-paid-for-the-ad-exchange",
        checkedAt: "2026-10-16",
      },
      {
        label: "Sovrn: Ad Exchange account sign-up",
        url: "https://platform.sovrn.com/account/signup",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://knowledge.sovrn.com/kb/what-is-required-for-sovrn-to-approve-my-property",
      "https://knowledge.sovrn.com/kb/what-is-sovrn-s-approval-process-for-the-ad-exchange",
      "https://platform.sovrn.com/account/signup",
    ],
  },
  sparteo: {
    applyUrl: "https://corporate.sparteo.com/contact",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "Sparteo: Company and publisher services",
        url: "https://corporate.sparteo.com/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Sparteo: Publisher platform case study",
        url: "https://corporate.sparteo.com/post/w3schools-rpm-uplift-unified-monetisation-stack",
        checkedAt: "2026-10-22",
      },
      {
        label: "Sparteo: Gaming partner report",
        url: "https://www.reddit.com/r/adops/comments/1sjz5b7/3_million_monthly_page_views_and_23k_monthly_ad/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Sparteo: Publisher contact form",
        url: "https://corporate.sparteo.com/contact",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: ["https://corporate.sparteo.com/", "https://corporate.sparteo.com/contact"],
  },
  taboola: {
    applyUrl: "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
    bars: [
      {
        metric: "none",
        comparator: "none",
        amount: null,
        currency: null,
        period: null,
        scope: "publisher website",
        program: null,
        kind: "guidance",
        sourceUrl:
          "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["exclusive", "exclusive_native_widget"],
    sources: [
      {
        label: "Taboola: New publisher account guide",
        url: "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
        checkedAt: "2026-10-22",
      },
      {
        label: "Taboola: Publisher policy",
        url: "https://pubhelp.taboola.com/hc/en-us/articles/360033751274-Taboola-Publisher-Policy",
        checkedAt: "2026-10-22",
      },
      {
        label: "Taboola: The Independent case",
        url: "https://www.taboola.com/resources/case-studies/the-independent-uk",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://pubhelp.taboola.com/hc/en-us/articles/39280014062487-How-To-Get-New-Account",
      "https://pubhelp.taboola.com/hc/en-us/articles/360033751274-Taboola-Publisher-Policy",
    ],
  },
  teads: {
    applyUrl: "https://www.teads.com/teads-contact/",
    bars: [],
    alsoNeeds: [],
    sources: [
      {
        label: "Teads: Media owner partnership",
        url: "https://www.teads.com/media-owners",
        checkedAt: "2026-10-22",
      },
      {
        label: "Teads: Contact",
        url: "https://www.teads.com/teads-contact/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Teads: Publisher agreement filing",
        url: "https://investors.teads.com/static-files/4f470000-7ee3-4919-9e4d-506e65a44af4",
        checkedAt: "2026-10-16",
      },
      {
        label: "Teads: Italian publisher discussion",
        url: "https://www.reddit.com/r/adops/comments/1rr1frr/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.teads.com/media-owners",
      "https://www.teads.com/teads-contact/",
    ],
  },
  "the-moneytizer": {
    applyUrl: "https://us.themoneytizer.com/",
    bars: [
      {
        metric: "organic_unique_visitors_30d",
        comparator: "at_least",
        amount: 300000,
        currency: null,
        period: "30_days",
        scope: "traffic from US/UK/CA",
        program: null,
        kind: "requirement",
        sourceUrl: "https://us.themoneytizer.com/faq/validation-criteria",
        checkedAt: "2026-10-22",
      },
    ],
    alsoNeeds: ["content_policies", "not_jimdo", "not_wix", "own_domain", "server_access"],
    sources: [
      {
        label: "The Moneytizer: US validation criteria",
        url: "https://us.themoneytizer.com/faq/validation-criteria",
        checkedAt: "2026-10-22",
      },
      {
        label: "The Moneytizer: Publisher guide",
        url: "https://us.themoneytizer.com/publisherguide",
        checkedAt: "2026-10-22",
      },
      {
        label: "The Moneytizer: Publisher terms and conditions",
        url: "https://www.themoneytizer.com/cgu",
        checkedAt: "2026-10-22",
      },
      {
        label: "The Moneytizer: US payments FAQ",
        url: "https://us.themoneytizer.com/category/payments-invoices",
        checkedAt: "2026-10-22",
      },
      {
        label: "The Moneytizer: US publisher sign-up page",
        url: "https://us.themoneytizer.com/",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://us.themoneytizer.com/faq/validation-criteria",
      "https://us.themoneytizer.com/publisherguide",
      "https://www.themoneytizer.com/cgu",
    ],
  },
  venatus: {
    applyUrl: "https://www.venatus.com/contact/for-publishers",
    bars: [],
    alsoNeeds: ["content_policies"],
    sources: [
      {
        label: "Venatus: Publisher contact page",
        url: "https://www.venatus.com/contact/for-publishers",
        checkedAt: "2026-10-22",
      },
      {
        label: "Venatus: Publisher brand-safety standards",
        url: "https://www.venatus.com/brand-safety",
        checkedAt: "2026-10-22",
      },
      {
        label: "Venatus: Publisher comparison",
        url: "https://www.reddit.com/r/adops/comments/1sza527/venatus_vs_publisher_collective/",
        checkedAt: "2026-10-22",
      },
      {
        label: "Venatus: Publisher review",
        url: "https://www.trustpilot.com/review/www.venatus.com",
        checkedAt: "2026-10-22",
      },
    ],
    joiningSourceUrls: [
      "https://www.venatus.com/contact/for-publishers",
      "https://www.venatus.com/brand-safety",
    ],
  },
};
