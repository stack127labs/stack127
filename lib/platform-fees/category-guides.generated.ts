// Auto-generated human-first SEO metadata and concise narrative guides for all 49 platform fee categories.
export type PlatformFeeGuideSection = {
  heading: string;
  paragraphs: readonly string[];
};

export type PlatformFeeCategoryGuide = {
  title: string;
  h1: string;
  metaDescription: string;
  intro: string;
  sections: readonly PlatformFeeGuideSection[];
};

export const PLATFORM_CATEGORY_GUIDES: Readonly<Record<string, PlatformFeeCategoryGuide>> = {
  "mobile-app-stores": {
    title: "Mobile App Store Fees Compared: What You Actually Keep",
    h1: "Compare <mark>mobile app store fees</mark> before you ship",
    metaDescription:
      "Compare cuts across Apple, Google Play, Samsung, and alternative mobile stores. Check tier rules, developer costs, and what you keep per sale.",
    intro:
      "Compare what mobile stores keep from paid apps, in-app purchases, and subscriptions. Hover the tier buttons on each card to see small-business and regional rules before judging the headline cut.",
    sections: [
      {
        heading: "Why the headline store cut is rarely the full story",
        paragraphs: [
          "Most indie developers do not end up paying the standard top rate. Small-business programs, subscription renewals, and local rules in places like the EU, US, and Japan can drop what a store takes by a lot. Hover or tap the tier buttons on the cards above to see which rate fits your app, then test your real price in the sale box.",
          "Also check what is bundled into the commission. Some stores handle billing and local tax inside their cut, while others pull taxes, refunds, or payment costs out separately. Check the Start and Extra lines before comparing two cards side by side.",
        ],
      },
      {
        heading: "Default stores vs alternative and regional markets",
        paragraphs: [
          "Alternative stores and country-focused Android markets often advertise smaller cuts or let you run your own checkout. Keeping more per sale looks great on paper, but install friction is real.",
          "Default stores like the Apple App Store and Google Play bring buyers who already trust the checkout and have a card saved. Alternative stores work best as a second channel, when you already have an audience, or when a local store owns your target country.",
        ],
      },
    ],
  },
  "desktop-apps": {
    title: "Desktop App Store Fees: Mac, Windows & Setapp Compared",
    h1: "Compare <mark>desktop app store fees</mark> and payout models",
    metaDescription:
      "Compare desktop store cuts across Mac, Windows, Linux, and subscription bundles like Setapp. See billing rules and how much you keep.",
    intro:
      "Desktop stores do not all work the same way. Compare classic store commissions, bring-your-own-billing options, and subscription bundles before deciding whether to sell in a store or direct on your site.",
    sections: [
      {
        heading: "Store commissions vs subscription bundles",
        paragraphs: [
          "You are comparing more than percentages here. Traditional stores like the Mac App Store and Microsoft Store take a cut when someone buys your app or subscription, while services like Setapp pay you out of a shared member pool based on active usage. Pay-what-you-want Linux stores sit in another camp entirely.",
        ],
      },
      {
        heading: "When a desktop store is worth the cut",
        paragraphs: [
          "Unlike mobile users, desktop buyers are completely fine buying straight from your website through a web checkout. A desktop store only earns its cut if you want built-in discovery, managed updates, or subscribers who would never buy a standalone license.",
          "Check the Start cost, regional tier notes, and whether a store lets you plug in your own billing provider. Keeping billing outside the store can change what you take home dramatically.",
        ],
      },
    ],
  },
  "watch-apps-and-themes": {
    title: "Watch App & Theme Store Fees: Wear OS, Garmin & More",
    h1: "Compare <mark>watch app and theme store fees</mark>",
    metaDescription:
      "Compare fees for Wear OS, Samsung Galaxy Themes, Garmin Connect IQ, and Facer. Spot payout charges, partner approvals, and gateway rules.",
    intro:
      "Watch faces, watch apps, and device themes usually sell for just a few dollars. Compare store cuts, payout charges, and partner approval rules before picking where to build.",
    sections: [
      {
        heading: "Why low prices and hardware lock-in matter most",
        paragraphs: [
          "Most watch faces and themes sell for a couple of dollars, so type your real price into the sale box above. On small tickets, payout fees, extra billing charges, and running your own payment gateway eat a much bigger share than the headline percentage suggests.",
          "Hardware also narrows your choices right away because each store serves a different watch or phone audience. Your real trade-off is often publishing straight to a device store vs applying to a cross-device hub like Facer, where you trade public fee clarity for discovery and subscription syncs.",
          "Notice that several platforms here only reveal their exact cut inside a partner dashboard or after approval. Check the Start and Extra lines so you know whether you need partner approval or your own payment setup before writing code.",
        ],
      },
    ],
  },
  "pc-games": {
    title: "PC Game Store Fees: Steam, Epic, itch.io & More",
    h1: "Compare <mark>PC game store fees</mark> and publishing costs",
    metaDescription:
      "Compare PC game store cuts across Steam, Epic, itch.io, GOG, and curated retailers. Check submission fees, payout extras, and private terms.",
    intro:
      "Compare what PC game stores take from each sale, what it costs to publish a title, and which curated stores keep their revenue split private until review.",
    sections: [
      {
        heading: "Built-in players vs keeping a bigger cut",
        paragraphs: [
          "Picking a PC store is rarely about chasing the smallest cut. A dominant store like Steam brings wishlists, recommendations, and built-in player trust that are hard to match on your own. Lower-cut stores and open indie hubs like itch.io shine when you already have a community, want to sell early builds, or run bundles.",
          "You do not have to pick just one, either. Many indies ship across several stores, as long as they watch out for launch-window programs or revenue caps in the tier notes above. Hover each tier button to see when lower rates apply.",
        ],
      },
      {
        heading: "Open portals, curated stores, and hidden extras",
        paragraphs: [
          "Several cards above show an undisclosed share on purpose. Curated retailers and publishing partners review each pitch and set terms privately, so we label that clearly instead of guessing.",
          "On stores with public rates, check Start and Extra alongside the percentage. Per-game submission fees hurt way more on small side projects than commercial launches, and separate card processing or payout fees can quietly trim your final payout.",
        ],
      },
    ],
  },
  "console-games": {
    title: "Console Game Store Fees: Xbox, PlayStation & Nintendo",
    h1: "Compare <mark>console game store fees</mark> and publisher access",
    metaDescription:
      "Why Xbox, PlayStation, and Nintendo hide their store cuts, what developer access costs upfront, and what to budget before porting to console.",
    intro:
      "Console makers keep their exact royalty splits inside private publisher agreements. Compare public onboarding rules here so you know what to expect before you apply.",
    sections: [
      {
        heading: "Why none of the console stores publish a percentage",
        paragraphs: [
          "All three major console stores above list their cut as set by agreement. Microsoft, Sony, and Nintendo keep exact royalty terms inside private licensing contracts under NDA. Rather than repeating forum rumors, we show what is actually public so you know you will only see the real split after approval.",
          "Since you cannot shop consoles by fee, plan around onboarding and porting costs first. Even when applying to an indie program has no public account fee, budget for dev kits, age ratings, localization, and certification testing. Pick the console where players actually buy your genre, then decide whether a port fits your budget now or after a PC launch.",
        ],
      },
    ],
  },
  "vr-games-and-apps": {
    title: "VR App & Game Store Fees: Meta, SideQuest & More",
    h1: "Compare <mark>VR app and game store fees</mark>",
    metaDescription:
      "Compare VR store cuts across Meta Horizon, VIVEPORT, PICO, and SideQuest. Weigh headset reach, subscription catalogs, and payout extras.",
    intro:
      "Compare standalone headset stores, discovery hubs, and VR subscription catalogs. Check which stores handle paid sales directly and where another store's cut still applies.",
    sections: [
      {
        heading: "Headset reach, discovery hubs, and subscription catalogs",
        paragraphs: [
          "Not every VR platform works like a regular storefront. Standalone stores tied to a specific headset run checkout directly, while a hub like SideQuest is often used for early builds and discovery that link out to another store, where that store's cut applies instead.",
          "In VR, active headset share usually matters far more than shaving a few points off the commission. Many teams ship on the biggest standalone store first, then add subscription catalogs or secondary headset stores later for extra income.",
          "Check the Extra line and tier hover notes before budgeting payouts. VR stores handle tax deductions, processing costs, and payout fees differently, and some require a separate commercial agreement before you can charge for an app.",
        ],
      },
    ],
  },
  "browser-extensions": {
    title: "Browser Extension Store Fees: Chrome, Edge & Firefox",
    h1: "Compare <mark>browser extension store fees</mark>",
    metaDescription:
      "See what Chrome Web Store, Edge Add-ons, and Firefox Add-ons charge to publish extensions, and why your real fees come from your own checkout.",
    intro:
      "Major browser extension stores no longer run checkout for you. Compare developer account rules here, then budget for the payment tool you will use to charge for paid features.",
    sections: [
      {
        heading: "Why your real fees happen outside the extension store",
        paragraphs: [
          "Unlike mobile app stores, Chrome, Edge, and Firefox do not act as a cashier for paid extensions. You list the extension as a free download and bill for pro features, subscriptions, or license keys through your own payment setup.",
          "That saves you from a heavy app store cut, but it puts checkout, refunds, licensing, and global sales tax on your shoulders. Your real per-sale cost comes down to whether you wire up a standard card processor or a merchant of record from our SaaS checkout category.",
          "Check the Start line for developer signup costs and read each store's rules on external billing prompts. Most solo builders publish the same extension across all three browsers while running one shared web checkout behind the scenes.",
        ],
      },
    ],
  },
  "app-marketplaces": {
    title: "Plugin & App Marketplace Fees: Shopify, Figma & More",
    h1: "Compare <mark>plugin and app marketplace fees</mark>",
    metaDescription:
      "Compare cuts across Shopify, Atlassian, Salesforce, Figma, WooCommerce, and other plugin stores. Check tier limits, billing, and review fees.",
    intro:
      "Plugin and integration marketplaces range from zero-cut partner listings to full-billing stores with enterprise review costs. Check tier limits and the Extra line before you price your app.",
    sections: [
      {
        heading: "Why low starting cuts can jump as you grow",
        paragraphs: [
          "You rarely pick a plugin marketplace like Shopify or Figma for its fee. You go there because your buyers already work inside that product. Still, early-stage deals can hide what your margins will look like later.",
          "Several marketplaces waive or lower their cut up to a revenue cap or for your first year, then raise it once you scale. Hover the tier buttons on each card to see when higher rates kick in and whether limits combine all of your apps.",
        ],
      },
      {
        heading: "Billing ownership and surprise upfront costs",
        paragraphs: [
          "Look past the percentage to see who actually runs checkout. Marketplaces that handle billing and global tax for you save hours of admin work, while zero-commission directories usually leave card processing, tax filing, and licensing to you.",
          "Check the Start and Extra lines carefully before picking your subscription price. Enterprise stores can charge steep security review fees on every attempt, some deduct platform usage separately, and a few restrict payouts by country. Test your real monthly price in the sale box so your margins hold up from day one.",
        ],
      },
    ],
  },
  "software-marketplaces": {
    title: "SaaS & API Marketplace Fees: AppSumo, AWS & More",
    h1: "Compare <mark>SaaS and API marketplace fees</mark>",
    metaDescription:
      "Compare fees across deal sites like AppSumo, cloud marketplaces like AWS and Google Cloud, and API stores. See real trade-offs and extra costs.",
    intro:
      "Deal sites, cloud marketplaces, and API stores all sell software, but their business models are worlds apart. Compare cuts, upfront hurdles, and extra deductions by the channel you actually need.",
    sections: [
      {
        heading: "Three very different ways to sell software here",
        paragraphs: [
          "Do not compare these cards on percentage alone, because this page mixes three distinct selling models. Deal sites like AppSumo and StackSocial are built for a fast wave of early adopters and upfront cash, usually on discounted offers where you give up a much bigger share per buyer.",
          "Cloud marketplaces like AWS and Google Cloud serve B2B teams whose enterprise buyers want to pay from committed cloud budgets and skip slow vendor approvals. API and automation stores sit in the middle, handling metered billing and developer discovery in exchange for a share of usage revenue.",
        ],
      },
      {
        heading: "Catches to check before you list",
        paragraphs: [
          "Each model comes with its own hidden drag. On deal sites, long refund windows come straight out of your payout, and lifetime buyers still cost you hosting and support long after launch week ends.",
          "On cloud and API stores, read the Start line, Extra line, and tier hover notes closely. Monthly seller plans, compute or run costs, strict product reviews, and multi-week payout delays can squeeze your cash flow just as much as the main commission.",
        ],
      },
    ],
  },
  "software-checkout": {
    title: "SaaS Checkout & MoR Fees: Paddle, Lemon Squeezy & More",
    h1: "Compare <mark>SaaS checkout and MoR fees</mark> side by side",
    metaDescription:
      "Compare merchant of record fees across Paddle, Lemon Squeezy, Polar, Stripe, and more. Test your real plan price and spot international extras.",
    intro:
      "Compare merchant of record checkout tools that handle payments, subscriptions, and global sales tax for you. Test your real plan price in the sale box and check international and payout extras.",
    sections: [
      {
        heading: "Why MoR checkout costs more than a basic card processor",
        paragraphs: [
          "A merchant of record, or MoR, steps in as the legal reseller of your software. Instead of registering for VAT and sales tax across dozens of countries yourself, the platform collects, files, and remits those taxes for you, and usually covers invoicing and basic fraud checks too.",
          "That tax shield is why MoR services like Paddle and Lemon Squeezy cost more per sale than a raw card gateway. If you sell globally as a small team, it often beats paying for tax tools and accountants. Check each provider's plan terms too, since a few only turn MoR tax handling on in specific plans.",
        ],
      },
      {
        heading: "Test your real plan price and watch the Extra line",
        paragraphs: [
          "Fixed per-sale cents barely show up on an annual plan, yet they eat a painful chunk of a cheap monthly tier. Type your real product price into the sale box above to estimate what stays after the platform cut.",
          "Two platforms with the exact same headline fee can still leave different amounts in your bank. Check the Extra line for separate processing or international surcharges, and review each provider's payout minimums, wire fees, and first-payout holds before switching a live app over.",
        ],
      },
    ],
  },
  datasets: {
    title: "What Dataset & AI Training Data Marketplaces Take",
    h1: "See what <mark>dataset marketplaces</mark> take from your data",
    metaDescription:
      "Compare fees, payout models, and licensing trade-offs across dataset and AI training marketplaces before you publish or submit your data.",
    intro:
      "Compare data marketplaces where you license datasets directly alongside contributor pools supplying AI training data. Check the sales model, approval rules, and rights terms before looking at the percentage.",
    sections: [
      {
        heading: "Direct data licensing vs AI training pools",
        paragraphs: [
          "Two very different models sit side by side here. Enterprise marketplaces like AWS Data Exchange or Snowflake let you license structured datasets directly, with your own terms and subscription or usage billing. AI training contributor programs pool uploads from many creators and split payouts across bundled deals.",
          "Rights matter more than the headline cut. Setting strict buyer terms on a licensed dataset is a completely different commitment from uploading creative files into an AI training pool with no opt-out.",
        ],
      },
      {
        heading: "What to check before applying",
        paragraphs: [
          "Many B2B data stores vet providers first, hide exact fees inside a partner dashboard, or lower their sales cut only when you pay for an annual plan. Check the Start and Extra lines on each card, and confirm whether subscribers pay cloud request and transfer costs or you absorb them.",
        ],
      },
    ],
  },
  "digital-downloads": {
    title: "Digital Download Store Fees: Keep More Per Sale",
    h1: "Compare <mark>digital download store</mark> fees before you sell",
    metaDescription:
      "Compare transaction cuts, monthly plans, card fees, and tax handling across digital download stores and marketplaces to see what you actually keep.",
    intro:
      "Compare storefronts, link-in-bio checkouts, and marketplaces for selling ebooks, templates, and downloadable files. Look past the headline cut to check monthly plans, card fees, and who handles sales tax.",
    sections: [
      {
        heading: "Per-sale cuts, monthly plans, and sales tax",
        paragraphs: [
          "Digital download tools mostly follow two setups: start with no monthly bill and share each sale, or pay a flat plan with no platform commission. Paying per sale makes sense while you test an idea and have quiet months. Once steady sales arrive, a flat plan usually leaves you with more, as long as you watch for plans that cap orders or yearly revenue.",
          "Sales tax is the other big divider. Merchant-of-record platforms like Gumroad or Lemon Squeezy collect and file global VAT and US sales tax for you. Standard checkouts leave tax registration and filing on your shoulders, even when they calculate tax at checkout.",
        ],
      },
      {
        heading: "Test your real price and check the Extra line",
        paragraphs: [
          "Plug your actual product price into the sale box above. Fixed per-sale cents plus separate card fees flagged under Extra barely move the needle on a $79 bundle, but they take a painful bite out of a $5 download.",
          "Hover over tier buttons too. Several stores charge less when you bring the buyer than when their marketplace discovery makes the sale, and regional storefronts can add local invoice or withdrawal catches.",
        ],
      },
    ],
  },
  "online-stores": {
    title: "Online Store Builder Fees: Real Cost of Running a Shop",
    h1: "What <mark>online store builders</mark> actually cost to run",
    metaDescription:
      "Compare monthly plans, transaction cuts, gateway fees, and digital delivery catches across hosted store builders, WordPress plugins, and checkout tools.",
    intro:
      "Compare hosted store builders, WordPress plugins, and standalone checkout tools for selling online. Most take little or nothing per order, so the real costs hide in plans, gateways, and add-ons.",
    sections: [
      {
        heading: "Why a 0% store builder still costs plenty",
        paragraphs: [
          "Many store builders advertise no platform cut per sale, which makes them look cheaper than marketplaces at first glance. In practice, your costs move into monthly plans, payment gateway fees shown under Extra, and paid apps for subscriptions, licensing, or reliable digital file delivery.",
          "Watch the fine print under Start and each provider's plan details. Self-hosted WordPress setups can cost nothing up front, yet you still pay for hosting, upkeep, and paid extensions. Hosted builders often lock digital downloads behind higher plans, jump in price after a first-year promo, or charge extra if you skip their built-in payment processor.",
        ],
      },
      {
        heading: "Full storefront vs standalone checkout tool",
        paragraphs: [
          "You do not always need a full store like Shopify or BigCommerce. If you sell a handful of downloads or courses from a blog or landing page, a dedicated checkout tool can get you live faster with fewer moving parts.",
          "Before picking one, test your typical order price in the sale box and check each tool's plan limits separately. Several low-cost checkout tools pause or add volume fees once your monthly sales pass a cap, so compare expected monthly revenue alongside single-order fees.",
        ],
      },
    ],
  },
  "design-assets": {
    title: "Design Asset Marketplace Fees: What Creators Keep",
    h1: "How <mark>design asset marketplaces</mark> split sales and pools",
    metaDescription:
      "Compare creator cuts, subscription download pools, payout fees, and signup rules across design asset marketplaces before you upload your work.",
    intro:
      "Compare creator payouts across single-license stores and subscription asset libraries for graphics, icons, brushes, and illustrations. Look closely at pool rules, open applications, and payout fees.",
    sections: [
      {
        heading: "Single-license sales vs subscription download pools",
        paragraphs: [
          "Design marketplaces now run on two very different payout engines. Direct marketplaces pay a set cut each time someone buys your asset. Subscription libraries pool member payments and divide them by monthly downloads or template usage, so your payout per download shifts every month.",
          "Pay attention to all-access clauses before uploading your best packs. Some marketplaces bundle every listed product into an unlimited pass with no opt-out, which can bring steady volume while pulling buyers away from full-price single licenses.",
        ],
      },
      {
        heading: "Check open signups, referral tiers, and withdrawal traps",
        paragraphs: [
          "This space changes fast. Several well-known design marketplaces have shut down or paused new creator applications, so check the Start label and current submission status before preparing files to fit one platform's specs.",
          "Hover over tier buttons on active cards to see how much exclusivity or self-promoted links change your share. Finally, check Extra for separate processing or payout fees, and review each site's payout minimums and delays when you sell lower-priced icons or packs.",
        ],
      },
    ],
  },
  fonts: {
    title: "Font Marketplace Fees: What Type Designers Keep",
    h1: "What <mark>font marketplaces</mark> really pay type designers",
    metaDescription:
      "Compare creator cuts, subscription royalties, enterprise splits, and payout terms across major font marketplaces before licensing your typefaces.",
    intro:
      "Compare retail splits and subscription royalties across font distributors and design marketplaces. Headline cuts often look identical here, so the real differences hide in channel rules and payout terms.",
    sections: [
      {
        heading: "Why identical retail splits pay very differently",
        paragraphs: [
          "On the surface, many font marketplaces advertise a similar cut on standard desktop or web licenses. The real gap shows up once your typeface enters enterprise licensing, bundled deals, or subscription catalogs.",
          "Hover over the tier buttons and check the foundry terms before signing an agreement. Some major distributors require your public fonts to appear across their subscription and enterprise channels at a much lower royalty rate, while subscription-only libraries pay usage-based royalties instead of per-license splits.",
        ],
      },
      {
        heading: "Channel rules, pricing control, and slow payouts",
        paragraphs: [
          "Decide whether you want wide reach through an established catalog or tighter control over discounts and bundles. Also check the Start and Extra lines on each card: several font distributors require foundry approval, pay quarterly instead of monthly, or take noticeable bank withdrawal fees on smaller balances.",
        ],
      },
    ],
  },
  "website-templates": {
    title: "Website Template Store Fees: Theme Marketplaces Compared",
    h1: "Check <mark>website template store</mark> cuts and exclusivity rules",
    metaDescription:
      "Compare creator cuts, exclusivity lock-in, checkout handling, and payout fees across website theme and template marketplaces before you submit.",
    intro:
      "Compare native builder directories and multi-platform theme marketplaces side by side. Exclusivity rules and how checkout gets handled can change your real payout just as much as the listed percentage.",
    sections: [
      {
        heading: "Native builder directories vs general theme marketplaces",
        paragraphs: [
          "Where you build usually decides where you can sell. Native stores for builders like Shopify, Webflow, or Framer put your template right in front of active buyers, while general theme marketplaces serve WordPress and cross-platform buyers under one roof.",
          "Check who handles checkout on each card. A directory that sends buyers to your own checkout keeps the platform cut small, but card fees, taxes, and file delivery become your responsibility.",
        ],
      },
      {
        heading: "Watch exclusivity lock-in and net-revenue deductions",
        paragraphs: [
          "Exclusivity is the biggest catch here. Several stores prohibit selling an approved theme on your own site or rival marketplaces, while multi-platform marketplaces slash your cut if you sell non-exclusively.",
          "Hover over tier buttons to compare exclusive and non-exclusive rates, check Extra for separate processing or currency fees, and review each store's payout minimums and affiliate deductions before pricing your work.",
        ],
      },
    ],
  },
  "templates-and-ui-kits": {
    title: "Template & UI Kit Marketplace Fees Compared",
    h1: "See what <mark>template & UI kit</mark> marketplaces really take",
    metaDescription:
      "Compare fees, checkout options, payout holds, and creator approval rules for selling Notion templates, UI kits, components, and slide decks.",
    intro:
      "Compare native product directories and design marketplaces for productivity templates, UI kits, components, and slide decks. Pay attention to who runs checkout and whether new sellers are currently accepted.",
    sections: [
      {
        heading: "Built-in checkout vs linking to your own store",
        paragraphs: [
          "Native directories put your template right where people already work, yet they handle payments very differently. Built-in checkouts cut buying friction and often handle global sales tax for you, sometimes with payout holds.",
          "When a directory sends buyers to an external checkout, compare its real cost against your own digital download store. You may keep a bigger share, at the cost of extra clicks for the buyer.",
        ],
      },
      {
        heading: "Check open approvals and test small prices",
        paragraphs: [
          "Monetization programs here change fast, with some pausing new paid-seller approvals and others gated behind beta reviews. Check the Start label and current eligibility rules before building for one directory.",
          "Type your real template price into the sale box. Fixed per-sale cents and charges under Extra hit a $15 Notion template much harder than a $150 UI kit.",
        ],
      },
    ],
  },
  "code-marketplaces": {
    title: "Code & Script Marketplace Fees: What Developers Keep",
    h1: "Compare <mark>code & script marketplace</mark> cuts before you list",
    metaDescription:
      "Compare seller cuts, exclusivity rules, referral catalogs, and payout fees across code and script marketplaces before selling your software.",
    intro:
      "Compare marketplaces for selling scripts, plugins, app source code, and developer components. Check whether a site licenses repeatable copies, refers buyers to your store, or transfers full ownership.",
    sections: [
      {
        heading: "Repeatable licenses, catalogs, and full buyouts",
        paragraphs: [
          "Code marketplaces do not all sell your work the same way. Traditional stores license the same script or plugin to many buyers and take a cut per order. Referral catalogs send traffic to your own checkout, while transfer-style marketplaces sell full app ownership instead of repeat copies.",
          "Check the Start line early. Some major code stores pause new author invites, and others do not list seller terms publicly.",
        ],
      },
      {
        heading: "Exclusivity and the ongoing support trade-off",
        paragraphs: [
          "Hover over tier buttons to check exclusivity rules, since listing the same script on your own site can slash your marketplace share. Watch Extra for currency markups and payout fees too.",
          "Code buyers also expect updates and bug fixes. If you already pull traffic from GitHub or tutorials, weigh a marketplace cut against keeping more with your own checkout.",
        ],
      },
    ],
  },
  "3d-models": {
    title: "3D Model Marketplace Fees: What 3D Artists Keep",
    h1: "How <mark>3D model marketplace</mark> royalties really stack up",
    metaDescription:
      "Compare creator cuts, exclusivity tiers, volume royalties, and tax deductions across 3D model and texture marketplaces before uploading your assets.",
    intro:
      "Compare royalty splits across general 3D marketplaces, game-ready hubs, and Blender or character-focused stores. Starting rates rarely tell the full story, since exclusivity, volume, and referral links can shift your payout fast.",
    sections: [
      {
        heading: "Why your real royalty rarely matches the base rate",
        paragraphs: [
          "In 3D marketplaces, the headline cut is often just where new sellers start. Across these stores, your share shifts based on four different levers: locking models exclusively to one site, hitting rolling sales-volume tiers, growing your catalog size, or bringing buyers through your own links.",
          "Hover over the tier buttons on every card before deciding. A store with a steep starting cut may pay much better once you reach a higher tier or send buyers from your portfolio, while a non-exclusive store lets you list the same mesh across several sites at once.",
        ],
      },
      {
        heading: "Hidden cuts: discounts, taxes, and payout order",
        paragraphs: [
          "Check Extra and each store's payout terms closely, because two stores with the same percentage can pay different amounts on a $50 model. Some deduct payment processing before splitting the remainder, while others apply automatic tax withholding based on your country or whether you register as a business.",
          "Also watch for member discount clubs and site-wide sales that lower the final price your royalty is calculated on, plus fixed payout schedules or withdrawal fees.",
        ],
      },
    ],
  },
  "3d-printing-files": {
    title: "3D Printing File Store Fees: Where to Sell STL Models",
    h1: "Compare <mark>3D printing file store</mark> fees for STL models",
    metaDescription:
      "Compare seller cuts, club membership fees, card charges, and payout rules across 3D printing marketplaces before selling your STL files.",
    intro:
      "Compare fees for selling individual STL files alongside monthly creator clubs for tabletop minis, parts, and printable designs. Check card fees, membership rules, and store limits before uploading.",
    sections: [
      {
        heading: "Single STL sales vs monthly creator clubs",
        paragraphs: [
          "How makers use your designs shapes the best model. Functional parts and standalone organizers fit one-off file stores. Miniatures, terrain, and monthly releases usually earn steadier income through creator clubs, especially if you offer a commercial printing license tier.",
          "Several platforms charge differently for single files and recurring clubs, so hover over tier buttons carefully. Watch for extra monthly fees on low-priced membership tiers or community level gates before you can open a club.",
        ],
      },
      {
        heading: "Watch small-ticket fees and starter limits",
        paragraphs: [
          "Many STLs sell for just a few dollars, so type your real price into the sale box. Card processing cents under Extra, VAT on commissions, and small-withdrawal fees chew through cheap files fast.",
          "Check Start and each store's listing terms as well. Some stores require a monthly subscription, set minimum prices or starter slot caps, or put premium uploads through manual review.",
        ],
      },
    ],
  },
  "game-assets": {
    title: "Game Asset Store Fees: What Creators Actually Keep",
    h1: "See what <mark>game asset stores</mark> take from each pack",
    metaDescription:
      "Compare revenue shares, card processing, and payout fees across game asset stores. Test your real pack price before deciding where to list.",
    intro:
      "Check what engine stores and indie marketplaces take when you sell art, audio, or tools to game developers. Type your real pack price on any card and watch Extra for card or payout fees.",
    sections: [
      {
        heading: "Engine stores vs open marketplaces",
        paragraphs: [
          "Your main choice is selling inside an engine's built-in store, like Unity Asset Store or Fab, or on an open storefront like itch.io. Built-in stores drop your pack right inside a developer's editor where buyers already have a budget. Open storefronts often leave you with more per sale, but you bring your own traffic through devlogs, YouTube, or social posts.",
          "Unless a store requires exclusivity, you do not have to pick one. Many makers list engine-ready packs on native stores for search traffic and sell raw files on an open store for direct buyers.",
        ],
      },
      {
        heading: "Watch what comes out after the main split",
        paragraphs: [
          "Type your real pack price into the sale box instead of judging by the big percentage alone. A $5 sprite pack loses a far bigger slice to fixed card cents and payout fees than a $50 shader tool. Check Extra for separate processing or payout charges, and review each store's submission queue and regional payout rules before uploading.",
        ],
      },
    ],
  },
  "game-mods-and-items": {
    title: "Game Mod & Virtual Item Payouts: Real Creator Shares",
    h1: "What <mark>game mod and virtual item</mark> worlds really pay",
    metaDescription:
      "Compare creator cuts, virtual currency cash-out rules, and engagement payouts for game mods, maps, and avatar items before you build.",
    intro:
      "See how game mod marketplaces and virtual worlds pay creators across item sales and engagement pools. Virtual currency cash-out rates and partner approval matter just as much as the listed split.",
    sections: [
      {
        heading: "Why the headline cut is only half the math",
        paragraphs: [
          "Most creators here build where their players already play, whether that is Roblox, Fortnite, Minecraft, or VRChat. Still, check how in-game spending turns into real cash before investing months in a project.",
          "Many worlds run on virtual currencies and in-app purchases instead of card checkouts. Between mobile app store fees, hosting costs, and cash-out exchange rates, the dollars hitting your bank can look very different from what a player spent.",
        ],
      },
      {
        heading: "Approval gates, publisher splits, and engagement pools",
        paragraphs: [
          "Several cards above have no sale calculator for a reason. Some platforms pay from a monthly playtime pool instead of item sales, while publisher-run stores let each studio set your share. Others keep partner rates private until approval, so check the Start line and pay model first.",
        ],
      },
    ],
  },
  "stock-photos": {
    title: "Stock Photo & Client Gallery Fees: What You Keep",
    h1: "Compare <mark>stock photo and gallery</mark> fees side by side",
    metaDescription:
      "Compare stock agency royalties against direct photography storefronts. Spot exclusivity traps, subscription payouts, and lab or plan fees.",
    intro:
      "Compare stock photo agencies right next to direct client galleries and print storefronts. Check exclusivity rules, annual plan costs, and print deductions before uploading your catalog.",
    sections: [
      {
        heading: "Stock agencies vs your own photography store",
        paragraphs: [
          "This page combines two completely different ways to sell photography. Stock agencies like Adobe Stock or Shutterstock already have designers and publishers searching daily, so they keep the larger slice of each license in exchange for built-in demand. Direct gallery tools like Pixieset or SmugMug flip that trade-off: you keep most of every order, but you bring your own clients or audience.",
          "On stock agencies, hover over the tier buttons before committing your library. Rates often shift based on exclusivity, yearly download levels, and whether those levels reset each year. Bulk buyer subscriptions can also drop per-image payouts to cents even when the standard split looks generous.",
        ],
      },
      {
        heading: "What to check on direct print and gallery stores",
        paragraphs: [
          "On direct storefronts, the commission percentage is rarely the full bill. Check Start for yearly plan costs and Extra for card processing, shipping, and print lab charges. Pay close attention to whether a platform takes its cut from the full checkout total or only from your markup above lab cost, because that gap adds up fast on physical prints.",
        ],
      },
    ],
  },
  "stock-video": {
    title: "Stock Video & Motion Fees: Royalties vs Pools Compared",
    h1: "What <mark>stock video and motion</mark> sites really pay you",
    metaDescription:
      "Compare per-clip royalties, subscription pools, and exclusivity rules across stock footage and motion template platforms before uploading.",
    intro:
      "Weigh per-clip stock footage royalties against unlimited subscription pools and multi-agency distributors. Check exclusivity rules and open submission status before prepping your library.",
    sections: [
      {
        heading: "Per-clip royalties vs unlimited subscription pools",
        paragraphs: [
          "Stock video platforms do not all pay the same way. Traditional marketplaces like Pond5 or Adobe Stock pay a share each time a buyer licenses a clip or motion template. Subscription services like Storyblocks divide a shared revenue pool by member downloads, which is why those cards have no fixed percentage calculator. Per-download pay on subscription libraries can drift downward as the catalog grows, even when your downloads go up.",
          "You will also spot multi-agency distributors here that push one upload out to partner sites for an extra slice. That trades away some margin to save hours of separate keywording and uploads.",
        ],
      },
      {
        heading: "Check exclusivity and open applications first",
        paragraphs: [
          "Hover over the tier buttons to see how much extra a site pays for exclusivity and what that lock-in actually blocks. Some agencies bar you from rival stock marketplaces while still letting you sell on your own website. Also check the Start line before exporting previews, since several curated video and motion stores pause new artist applications or keep rates private.",
        ],
      },
    ],
  },
  "stock-audio": {
    title: "Stock Music & SFX Fees: Compare Audio Licensing Cuts",
    h1: "Compare <mark>stock music and SFX</mark> payouts and rights",
    metaDescription:
      "Compare creator cuts, curated sample-pack deals, and payout fees for stock music and sound effects. Spot closed submissions before you pitch.",
    intro:
      "Compare open stock audio libraries, sync licensing sites, and curated sample-pack stores. Check submission status, rights lock-in, and payout fees before uploading tracks or SFX.",
    sections: [
      {
        heading: "Open libraries vs curated sample stores",
        paragraphs: [
          "Stock audio splits into two very different paths. Open licensing sites like Pond5 or MotionElements let independent composers upload tracks and sound effects under published revenue splits. Sample-pack retailers like Splice or Loopmasters operate more like record labels: you apply for selection, and deal terms are shared privately rather than posted publicly.",
          "Several major libraries also keep contributor deals private, pause open signups, or hire composers in-house, which is why some cards above show a pay model instead of a fixed percentage.",
        ],
      },
      {
        heading: "Watch rights lock-ins and payout methods",
        paragraphs: [
          "Before chasing the biggest headline share, hover over every tier button and review the licensing terms. Some sync libraries limit takedowns for years once a track goes live, and several pay different rates for standard video use, in-store audio, or optional AI dataset licensing. Check Extra too, because withdrawal fees can vary sharply depending on your payout method.",
        ],
      },
    ],
  },
  "beats-and-instrumentals": {
    title: "Beat Marketplace Fees: What Producers Keep Per Lease",
    h1: "See what <mark>beat marketplaces</mark> take from every lease",
    metaDescription:
      "Compare BeatStars, Airbit, and other beat store fees. Weigh free high-cut plans against yearly subscriptions, buyer fees, and card costs.",
    intro:
      "See what beat marketplaces take from leases, sound kits, and exclusive rights. Check the gap between marketplace discovery sales and your own embedded store before upgrading to a paid plan.",
    sections: [
      {
        heading: "Marketplace sales vs your own beat store",
        paragraphs: [
          "Most beat platforms split sales two ways: beats discovered in their public marketplace and beats sold through your own store. Sending artists from YouTube or Instagram to your personal store usually leaves you with a larger cut, often paid straight to PayPal or Stripe. Hover over the tier buttons to compare both routes.",
        ],
      },
      {
        heading: "When a paid plan beats a free account",
        paragraphs: [
          "Test both a basic MP3 lease and an exclusive license in the sale box. If you only close a couple of leases a month, a free plan with a commission can beat a yearly bill. Once sales grow, a flat plan pays for itself quickly, though you should still check Start and Extra for card fees and buyer charges.",
        ],
      },
    ],
  },
  "music-distribution": {
    title: "Music Distribution Fees: Yearly Plans vs Royalty Splits",
    h1: "Compare <mark>music distribution</mark> fees and royalty splits",
    metaDescription:
      "Compare music distributors and direct-to-fan stores side by side. Weigh annual plans against one-time release fees, royalty cuts, and payout costs.",
    intro:
      "Compare direct-to-fan music stores alongside distributors that send tracks to Spotify, Apple Music, and other streaming apps. Weigh yearly plans against royalty splits and withdrawal charges.",
    sections: [
      {
        heading: "Annual subscription vs per-release royalty split",
        paragraphs: [
          "Start by separating direct fan sales on a store like Bandcamp from streaming distribution through services like DistroKid or CD Baby. For streaming, almost every distributor asks you to pick one of two models: pay a yearly plan to keep all your royalties, or pay nothing (or a one-time release fee) and give up a percentage of royalties over time.",
          "Your release pace decides which one wins. If you drop singles often and earn steady streaming income, a flat annual plan quickly beats sharing every payout. If you put out one album every couple of years, a one-time or revenue-share option avoids an ongoing bill.",
        ],
      },
      {
        heading: "Hidden costs after your release goes live",
        paragraphs: [
          "Look past the headline cut and the Start column before uploading your masters. Check what happens to your catalog if you cancel an annual subscription, since some services pull songs down while others switch your releases to a commission cut. Also watch Extra and the provider's payout terms for withdrawal fees, international transfer charges, and paid extras like cover licensing or Content ID.",
        ],
      },
    ],
  },
  books: {
    title: "Self-Publishing Fees: Ebook & Print Royalties Compared",
    h1: "What <mark>ebook and print book</mark> platforms really take",
    metaDescription:
      "Compare direct self-publishing stores and book aggregators. See how printing costs, wholesale discounts, and exclusivity change your royalty.",
    intro:
      "Compare direct ebook retailers, print-on-demand services, and wide book aggregators side by side. Check printing costs, wholesale discounts, and exclusivity rules before setting your list price.",
    sections: [
      {
        heading: "Going direct vs using a book aggregator",
        paragraphs: [
          "You can upload straight to major bookstores like Amazon KDP, Apple Books, and Kobo to keep the full retailer royalty, or upload once through an aggregator like Draft2Digital or IngramSpark to reach dozens of stores and libraries. Aggregators save hours of dashboard work, but they charge a slice of your payouts or a plan fee on top of the store cut.",
          "Many indie authors do both: publish directly on their top-selling stores, then use one aggregator for smaller retailers and libraries.",
        ],
      },
      {
        heading: "Why print and ebook payouts rarely match the card rate",
        paragraphs: [
          "Type your real list price into the sale box and hover over the tier buttons before picking a price. Ebook royalties can drop sharply outside set price bands, and image-heavy files can trigger delivery charges or regional exclusivity rules.",
          "Print books have even more deductions. Anything under Extra for printing comes off your share, and retail distribution takes a wholesale discount first. Always check whether the cut applies to list price or net proceeds.",
        ],
      },
    ],
  },
  audiobooks: {
    title: "Audiobook Publishing Fees: Direct vs Distributor Cuts",
    h1: "See what <mark>audiobook platforms</mark> take from your royalties",
    metaDescription:
      "Compare audiobook royalties across direct stores and wide distributors. Avoid the net-receipts trap, check exclusivity rules, and weigh narrator splits.",
    intro:
      "Compare direct audiobook retailers with wide distributors across retail, library, and subscription channels. Watch whether each cut comes off the cover price or out of net store receipts.",
    sections: [
      {
        heading: "The biggest trap: list price vs distributor receipts",
        paragraphs: [
          "Do not compare the percentages on these cards one-to-one without checking how each platform sells your book. Direct retailers like ACX or Spotify take their share from what the listener pays. Wide distributors like Voices by INaudio or Author's Republic take their slice from the royalty a store sends them, after that store has already taken its own cut, which is why distributor rates look smaller on paper.",
          "Hover over the tier buttons and check each store's royalty terms to see whether a rate applies to retail price or net receipts, and how library borrows, credits, and subscriptions change your payout.",
        ],
      },
      {
        heading: "Exclusivity, upfront setup, and narrator splits",
        paragraphs: [
          "Going exclusive with one major store can raise your per-sale royalty, while going wide trades some margin for libraries and extra listening apps. Factor in production and setup too: check Start for upload fees or paid plans, and remember that royalty-share narration splits your remaining payout with the narrator.",
        ],
      },
    ],
  },
  "comics-and-fiction": {
    title: "Web Fiction & Comic Platform Fees: How Writers Earn",
    h1: "Compare <mark>comics and web fiction</mark> payouts and contracts",
    metaDescription:
      "Compare ad sharing, reader memberships, and serial fiction contracts for comics and web novels. Spot payout thresholds and contract terms first.",
    intro:
      "See how comic apps, pay-to-read fiction platforms, and direct reader memberships pay serialized creators. Check follower thresholds, private contract terms, and rights rules before committing a story.",
    sections: [
      {
        heading: "Three very different ways serialized stories earn",
        paragraphs: [
          "Platforms in this category do not share one business model. Open comic and web-novel apps like WEBTOON CANVAS or Tapas focus on built-in discovery, paying through ad revenue and reader tips once your series clears follower or engagement milestones. Direct membership platforms like Ream let you set your own prices and keep most of each payment, but you have to bring your own readers.",
          "Pay-to-read serial apps sit in a third bucket. Platforms like Webnovel or Wattpad Originals gate premium chapters behind coins and pay writers under individual publishing contracts.",
        ],
      },
      {
        heading: "Why so many cards have no published rate",
        paragraphs: [
          "Several fiction apps above have no payout box because they keep royalty splits private until they offer you a contract. Before signing one, look past any signing bonus or monthly reward and check who holds your story rights, how long exclusivity lasts, and what app-store or payment deductions come off before your share is calculated.",
        ],
      },
    ],
  },
  "course-marketplaces": {
    title: "Course Marketplace Fees: What Teaching Sites Really Take",
    h1: "What <mark>course marketplaces</mark> really take from your sales",
    metaDescription:
      "Compare how course marketplaces split sales, run watch-time royalty pools, and trade student traffic for revenue share before you upload.",
    intro:
      "Course marketplaces trade built-in student traffic for a share of your earnings. Compare per-sale cuts, live cohort platforms, and watch-time royalty pools side by side.",
    sections: [
      {
        heading: "Why two course sales rarely pay the same",
        paragraphs: [
          "A marketplace fee is rarely one flat number. On platforms like Udemy, what you keep depends on whether the buyer used your referral link or found you through search and site promos. Click the tier pills on each card above and hover over them to see which sales count as yours.",
          "Discounting hits your payout just as hard. Many marketplaces run frequent promos that slash list prices, so type a realistic discounted price into the card's sale box rather than your full sticker price.",
        ],
      },
      {
        heading: "Per-sale payouts vs. watch-time pools",
        paragraphs: [
          "Subscription sites like Skillshare do not pay per enrollment at all. Your payout comes from a shared royalty pool tied to watch minutes or plays, often with minimum activity thresholds before earnings kick in.",
          "Built-in traffic helps when you are starting from zero. Once you have your own email list, a big revenue share gets expensive compared with hosting courses on a flat plan.",
        ],
      },
    ],
  },
  tutoring: {
    title: "Online Tutoring Platform Fees: What You Really Keep",
    h1: "See what <mark>tutoring platforms</mark> take from each lesson",
    metaDescription:
      "Compare tutoring marketplace commissions, sliding hour tiers, fixed-pay sites, and classroom software before you set your lesson rate.",
    intro:
      "Tutoring platforms split between commission marketplaces, fixed-pay chat apps, and bring-your-own-student classroom software. Test your actual hourly lesson rate in the cards below.",
    sections: [
      {
        heading: "Watch trial lessons and sliding tiers",
        paragraphs: [
          "The headline commission on a tutoring marketplace rarely tells the full story. Some platforms require free first sessions or keep the entire trial fee when you meet a new student, which drags down your real hourly rate whenever learners do not rebook.",
          "Several sites also lower their cut only after you finish enough cumulative hours, and trial or discounted lessons often do not count. Hover over the tier pills above to see how group classes, referrals, and hour milestones shift your rate.",
        ],
      },
      {
        heading: "Marketplace leads vs. teaching solo",
        paragraphs: [
          "Plug your actual hourly lesson rate into the sale box above, since margins look very different on a $25 session than on a big ticket. On fixed-pay chat sites where you cannot set prices, weigh steady student flow against giving up rate control.",
          "Marketplaces like Preply and italki earn their cut while you are filling an empty calendar. Once repeat students come from referrals, standalone classroom software lets you keep the whole lesson fee for a flat monthly bill.",
        ],
      },
    ],
  },
  "course-platforms": {
    title: "Course Platform Fees: Monthly Plans vs. Sales Cuts",
    h1: "Compare <mark>course platform</mark> fees before you pick a plan",
    metaDescription:
      "Compare hosted course platforms, WordPress LMS plugins, and regional checkouts by monthly plan cost, sales cuts, and card processing.",
    intro:
      "Course platforms split between monthly subscriptions, pay-as-you-go checkouts, and WordPress plugins. Compare both the starting plan cost and what comes off each sale before committing.",
    sections: [
      {
        heading: "Monthly plan vs. transaction cut",
        paragraphs: [
          "Do not judge a course platform by its percentage fee alone. Read Start, Extra, and the tier pills together: a cheaper starter plan with a transaction fee often costs less at launch, while a higher monthly plan with no cut pays off once steady sales roll in.",
          "Most creators choose among three setups: hosted all-in-one tools like Teachable or Kajabi, self-hosted WordPress LMS plugins where you cover hosting and licenses, or pay-as-you-go checkouts built for affiliate sales and regional markets like Brazil, Europe, or India.",
        ],
      },
      {
        heading: "Card fees, sales tax, and regional payouts",
        paragraphs: [
          "Even when a platform takes no cut, payment processing still comes off every order. Check Extra on each card to see whether card fees are bundled or billed separately by your gateway, and watch for withdrawal or cross-border charges on regional checkouts.",
          "Sales tax is the other easy thing to miss. Only a handful of checkout platforms act as a merchant of record and file buyer VAT or sales tax for you; on most hosted builders and plugins, tax registration and filing stay your job.",
        ],
      },
    ],
  },
  "teaching-resources": {
    title: "Teaching Resource Fees for Worksheets & Lesson Plans",
    h1: "How much <mark>teaching resource</mark> sites take per worksheet",
    metaDescription:
      "Compare royalty splits, seller upgrade tiers, and card fees across worksheet and lesson-plan marketplaces before you upload.",
    intro:
      "Worksheet marketplaces trade teacher search traffic for steeper starter cuts, paid seller tiers, or rolling sales levels. Test your real $3 to $10 resource price in the cards below.",
    sections: [
      {
        heading: "Test your real worksheet price first",
        paragraphs: [
          "Most lesson plans and printable packets sell for a few dollars, not $100. Put your actual item price into the sale box on each card above to see how fixed cents charges under Extra eat into small orders.",
          "Bundling single worksheets into unit packs often protects more margin than switching stores whenever a checkout adds a flat per-order fee.",
        ],
      },
      {
        heading: "Seller tiers, exclusivity, and curriculum fit",
        paragraphs: [
          "On established teacher marketplaces like Teachers Pay Teachers and Tes Resources, your payout share is not always fixed at signup. Paid seller upgrades or rolling sales volume can shift what you keep, so hover over the tier pills above.",
          "Check exclusivity terms and paused signups too. Selling a file on only one store pays off only if that site brings almost all of your buyers, and curriculum demand varies heavily by country.",
        ],
      },
    ],
  },
  "event-tickets": {
    title: "Event & Workshop Ticket Fees: Flat vs. Percentage Cuts",
    h1: "Check <mark>event ticket</mark> fees before you open registration",
    metaDescription:
      "Compare per-ticket fees, percentage cuts, and card processing across event and workshop ticketing platforms to see what you really keep.",
    intro:
      "Ticketing platforms split between flat per-ticket charges, percentage cuts, and public event marketplaces. Enter your real ticket price in the cards below to see which model costs less.",
    sections: [
      {
        heading: "Flat ticket fees vs. percentage cuts",
        paragraphs: [
          "Your ticket price decides which fee model wins. Flat per-ticket charges feel heavy on a $10 meetup, while percentage cuts add up fast on a $200 workshop pass. Enter your real ticket price in the sale box above to compare both models side by side.",
          "Check Extra on each card too. Some platforms bundle card processing into one rate, while others charge their ticketing fee on top of Stripe or PayPal.",
        ],
      },
      {
        heading: "Who pays at checkout, and what about free events?",
        paragraphs: [
          "Most ticketing tools let you pass booking fees to attendees instead of absorbing them. That protects your payout, though steep checkout add-ons can hurt conversion on cheaper tickets, so look at the total price attendees see.",
          "Two final catches: not every platform makes free events free to run, and public event directories like Eventbrite help new attendees find you, while standalone checkout tools or self-hosted software keep things lean when you bring your own crowd.",
        ],
      },
    ],
  },
  "craft-patterns": {
    title: "Craft & Sewing Pattern Marketplace Fees Compared",
    h1: "What <mark>craft pattern</mark> marketplaces take from each download",
    metaDescription:
      "Compare seller cuts, card processing fees, and subscription pools across knitting, crochet, sewing, and digital craft marketplaces.",
    intro:
      "Pattern marketplaces range from knitting and crochet hubs to all-you-can-download craft file libraries. Check how single sales, card fees, and subscription pools affect small-ticket patterns.",
    sections: [
      {
        heading: "Pattern hubs vs. subscription craft libraries",
        paragraphs: [
          "Craft marketplaces split into two very different camps. Knitting and crochet hubs like Ravelry and Ribblr center on individual pattern sales, while big digital craft stores like Creative Fabrica mix single purchases with unlimited-download subscription libraries.",
          "Subscription pools can get your files in front of more crafters, but per-download pay is smaller and the payout formula is often private.",
        ],
      },
      {
        heading: "Small ticket prices and gated fee pages",
        paragraphs: [
          "Most patterns sell for under $10, so test your real price in the sale box above. Fixed card charges under Extra take a much larger bite out of a $5 PDF than a high-ticket download.",
          "This niche also has more login-gated or outdated fee charts than most. Confirm current payout rules inside a seller account before uploading your whole catalog.",
        ],
      },
    ],
  },
  communities: {
    title: "Paid Community Platform Fees: Plans vs. Member Cuts",
    h1: "Compare <mark>paid community</mark> fees before you launch",
    metaDescription:
      "Compare monthly plans, recurring member cuts, and card processing across community hosts, membership plugins, and chat paywalls.",
    intro:
      "Paid community platforms range from creator memberships to hosted spaces, website plugins, and Discord or Telegram paywalls. Check both the plan price and the cut on every renewal.",
    sections: [
      {
        heading: "Percentage cuts feel small until you grow",
        paragraphs: [
          "With recurring memberships, you pay the platform cut every month a member stays. Starting on a revenue-share creator site makes sense while testing an idea with a small group, whereas flat-plan community hosts or WordPress plugins usually win once steady monthly revenue builds up.",
          "Test your real monthly tier price in the sale box above. Low $5 or $10 memberships lose a far bigger slice to fixed card fees under Extra than high-ticket coaching groups do.",
        ],
      },
      {
        heading: "Payment ownership, app stores, and scaling traps",
        paragraphs: [
          "Whether you pick a creator hub like Patreon, a hosted space like Circle, or a chat paywall for Discord and Telegram, check who controls billing before you grow. Tools tied to your own Stripe account let you switch later without forcing members to re-enter cards.",
          "Watch Start, Extra, and each platform's plan limits too. Member caps, mobile app-store cuts on iOS and Android, plugin renewal jumps, and refund holds can easily outweigh the base fee.",
        ],
      },
    ],
  },
  "fan-subscriptions": {
    title: "Fan Subscription Fees: What Creators Actually Take Home",
    h1: "How much <mark>fan subscription</mark> platforms keep from creators",
    metaDescription:
      "Compare creator cuts, payment processing, and payout fees across fan subscription sites and regional fan clubs before picking a platform.",
    intro:
      "Fan subscription sites often advertise similar headline cuts, so the real gap hides in processing charges, payout rules, and regional limits. Check Extra and the tier notes on each card below.",
    sections: [
      {
        heading: "Why similar headline cuts pay out differently",
        paragraphs: [
          "Across big fan platforms like OnlyFans and Fansly, the main commission number only tells half the story. Check the Extra column closely: some sites fold high-risk card processing into their cut, while others stack card surcharges, payout transfer fees, or buyer fees on top.",
          "Different income streams can carry different splits too. Monthly subscriptions, paid messages, custom clips, and tips may sit on separate tiers, so click the tier pills and hover over the notes above to see what each rate covers.",
        ],
      },
      {
        heading: "Payout friction, regional clubs, and content rules",
        paragraphs: [
          "Check cashout rules before you build a fanbase on one site. Minimum payout balances, required post counts before your first withdrawal, and steep cross-border bank fees can hold up smaller earnings, especially on Japanese fan-club sites like pixiv FANBOX and Fantia if you live overseas.",
          "Content policies and verification narrow your shortlist fast too. Some sites allow adult content with strict ID checks while others stay strictly safe-for-work, so match the platform's rules and audience to what you actually post.",
        ],
      },
    ],
  },
  newsletters: {
    title: "Paid Newsletter Fees: Revenue Share vs. Flat Plans",
    h1: "Pick a <mark>paid newsletter</mark> host without overpaying in fees",
    metaDescription:
      "Compare revenue-share newsletter hosts, flat subscriber plans, and reader-pool writing platforms to see how much of each paid reader you keep.",
    intro:
      "Paid writing platforms fall into three camps: revenue-share newsletter hosts, flat subscriber plans, and engagement-based reader pools. Compare what comes off each subscription alongside your list size.",
    sections: [
      {
        heading: "Revenue share vs. paying by list size",
        paragraphs: [
          "Newsletter hosts make you choose between splitting paid subscriptions or paying a monthly bill tied to your list size. Revenue-share hosts like Substack scale directly with paying readers, while subscriber-tiered tools like beehiiv and Ghost usually leave more in your pocket once paid conversions grow.",
          "Check your free-to-paid ratio before picking a list-priced plan. If you carry a huge free list and only a few paying readers, paying monthly for total contacts can cost more than a percentage cut.",
        ],
      },
      {
        heading: "Small renewals and engagement pools",
        paragraphs: [
          "Most newsletters charge around $5 to $10 a month, so plug your real tier price into the sale box above. Fixed card fees under Extra take a noticeable bite out of small monthly charges, which is why annual plans save writers real money.",
          "Platforms like Medium work differently altogether: readers pay the platform, and your payout comes from an engagement pool instead of a price you set. You skip billing work, though you give up pricing control and direct ownership of your email list.",
        ],
      },
    ],
  },
  "video-creators": {
    title: "Video & Livestream Creator Payouts: Platform Splits",
    h1: "What <mark>video & livestream</mark> platforms actually pay creators",
    metaDescription:
      "Compare ad revenue splits, livestream subscription cuts, short-form pools, and hidden deductions across video and streaming platforms.",
    intro:
      "Video and streaming payouts rarely come from one flat rate. Compare published ad and subscription splits alongside variable view pools, eligibility gates, and payout deductions.",
    sections: [
      {
        heading: "Same platform, very different payout rules",
        paragraphs: [
          "A single video platform often runs three or four monetization programs at once. Long-form ads, short-form pools, paid channel subscriptions, and live virtual gifts rarely share the same split, so click the tier pills and hover notes above to check the exact stream you plan to rely on.",
          "Separate clear revenue shares from black-box reward funds. Platforms like YouTube and Twitch publish core ad or subscription splits, while short-form social feeds pay variable performance rewards tied to views, watch time, and viewer location with no fixed percentage.",
        ],
      },
      {
        heading: "Eligibility gates, app-store cuts, and cross-border taxes",
        paragraphs: [
          "Most creator programs do not pay from day one. Hitting partner thresholds, keeping monthly point streaks for higher tiers, or signing agency contracts on regional live-streaming apps often matters more than the headline split.",
          "Check the Extra column before estimating your take-home pay. Mobile app-store cuts on in-app subscriptions and gifts, withdrawal charges, and tax withholding on foreign creators can shrink the pot before your share is even calculated.",
        ],
      },
    ],
  },
  "video-sales": {
    title: "Video Sales & Streaming Fees: Plans vs Revenue Share",
    h1: "Compare <mark>video sales & rental</mark> platform fees",
    metaDescription:
      "Compare revenue shares, monthly hosting plans, and app-store fees across video subscription, rental, and pay-per-view platforms.",
    intro:
      "Compare what video hosting and streaming platforms take from your rentals, downloads, and memberships. Check monthly plan costs and extra fees alongside the headline cut.",
    sections: [
      {
        heading: "Monthly plans vs taking a cut",
        paragraphs: [
          "Video is expensive to host and stream, so platforms split into two camps. Some take a cut of every rental or subscription so you can start cheap, while white-label tools charge steep monthly plans or software licenses so you keep more per buyer.",
          "Try your real rental or monthly price in the sale box above, then weigh what you keep against the Start cost. Early on, sharing a slice of each sale usually beats paying a heavy monthly bill before you have steady subscribers.",
        ],
      },
      {
        heading: "Hidden catches in video monetization",
        paragraphs: [
          "Look closely at Extra and the tier hover notes before uploading your library. Branded mobile or TV apps usually route purchases through app-store commissions instead of standard card fees, and some starter plans charge extra just to turn on a paywall.",
          "Also check active status and published checkout terms. Moving paying video subscribers to another host later is painful, so verify that up front.",
        ],
      },
    ],
  },
  podcasts: {
    title: "Podcast Monetization Fees: Subscriptions, Ads & Hosts",
    h1: "See what <mark>podcast platforms</mark> take from your show",
    metaDescription:
      "Compare podcast subscription cuts, ad-revenue splits, private feed tools, and card fees before picking where to monetize your show.",
    intro:
      "Compare what podcast apps, private feed tools, and ad-supported hosts take from your listeners and sponsors. Watch how subscription fees, ad splits, and monthly plans work differently.",
    sections: [
      {
        heading: "Subscriptions, private feeds, and ads do not price the same",
        paragraphs: [
          "A high percentage on one card and a low one on another rarely mean the same thing here. Podcast platforms mix three very different models: native app subscriptions, private RSS feed tools, and built-in ad networks.",
          "Apps like Apple Podcasts and Spotify let listeners subscribe without leaving the player they already use. Private feed tools work across most podcast apps and usually rely on a monthly plan or per-subscriber charge instead of a big cut. Ad networks keep a far larger share because they bring sponsors and insert ads for you.",
        ],
      },
      {
        heading: "What to check before locking in your show",
        paragraphs: [
          "Type your real monthly tier price into the sale box above. Most paid shows charge a small monthly amount, where fixed card-processing cents and withdrawal charges under Extra take a much bigger bite than they would on a pricey product.",
          "Hover the tier buttons and check the Start line too. Some hosts require a paid plan to earn ad share, expect you to bring your own checkout, or hold ad payouts for weeks after month end.",
        ],
      },
    ],
  },
  tips: {
    title: "Creator Tip Jar Fees: What You Keep on Small Tips",
    h1: "See what <mark>tip & creator support</mark> tools really take",
    metaDescription:
      "Compare creator tip jars, livestream donation tools, and open-source sponsor platforms. Spot card fees, payout charges, and regional options.",
    intro:
      "Compare what tip jars, livestream donation pages, and sponsor tools keep from one-time tips and monthly support. Test small amounts, since flat processing fees hit tips hard.",
    sections: [
      {
        heading: "Why $5 tips look nothing like $100 sales",
        paragraphs: [
          "Change the sale box on the cards above to what fans actually send you, like $3 or $5. On small tips, a fixed per-transaction card fee under Extra can cost more than the platform's own cut, even when the headline rate looks tiny.",
          "Check whether supporters can cover processing fees at checkout, and pay attention to how money reaches you. Direct tools send tips straight into your own PayPal, Stripe, or bank account, while hosted balances sometimes add withdrawal, cross-border, or inactivity charges.",
        ],
      },
      {
        heading: "Match the tool to where your fans pay",
        paragraphs: [
          "A global tip page is not always the best pick if your audience lives in one region. Fans in markets like India or Southeast Asia often drop off at a credit-card form, so local tools supporting instant bank transfers or mobile wallets can earn more than a cheaper global option.",
          "Watch the rules on donation and sponsor platforms too. Some open-source and community tools forbid promising perks for donations, or hold funds through a fiscal host instead of paying a personal account directly.",
        ],
      },
    ],
  },
  coaching: {
    title: "Coaching & Paid Call Fees: Marketplaces vs Booking Tools",
    h1: "Compare <mark>coaching & consultation</mark> platform fees",
    metaDescription:
      "Compare mentoring marketplaces, paid booking calendars, and creator storefronts. See when paying for client discovery beats a flat monthly tool.",
    intro:
      "Compare expert marketplaces with simple paid booking links and creator storefronts. Decide whether you need help finding clients or just a clean way to charge people you already know.",
    sections: [
      {
        heading: "Paying for leads vs booking your own clients",
        paragraphs: [
          "This category splits cleanly down the middle. Expert marketplaces like MentorCruise and Clarity put your profile in front of people actively shopping for advice, taking a cut of each call or retainer in return. Booking calendars bring zero traffic, so they mostly charge a plan fee plus card processing instead of a big commission.",
          "Before picking a marketplace, hover the tier buttons on the cards above. Several platforms drop their cut when a client books through your personal link, or cap fees on high-priced monthly plans.",
        ],
      },
      {
        heading: "Test your real session price",
        paragraphs: [
          "Type your actual call or package rate into the sale box. Giving up a percentage on an occasional intro call is painless, but once you sell regular sessions or high-ticket retainers, a flat monthly booking tool usually leaves you with far more cash.",
          "Check the Start and Extra lines carefully. Some tools require a paid plan just to turn bookings on, add higher cross-border processing charges, or bundle coaching inside a larger storefront that only pays off if you also sell courses or downloads.",
        ],
      },
    ],
  },
  "freelance-services": {
    title: "Freelance Marketplace Fees: Cuts, Tiers & Payout Holds",
    h1: "See what <mark>freelance marketplaces</mark> take from each job",
    metaDescription:
      "Compare seller cuts, repeat-client tiers, buyer fees, and payout holds across general gig sites, art commission hubs, and music marketplaces.",
    intro:
      "Compare what freelance boards, art commission hubs, and direct client tools take from your projects. Look past the headline cut for repeat-client tiers, buyer fees, and payout holds.",
    sections: [
      {
        heading: "General boards, niche hubs, and your own clients",
        paragraphs: [
          "Not every platform above works the same way. General marketplaces like Fiverr and Upwork trade a steeper seller cut for steady buyer search traffic, while niche hubs for illustrators, designers, or session musicians focus on one craft with tighter project rules or approval steps.",
          "If you already find clients through social media or referrals, look closely at tools that shift the fee onto the buyer or charge a flat membership instead. Just keep in mind that a steep buyer-side fee still affects what clients are willing to pay you.",
        ],
      },
      {
        heading: "Hidden costs beyond the headline rate",
        paragraphs: [
          "Hover the tier buttons before judging any marketplace. Several platforms lower their cut once you pass a billing milestone with the same client, which makes a big difference if you rely on repeat retainers rather than one-off gigs.",
          "Check Start, Extra, and payout terms for cash-flow traps too. Paying to bid on jobs, waiting out clearance holds on new accounts, and losing extra points on international withdrawals can eat into your rate fast. Test your typical project size in the sale box to see what stays after the platform cut.",
        ],
      },
    ],
  },
  crowdfunding: {
    title: "Crowdfunding Fees Compared: Rules, Cuts & Card Costs",
    h1: "Compare <mark>crowdfunding fees</mark> before you launch",
    metaDescription:
      "Compare crowdfunding cuts, card fees, all-or-nothing rules, and regional limits across major and indie platforms before launching your project.",
    intro:
      "Compare what crowdfunding sites take from your campaign alongside their funding rules and payment charges. Check regional eligibility and per-pledge processing costs before planning your budget.",
    sections: [
      {
        heading: "Funding rules matter as much as the cut",
        paragraphs: [
          "Headline rates cluster closely across crowdfunding sites, so check how payouts trigger first. All-or-nothing platforms like Kickstarter only charge backers if you hit your goal, saving you from trying to ship rewards on half a budget. Flexible models pay out even if you fall short, though some charge more when you miss.",
          "Weigh built-in discovery against fee savings too. Major sites bring repeat backers who browse new launches, while smaller platforms rely mostly on your own crowd.",
        ],
      },
      {
        heading: "Test average pledge size, not your whole goal",
        paragraphs: [
          "Enter your expected average pledge in the sale box rather than your full campaign target. Fixed card-processing cents under Extra hit every single backer, so hundreds of small pledges lose a bigger slice than a few large tiers.",
          "Check local eligibility and tax rules before launching too. Several regional platforms require a local bank account, address, or registered entity.",
        ],
      },
    ],
  },
  "ai-creations": {
    title: "Selling AI Prompts & Bots: Platform Fees Compared",
    h1: "Compare fees for selling <mark>AI prompts & bots</mark>",
    metaDescription:
      "Compare prompt marketplaces, paid AI bot builders, and creator pools. See how model usage costs and pricing rules change what you keep.",
    intro:
      "Compare marketplaces for selling prompts with platforms for paid AI bots, agents, and creator pools. Look closely at model usage costs and pricing controls, not just the platform cut.",
    sections: [
      {
        heading: "Three different ways AI platforms pay",
        paragraphs: [
          "This small category mixes three models that do not compare one-to-one. Prompt marketplaces take a cut per sale, hosted bot builders let you charge per run or subscription, and creator programs pay out of a shared monthly pool after approval.",
          "Hover the tier buttons on each option to see how rates split. Bringing your own buyers can drop marketplace fees, while pool payouts shift from month to month.",
        ],
      },
      {
        heading: "Model usage costs can beat the platform fee",
        paragraphs: [
          "For live AI tools and bots, the headline cut is only half the cost. Look at Start and Extra to see whether API usage is covered, passed through at cost, or billed separately via credits on top of a monthly plan.",
          "A few heavy users on a pricey model can wipe out a flat subscription, so factor model usage into your pricing early.",
        ],
      },
    ],
  },
  "merch-and-print-on-demand": {
    title: "Merch & Print-on-Demand Fees: Fulfillers vs Marketplaces",
    h1: "Compare <mark>merch & print-on-demand</mark> cuts and margins",
    metaDescription:
      "Compare POD fulfillment providers, creator merch shops, and art marketplaces. See how base costs, royalties, and discounts affect profit.",
    intro:
      "Compare print-on-demand fulfillers, creator merch shops, and design marketplaces side by side. Production costs, shipping, and promo discounts shape your profit far more than a single percentage.",
    sections: [
      {
        heading: "Fulfillers, creator shops, and marketplaces work differently",
        paragraphs: [
          "A single fee percentage rarely tells the full story with physical merch. Fulfillment partners like Printful connect to your own store and bill a base product price plus shipping, leaving you to set the markup and pay your store's card fees separately.",
          "Hosted creator shops give you a ready-made storefront for your own fans, while marketplaces like Redbubble bring organic shoppers in exchange for fixed per-item payouts, stricter account tiers, or heavier cuts.",
        ],
      },
      {
        heading: "Margin traps to spot before you upload designs",
        paragraphs: [
          "Many cards above list a base cost or fixed payout instead of a percentage because your profit depends on the exact item and the retail price you pick. Check Start to see whether paid plans bring lower production costs once your monthly order volume grows.",
          "Check Extra and each platform's seller terms for quiet margin killers. Sitewide sales can shrink your royalty, extra print areas add per-item charges, and a few curated marketplaces pause new artist applications or change payout rules, so verify terms before uploading a big catalog.",
        ],
      },
    ],
  },
  payments: {
    title: "Payment Processor & Link Fees: Domestic vs Global Rates",
    h1: "Compare <mark>payment processor & link</mark> fees worldwide",
    metaDescription:
      "Compare domestic card rates, international surcharges, FX costs, and payout rules across global and regional payment gateways.",
    intro:
      "Compare card rates, international surcharges, and payout rules across global and regional payment gateways. Check country support and local payment methods before picking the lowest rate.",
    sections: [
      {
        heading: "Pick for your country and buyers first",
        paragraphs: [
          "Do not sort this page by the lowest rate and grab the top card. Most payment gateways only onboard businesses registered in specific countries, and domestic rates on the cards above apply to that processor's home market.",
          "Match the gateway to how your customers actually pay too. Offering local wallets or instant bank transfers in regions like India, Europe, Africa, or Southeast Asia can boost checkout conversions and often costs less than running an international credit card.",
        ],
      },
      {
        heading: "Watch cross-border fees, settlement speed, and minimums",
        paragraphs: [
          "If you sell across borders, hover the tier buttons and check Extra closely. A gateway with a low domestic rate can get pricey fast once international card markups and currency conversion spreads stack on top.",
          "Test your average order size in the sale box so you see how fixed per-transaction amounts affect small payments. Also check Extra and each processor's settlement rules for hidden catches: some charge extra for faster payouts, cap transaction sizes, or apply monthly minimums to low-volume accounts.",
        ],
      },
    ],
  },
};
