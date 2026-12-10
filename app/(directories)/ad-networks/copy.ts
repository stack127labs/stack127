// Each ad network page's words for search and its header, in code. Counts are live and rounded
// down with countLabel, so "8,400+" moves with the data. Ported from stack127's registry text;
// rewrite them here (stack127_docs/page-guide.md).
import { countLabel, type PageCopy } from "@/lib/pages/copy";

const year = () => new Date().getUTCFullYear();

/** The section's breadcrumb root. */
export const adNetworksCrumb = { label: "Ad networks", href: "/ad-networks" };

export function directoryCopy(networks: number): PageCopy {
  const count = countLabel(networks);
  return {
    title: `${count} Top Ad Networks for Websites in ${year()}`,
    h1: `${count} Top <mark>Ad Networks</mark> for Websites in ${year()}`,
    description: `Ad networks for websites, ranked by how many real sites use them. See ${count} networks, their join rules, how each one pays, and find one that fits your site.`,
    type: "CollectionPage",
  };
}

export function nichesCopy(sites: number, niches: number): PageCopy {
  const count = countLabel(sites);
  return {
    title: `Ad networks by niche: what ${count} sites in ${niches} niches run`,
    h1: `The <mark>ad networks</mark> ${count} sites run, sorted into ${niches} niches`,
    description:
      "Pick your niche and see which ad networks sites like yours run, how those networks compare, and what it takes to join each one, from food to gaming.",
    type: "CollectionPage",
  };
}

export function statsCopy(sites: number): PageCopy {
  const count = countLabel(sites);
  return {
    title: `Ad network market share (${year()}): ${count} sites checked`,
    h1: `Which <mark>ad networks</mark> do ${count} sites actually run?`,
    description:
      "See which ad networks sites run most, which are growing or losing sites, and how their sites split by traffic, niche, and platform, from our own checks.",
    type: "WebPage",
  };
}

/** How each niche's sites are named in titles: "food blogs", "car sites". */
const nicheNouns: Record<string, string> = {
  automotive: "car sites",
  "beauty-fashion": "beauty and fashion blogs",
  business: "business sites",
  crafts: "craft blogs",
  education: "education sites",
  entertainment: "entertainment sites",
  food: "food blogs",
  gaming: "gaming sites",
  gardening: "gardening blogs",
  "health-fitness": "health and fitness sites",
  "home-diy": "home and DIY blogs",
  lifestyle: "lifestyle blogs",
  news: "news sites",
  outdoors: "outdoor blogs",
  parenting: "parenting blogs",
  "personal-finance": "personal finance sites",
  pets: "pet blogs",
  sports: "sports sites",
  tech: "tech sites",
  travel: "travel blogs",
};

export function nicheCopy(slug: string, name: string, sites: number): PageCopy {
  const noun = nicheNouns[slug] ?? `${name.toLowerCase()} sites`;
  const count = countLabel(sites);
  // Long nouns drop "real sites" so the title stays short.
  const what = noun.length > 15 ? count : `${count} real sites`;
  return {
    title: `Ad networks for ${noun}: what ${what} use`,
    h1: `The <mark>ad networks</mark> ${count} ${noun} run, and how to join them`,
    description: `See which ad networks ${noun} run, how those networks compare, and what it takes to join each one, with the sites and traffic behind each.`,
    type: "CollectionPage",
  };
}

type NetworkWords = {
  description: string;
  /** For networks whose page isn't the usual "sites running X" page. */
  title?: (name: string, count: string) => string;
  h1?: (name: string, count: string) => string;
};

/** Each network's search description, and its own title where the usual one doesn't fit. */
const networkWords: Record<string, NetworkWords> = {
  adapex: {
    description:
      "See the sites we found running Adapex, with their traffic, niches, and platforms, plus how you connect to it and how it pays. Its traffic rules are not public.",
  },
  aditude: {
    description:
      "See the sites we found running Aditude, with their traffic, niches, and platforms. Its joining rules and pay terms aren't public, so we show what it does say.",
  },
  adnimation: {
    description:
      "See the sites we found running Adnimation, with their traffic, niches, and platforms, plus what it asks of publishers and how it pays, with sources.",
  },
  adpushup: {
    description:
      "See the sites we found running AdPushup, with their traffic, niches, and platforms, plus the ad revenue it looks for and how it pays, with sources.",
  },
  "amazon-publisher-services": {
    description:
      "See the sites we found running Amazon Publisher Services, with their traffic, niches, and platforms, plus its fees, setup, and pay terms, with sources.",
    title: (name, count) => `${name}: ${count} sites, fees, and pay terms`,
    h1: (name, count) =>
      `${count} sites running <mark>${name}</mark>, plus its fees, pay terms, and traffic stats`,
  },
  "anymind-anymanager": {
    description:
      "See the sites we found running AnyMind, with their traffic and platforms. It agrees a share with each publisher, but the rate and joining rules aren't public.",
  },
  "buysellads-carbon-ads": {
    description:
      "See the sites we found running Carbon Ads, with their traffic, niches, and platforms, plus how BuySellAds reviews sites and pays, with sources.",
  },
  clickio: {
    description:
      "See the sites we found running Clickio, with their traffic, niches, and platforms, plus its traffic rules by region and how it pays, with sources.",
  },
  concert: {
    description:
      "Concert is Vox Media's ad marketplace. See what it shares publicly about joining and pay for publishers, what it doesn't, and the sources we checked.",
    title: (name) => `${name} by Vox Media: what is public on joining and pay`,
    h1: (name) =>
      `<mark>${name}</mark>: what Vox Media's ad marketplace shares about joining and pay`,
  },
  dokira: {
    description:
      "See what Dokira asks of publishers, its 80% default share, and its Net 60 pay terms, with a source for each, plus the sites we found running it.",
    title: (name) => `${name} requirements and pay (${year()}), plus sites using it`,
    h1: (name) => `<mark>${name}</mark>: what it takes to join, what it pays, and who runs it`,
  },
  ethicalads: {
    description:
      "See what EthicalAds asks of developer sites, how it shares ad revenue, and when it pays, with a source for each, plus the sites we found running it.",
    title: (name) => `${name} requirements and pay (${year()}), plus sites using it`,
    h1: (name) => `<mark>${name}</mark>: what it takes to join, what it pays, and who runs it`,
  },
  ezoic: {
    description:
      "Explore sites using Ezoic and compare its 250,000 monthly active user standard, limited Incubator route, setup, payment terms, and rules for existing sites.",
  },
  freestar: {
    description:
      "See the sites we found running Freestar, with their traffic, niches, and platforms, plus the traffic and location it usually looks for, with sources.",
  },
  "geniee-ssp": {
    description:
      "See the sites we found running Geniee SSP, with their traffic, niches, and platforms, plus how to apply and how it pays. Its traffic rules are not public.",
  },
  "google-adsense": {
    description:
      "See the sites we found running Google AdSense, with their traffic, niches, and platforms, plus what AdSense asks to join and how it pays, with sources.",
  },
  infolinks: {
    description:
      "See the sites we found running Infolinks, with their traffic, niches, and platforms, plus what it asks to join and how its in-text ads pay, with sources.",
  },
  "journey-by-mediavine": {
    description:
      "Compare Journey by Mediavine sites and joining rules: 5,000 sessions in 30 days, a 4-month-old domain, GA4, review, revenue share, and pay terms.",
    title: (name, count) => `${name}: ${count} sites, requirements, and pay`,
    h1: (name, count) =>
      `${count} sites running <mark>${name}</mark>, plus its requirements, pay, and traffic stats`,
  },
  "media-net": {
    description:
      "See what Media.net asks of publishers, from organic traffic and content rules to ads.txt, and how it pays publishers, with a source for each rule.",
    title: (name) => `${name} publisher requirements and pay terms (${year()})`,
    h1: (name) => `What <mark>${name}</mark> asks of publishers, and how it pays`,
  },
  mediavine: {
    description:
      "Explore sites using Mediavine and its $5,000 previous-calendar-year ad revenue rule. Compare publisher tiers, revenue shares, payment terms, and sources.",
  },
  mgid: {
    description:
      "Compare sites using MGID and its two visitor rules: 3,000 daily unique visitors or 90,000 monthly visitors. Check content review, ad formats, and pay terms.",
  },
  "monetizemore-pubguru": {
    description:
      "See the sites we found running MonetizeMore and PubGuru, with their traffic, niches, and platforms, plus what PubGuru Premium asks to join, with sources.",
  },
  monumetric: {
    description:
      "Compare sites using Monumetric and its Propel rules: 10,000 monthly pageviews for three months, country share, setup fee, revenue terms, and application.",
  },
  "newor-media": {
    description:
      "Explore sites using Newor Media and compare Elevate, Catapult, and Premier. Elevate has no pageview minimum, with manual review and exclusive ad management.",
  },
  nitropay: {
    description:
      "See the sites we found running NitroPay, with their traffic, niches, and platforms, plus how it reviews sites and how fast it pays, with sources.",
  },
  "opti-digital": {
    description:
      "See the sites we found running Opti Digital, with their traffic, niches, and platforms, plus how each of its services pays. Its joining rules are not public.",
  },
  playwire: {
    description:
      "Compare sites using Playwire, its 500,000-pageview website rule, separate application guidance, app requirements, revenue shares, setup, and payment terms.",
  },
  pubfuture: {
    description:
      "Explore sites using PubFuture and its 100,000 monthly pageview minimum. Check the publisher FAQ, game-site case studies, ads.txt setup, and Net 30 payments.",
  },
  pubgalaxy: {
    description:
      "See the sites still running PubGalaxy, with their traffic and niches. It's now part of Improve Digital, so its old joining and pay terms may not apply.",
    title: (name, count) => `${count} sites using ${name}, now part of Improve Digital`,
    h1: (name, count) =>
      `${count} sites still running <mark>${name}</mark>, now part of Improve Digital`,
  },
  publift: {
    description:
      "Compare sites using Publift and its main qualifying measure: more than $2,000 monthly ad revenue. Check traffic guidance, publisher review, and pay terms.",
  },
  publir: {
    description:
      "See what Publir asks of publishers, what its services cost, and how it pays, with a source for each, plus the sites we found running it.",
    title: (name) => `${name} requirements and fees (${year()}), plus sites using it`,
    h1: (name) => `<mark>${name}</mark>: what it asks, what it costs, and the sites running it`,
  },
  "publisher-collective": {
    description:
      "Explore Publisher Collective sites and its core niches, individual review, three-million-pageview rule for other niches, revenue guidance, and payment terms.",
    title: (name, count) => `${count} ${name} sites: requirements, pay, stats`,
    h1: (name, count) =>
      `${count} sites running <mark>${name}</mark>, plus its requirements, pay, and traffic stats`,
  },
  pubnation: {
    description:
      "PubNation is no longer available separately after migration to Mediavine. See the official notice, legacy sites we track, and current publisher alternatives.",
    title: (name) => `${name} moved to Mediavine: legacy sites and next steps`,
    h1: (name) => `<mark>${name}</mark> moved to Mediavine: legacy sites and next steps`,
  },
  pubpower: {
    description:
      "See the sites we found running PubPower, with their traffic, niches, and platforms, plus the traffic it suggests and its pay schedules, with sources.",
  },
  raptive: {
    description:
      "See the sites we found running Raptive, with their traffic, niches, and platforms, plus its traffic, location, and site age rules and how it pays.",
  },
  refinery89: {
    description:
      "See the sites we found running Refinery89, with their traffic, niches, and platforms, plus what it publishes about joining and its payout minimum, with sources.",
  },
  revcontent: {
    description:
      "See the sites we found running Revcontent, with their traffic, niches, and platforms, plus how it reviews sites and its payout minimums, with sources.",
  },
  setupad: {
    description:
      "Compare Setupad's managed service and Self-Serve plans, with their different traffic measures, setup needs, payment terms, and sites we found using Setupad.",
  },
  "she-media": {
    description:
      "Compare SHE Media sites, its 50,000-pageview standard and smaller-site review, US traffic share, site age, exclusivity, revenue share, and payment terms.",
  },
  "snack-media": {
    description:
      "See the sites we found running Snack Media, with their traffic, niches, and platforms, plus what it asks to join and how it pays, with sources.",
  },
  snigel: {
    description:
      "See what Snigel takes to join and how it pays, and browse the sites that run it, confirmed from their ads.txt files.",
    title: (name) => `${name}: requirements and sites that use it | stack127`,
    h1: (name) => `<mark>${name}</mark> ad network`,
  },
  sovrn: {
    description:
      "See what Sovrn asks of publishers, from traffic and content rules to ads.txt, and how its ad exchange pays publishers, with a source for each rule.",
    title: (name) => `${name} publisher requirements and pay terms (${year()})`,
    h1: (name) => `What <mark>${name}</mark> asks of publishers, and how it pays`,
  },
  sparteo: {
    description:
      "See the sites we found running Sparteo, with their traffic, niches, and platforms. Its joining rules and pay terms aren't public, so we show what it does say.",
  },
  taboola: {
    description:
      "See the sites we found running Taboola, with their traffic, niches, and platforms, plus what it asks of publishers and how it pays, with sources.",
  },
  teads: {
    description:
      "See the sites we found running Teads, with their traffic, niches, and platforms. Its share and pay come from each contract, and its joining rules aren't public.",
  },
  "the-moneytizer": {
    description:
      "Check The Moneytizer's US validation rule: 300,000 unique organic visitors in 30 days from the US, UK, or Canada. Compare tracked sites, setup, and pay terms.",
    title: (name, count) => `${count} sites using ${name}: requirements, pay, stats`,
    h1: (name, count) =>
      `${count} sites running <mark>${name}</mark>, plus its requirements, pay, and traffic stats`,
  },
  venatus: {
    description:
      "See the sites we found running Venatus, with their traffic, niches, and platforms. Its traffic rules and pay terms aren't public; we show what it says.",
  },
};

export function networkCopy(slug: string, name: string, sites: number): PageCopy {
  const count = countLabel(sites);
  const words = networkWords[slug];
  return {
    title:
      words?.title?.(name, count) ?? `${count} sites using ${name}: requirements, pay, and stats`,
    h1:
      words?.h1?.(name, count) ??
      `${count} sites running <mark>${name}</mark>, plus its requirements, pay, and traffic stats`,
    description:
      words?.description ??
      `See the sites we found running ${name}, with their traffic, niches, and platforms, plus what it takes to join and how it pays.`,
    type: "CollectionPage",
  };
}
