import type { BadgeTone } from "@/components/ui/results";

export type LicenseSectionId =
  | "permissive"
  | "weak-copyleft"
  | "strong-copyleft"
  | "source-available"
  | "cc-content"
  | "patterns";

export type LicenseSection = {
  id: LicenseSectionId;
  title: string;
  intro: string;
};

export type LicenseRule = {
  tone: BadgeTone;
  text: string;
};

export type LicenseEntry = {
  id: string;
  name: string;
  shortName: string;
  section: LicenseSectionId;
  spdx: string | null;
  tag: {
    label: string;
    tone: BadgeTone;
  };
  selfHost: LicenseRule;
  companyUse: LicenseRule;
  service: LicenseRule;
  shareChanges: LicenseRule;
  description: string;
  officialUrl: string | null;
  officialLinkLabel?: string;
  aliases: readonly string[];
};

export const licenseSections: readonly LicenseSection[] = [
  {
    id: "permissive",
    title: "Permissive & public domain",
    intro:
      "The fewest rules. Use, modify, or sell the software with almost no strings attached, and keep your own changes private if you want.",
  },
  {
    id: "weak-copyleft",
    title: "Weak copyleft",
    intro:
      "Share-back rules apply only to the licensed files or library itself. If you edit and distribute those files, share those edits; the rest of your app can stay private.",
  },
  {
    id: "strong-copyleft",
    title: "Strong & network copyleft",
    intro:
      "If you ship a modified version, the whole app must stay open source too. GPL triggers when you distribute copies; AGPL also triggers when users access your edited app over a network.",
  },
  {
    id: "source-available",
    title: "Source-available & restricted",
    intro:
      "You can read the code and usually self-host it for yourself, but it is not full open source. Most of these restrict paid hosting, competing products, or commercial use.",
  },
  {
    id: "cc-content",
    title: "Content & docs",
    intro:
      "Licenses made for guides, wikis, icons, and media rather than app code. When you spot one on a repo, check whether it covers only the docs or the whole project.",
  },
  {
    id: "patterns",
    title: "Licensing patterns",
    intro:
      "Common real-world setups you will see on GitHub repos that mix two licenses or split free and paid features, instead of using a single license file.",
  },
];

export const softwareLicenses: readonly LicenseEntry[] = [
  // --- Permissive & public domain (9) ---
  {
    id: "mit",
    name: "MIT License",
    shortName: "MIT",
    section: "permissive",
    spdx: "MIT",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no conditions" },
    companyUse: { tone: "success", text: "Free commercially, internal or client" },
    service: { tone: "success", text: "Allowed, even as a closed SaaS" },
    shareChanges: { tone: "success", text: "Not required, keep the notice on copies" },
    description:
      "The easiest default on both sides. Self-hosters face zero traps, and creators pick MIT when wide adoption matters more than blocking hosted clones.",
    officialUrl: "https://opensource.org/license/mit",
    aliases: ["MIT", "MIT License", "MIT Expat"],
  },
  {
    id: "apache-2-0",
    name: "Apache License 2.0",
    shortName: "Apache-2.0",
    section: "permissive",
    spdx: "Apache-2.0",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no conditions" },
    companyUse: { tone: "success", text: "Free commercially with patent protection" },
    service: { tone: "success", text: "Allowed, even as a closed SaaS" },
    shareChanges: { tone: "success", text: "Not required, keep NOTICE file and note edits" },
    description:
      "Feels just like MIT when self-hosting, plus an explicit patent grant. Creators choose it for infrastructure tools and apps companies want to trust.",
    officialUrl: "https://www.apache.org/licenses/LICENSE-2.0",
    aliases: ["Apache-2.0", "Apache 2.0", "Apache License 2.0"],
  },
  {
    id: "bsd-2-clause",
    name: "BSD 2-Clause License",
    shortName: "BSD-2-Clause",
    section: "permissive",
    spdx: "BSD-2-Clause",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no conditions" },
    companyUse: { tone: "success", text: "Free commercially, internal or client" },
    service: { tone: "success", text: "Allowed, even as a closed SaaS" },
    shareChanges: { tone: "success", text: "Not required, keep copyright and disclaimer" },
    description:
      "Works like MIT in day-to-day self-hosting and commercial work. Creators pick it as a short, classic permissive option without extra clauses.",
    officialUrl: "https://opensource.org/license/bsd-2-clause",
    aliases: ["BSD-2-Clause", "BSD 2-Clause", "FreeBSD"],
  },
  {
    id: "bsd-3-clause",
    name: "BSD 3-Clause License",
    shortName: "BSD-3-Clause",
    section: "permissive",
    spdx: "BSD-3-Clause",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no conditions" },
    companyUse: { tone: "success", text: "Free commercially, no implied endorsement" },
    service: { tone: "success", text: "Allowed, cannot market with author's name" },
    shareChanges: { tone: "success", text: "Not required, keep notice and name clause" },
    description:
      "Same permissive freedom as BSD 2-Clause, plus one extra line: nobody can use the author's name to promote their fork or product without asking.",
    officialUrl: "https://opensource.org/license/bsd-3-clause",
    aliases: ["BSD-3-Clause", "BSD 3-Clause", "New BSD", "Modified BSD"],
  },
  {
    id: "isc",
    name: "ISC License",
    shortName: "ISC",
    section: "permissive",
    spdx: "ISC",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no conditions" },
    companyUse: { tone: "success", text: "Free commercially, internal or client" },
    service: { tone: "success", text: "Allowed, even as a closed SaaS" },
    shareChanges: { tone: "success", text: "Not required, keep notice on copies" },
    description:
      "A stripped-down cousin of MIT with the same practical freedom. Fine to run anywhere, though creators often pick MIT or Apache-2.0 for faster legal review.",
    officialUrl: "https://opensource.org/license/isc-license-txt",
    aliases: ["ISC", "ISC License"],
  },
  {
    id: "zlib",
    name: "zlib License",
    shortName: "Zlib",
    section: "permissive",
    spdx: "Zlib",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no conditions" },
    companyUse: { tone: "success", text: "Free commercially, even inside closed apps" },
    service: { tone: "success", text: "Allowed, no hosting restrictions" },
    shareChanges: { tone: "success", text: "Not required, mark altered source clearly" },
    description:
      "Usually sits on libraries under an app rather than the app itself. Free to use and embed, as long as you mark edited versions and do not claim you wrote the original.",
    officialUrl: "https://opensource.org/license/zlib",
    aliases: ["Zlib", "zlib", "Libpng"],
  },
  {
    id: "unlicense",
    name: "The Unlicense",
    shortName: "Unlicense",
    section: "permissive",
    spdx: "Unlicense",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no strings attached" },
    companyUse: { tone: "success", text: "Free commercially where public domain applies" },
    service: { tone: "success", text: "Allowed, no restrictions" },
    shareChanges: { tone: "success", text: "Not required, no notice required" },
    description:
      "Hands code straight to the public domain with a fallback grant. Self-hosters have nothing to worry about, though creators aiming at enterprise teams usually prefer MIT.",
    officialUrl: "https://unlicense.org/",
    aliases: ["Unlicense", "The Unlicense"],
  },
  {
    id: "cc0-1-0",
    name: "CC0 1.0 Universal",
    shortName: "CC0-1.0",
    section: "permissive",
    spdx: "CC0-1.0",
    tag: { label: "Public domain", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no attribution needed" },
    companyUse: { tone: "success", text: "Free commercially, watch patent silence" },
    service: { tone: "success", text: "Allowed, trademarks stay separate" },
    shareChanges: { tone: "success", text: "Not required, waives copyright globally" },
    description:
      "Great for datasets, configs, and docs where you want zero attribution friction. For app source code, creators usually prefer MIT or Apache-2.0 since CC0 skips patents.",
    officialUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    aliases: ["CC0-1.0", "CC0", "CC0 1.0"],
  },
  {
    id: "wtfpl",
    name: "WTFPL",
    shortName: "WTFPL",
    section: "permissive",
    spdx: "WTFPL",
    tag: { label: "Not OSI", tone: "neutral" },
    selfHost: { tone: "success", text: "Free at home, do anything" },
    companyUse: { tone: "warning", text: "Permitted, some legal teams reject it" },
    service: { tone: "success", text: "Allowed, no conditions" },
    shareChanges: { tone: "success", text: "Not required, includes no warranty disclaimer" },
    description:
      "An informal do-what-you-want text that is completely fine in a home lab. Creators should skip it and use MIT instead so company legal teams do not block the app.",
    officialUrl: "https://spdx.org/licenses/WTFPL.html",
    aliases: ["WTFPL"],
  },

  // --- Weak copyleft (4) ---
  {
    id: "mpl-2-0",
    name: "Mozilla Public License 2.0",
    shortName: "MPL-2.0",
    section: "weak-copyleft",
    spdx: "MPL-2.0",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no source trigger" },
    companyUse: { tone: "success", text: "Free internally, combines with private code" },
    service: { tone: "success", text: "Allowed, hosting does not trigger sharing" },
    shareChanges: { tone: "warning", text: "Share edited MPL files if you distribute" },
    description:
      "The practical middle ground between MIT and GPL. Self-hosters run it freely, and creators get fixes to their files shared back without forcing whole products open.",
    officialUrl: "https://www.mozilla.org/en-US/MPL/2.0/",
    aliases: ["MPL-2.0", "MPL 2.0", "Mozilla Public License 2.0"],
  },
  {
    id: "lgpl-2-1",
    name: "GNU Lesser GPL 2.1",
    shortName: "LGPL-2.1",
    section: "weak-copyleft",
    spdx: "LGPL-2.1-only / -or-later",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no source trigger" },
    companyUse: { tone: "success", text: "Free internally, linkable from closed apps" },
    service: { tone: "success", text: "Allowed, hosting alone does not trigger it" },
    shareChanges: { tone: "warning", text: "Share library edits when shipping packages" },
    description:
      "Built for shared libraries rather than full apps. Operators can run it without drama, while builders who ship modified LGPL libraries must share those library changes.",
    officialUrl: "https://www.gnu.org/licenses/old-licenses/lgpl-2.1.html",
    aliases: [
      "LGPL-2.1",
      "LGPL 2.1",
      "LGPLv2.1",
      "LGPL-2.1-only",
      "LGPL-2.1-or-later",
      "GNU Lesser General Public License v2.1",
    ],
  },
  {
    id: "lgpl-3-0",
    name: "GNU Lesser GPL 3.0",
    shortName: "LGPL-3.0",
    section: "weak-copyleft",
    spdx: "LGPL-3.0-only / -or-later",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no source trigger" },
    companyUse: { tone: "success", text: "Free internally with GPL-3 patent terms" },
    service: { tone: "success", text: "Allowed, hosting alone does not trigger it" },
    shareChanges: { tone: "warning", text: "Share library edits when shipping packages" },
    description:
      "The updated version of LGPL with clearer patent terms. Same easy experience for self-hosters, and a good pick for creators shipping open SDKs or libraries.",
    officialUrl: "https://www.gnu.org/licenses/lgpl-3.0.html",
    aliases: [
      "LGPL-3.0",
      "LGPL 3.0",
      "LGPLv3",
      "LGPL-3.0-only",
      "LGPL-3.0-or-later",
      "GNU Lesser General Public License v3.0",
    ],
  },
  {
    id: "epl-2-0",
    name: "Eclipse Public License 2.0",
    shortName: "EPL-2.0",
    section: "weak-copyleft",
    spdx: "EPL-2.0",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, no source trigger" },
    companyUse: { tone: "success", text: "Free commercially, modular copyleft" },
    service: { tone: "success", text: "Allowed, hosting does not trigger sharing" },
    shareChanges: { tone: "warning", text: "Share modified EPL modules on distribution" },
    description:
      "Common in Java and enterprise tooling ecosystems. Self-hosters treat it like MPL, while creators outside the Java world usually find MPL-2.0 easier for contributors.",
    officialUrl: "https://www.eclipse.org/legal/epl-2.0/",
    aliases: [
      "EPL-2.0",
      "EPL 2.0",
      "EPL-1.0",
      "Eclipse Public License",
      "Eclipse Public License 2.0",
    ],
  },

  // --- Strong & network copyleft (5) ---
  {
    id: "gpl-2-0",
    name: "GNU GPL 2.0",
    shortName: "GPL-2.0",
    section: "strong-copyleft",
    spdx: "GPL-2.0-only / -or-later",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, private edits stay private" },
    companyUse: { tone: "success", text: "Free internally, triggers only on shipping" },
    service: { tone: "success", text: "Allowed, network hosting alone is not distribution" },
    shareChanges: { tone: "warning", text: "Must share full GPL-2.0 source if distributed" },
    description:
      "Keeps distributed versions open without blocking commercial or internal use. Creators who want to stop closed hosted SaaS clones usually pick AGPL-3.0 instead.",
    officialUrl: "https://www.gnu.org/licenses/old-licenses/gpl-2.0.html",
    aliases: [
      "GPL-2.0",
      "GPL 2.0",
      "GPLv2",
      "GPL-2.0-only",
      "GPL-2.0-or-later",
      "GNU General Public License v2.0",
    ],
  },
  {
    id: "gpl-3-0",
    name: "GNU GPL 3.0",
    shortName: "GPL-3.0",
    section: "strong-copyleft",
    spdx: "GPL-3.0-only / -or-later",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home, private edits stay private" },
    companyUse: { tone: "success", text: "Free internally with explicit patent grant" },
    service: { tone: "success", text: "Allowed, network hosting does not trigger it" },
    shareChanges: { tone: "warning", text: "Must share full GPL-3.0 source if distributed" },
    description:
      "Strong copyleft with modern patent protection. Running upstream Docker images at home or work is effortless, and creators pick it when distributed forks must stay open.",
    officialUrl: "https://www.gnu.org/licenses/gpl-3.0.html",
    aliases: [
      "GPL-3.0",
      "GPL 3.0",
      "GPLv3",
      "GPL-3.0-only",
      "GPL-3.0-or-later",
      "GNU General Public License v3.0",
      "GNU General Public License v3.0 or later",
    ],
  },
  {
    id: "agpl-3-0",
    name: "GNU AGPL 3.0",
    shortName: "AGPL-3.0",
    section: "strong-copyleft",
    spdx: "AGPL-3.0-only / -or-later",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home (unmodified or solo edits)" },
    companyUse: { tone: "success", text: "Free internally when unmodified" },
    service: { tone: "warning", text: "Allowed, must open modified code" },
    shareChanges: { tone: "warning", text: "Required if modified and served on a network" },
    description:
      "The go-to open-source license for self-hosted web apps. Running it stock has zero catch, and creators pick it to keep hosted SaaS clones from hiding their changes.",
    officialUrl: "https://www.gnu.org/licenses/agpl-3.0.html",
    aliases: [
      "AGPL-3.0",
      "AGPL 3.0",
      "AGPLv3",
      "AGPL-3.0-only",
      "AGPL-3.0-or-later",
      "GNU Affero General Public License v3.0",
      "GNU Affero General Public License v3.0 or later",
    ],
  },
  {
    id: "eupl-1-2",
    name: "EUPL 1.2",
    shortName: "EUPL-1.2",
    section: "strong-copyleft",
    spdx: "EUPL-1.2",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home or homelab" },
    companyUse: { tone: "success", text: "Free internally, commercial use allowed" },
    service: { tone: "warning", text: "Allowed, includes remote access trigger" },
    shareChanges: { tone: "warning", text: "Must share source on distribution or SaaS" },
    description:
      "The European Union's copyleft license with a network trigger similar to AGPL. Fine for personal or internal installs, though global creators usually stick with AGPL-3.0.",
    officialUrl: "https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12",
    aliases: ["EUPL-1.2", "EUPL 1.2", "European Union Public Licence"],
  },
  {
    id: "osl-3-0",
    name: "Open Software License 3.0",
    shortName: "OSL-3.0",
    section: "strong-copyleft",
    spdx: "OSL-3.0",
    tag: { label: "OSI", tone: "success" },
    selfHost: { tone: "success", text: "Free at home or homelab" },
    companyUse: { tone: "success", text: "Free internally when unmodified" },
    service: { tone: "warning", text: "Allowed, external hosting triggers source" },
    shareChanges: { tone: "warning", text: "Must share source on external deployment" },
    description:
      "An older OSI network-copyleft license with strict patent and deployment rules. Safe to run privately, while creators almost always prefer AGPL-3.0 for wider familiarity.",
    officialUrl: "https://opensource.org/license/osl-3-0-php",
    aliases: ["OSL-3.0", "OSL 3.0", "Open Software License 3.0"],
  },

  // --- Source-available & restricted (9) ---
  {
    id: "sspl-1-0",
    name: "Server Side Public License 1.0",
    shortName: "SSPL-1.0",
    section: "source-available",
    spdx: "SSPL-1.0",
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "success", text: "Free to self-host for yourself" },
    companyUse: { tone: "success", text: "Free internally, check company OSS policy" },
    service: { tone: "warning", text: "Allowed only if you open the full service stack" },
    shareChanges: { tone: "warning", text: "Service hosting demands releasing host tooling" },
    description:
      "Comfortable for running an app yourself, but practically blocks cloud resale by demanding your whole service stack. Creators trade OSI status for stronger cloud protection.",
    officialUrl: "https://www.mongodb.com/legal/licensing/server-side-public-license",
    aliases: ["SSPL-1.0", "SSPL", "Server Side Public License"],
  },
  {
    id: "elastic-license-2-0",
    name: "Elastic License 2.0",
    shortName: "Elastic-2.0",
    section: "source-available",
    spdx: "Elastic-2.0",
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "success", text: "Free for self-managed home installs" },
    companyUse: { tone: "success", text: "Free internally, keep license keys intact" },
    service: { tone: "danger", text: "Blocked, cannot offer as a managed service" },
    shareChanges: { tone: "warning", text: "Edits allowed, cannot bypass paid limits" },
    description:
      "Built for free self-managed use while outright banning third-party managed hosting. Self-hosters run it freely, and creators use it to stop cloud vendors reselling the app.",
    officialUrl: "https://www.elastic.co/licensing/elastic-license",
    aliases: ["Elastic License 2.0", "Elastic-2.0", "ELv2", "Elastic License"],
  },
  {
    id: "busl-1-1",
    name: "Business Source License 1.1",
    shortName: "BUSL-1.1",
    section: "source-available",
    spdx: "BUSL-1.1",
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "neutral", text: "Usually free, check the Additional Use Grant" },
    companyUse: { tone: "neutral", text: "Depends on each project's production grant" },
    service: { tone: "warning", text: "Usually blocked until the change date" },
    shareChanges: { tone: "warning", text: "Converts to an open license within 4 years at most" },
    description:
      "Every BSL project writes its own rules inside the Additional Use Grant. Always read that paragraph before running at work, and write it plainly if you use BSL for your app.",
    officialUrl: "https://mariadb.com/bsl-faq-mariadb/",
    officialLinkLabel: "BSL guidance",
    aliases: ["BSL", "BSL 1.1", "BUSL-1.1", "Business Source License"],
  },
  {
    id: "fsl",
    name: "Functional Source License",
    shortName: "FSL",
    section: "source-available",
    spdx: null,
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "success", text: "Free for personal and homelab use" },
    companyUse: { tone: "warning", text: "Allowed internally, no competing product" },
    service: { tone: "warning", text: "No competing SaaS during the 2-year window" },
    shareChanges: { tone: "warning", text: "Converts to MIT or Apache-2.0 after 2 years" },
    description:
      "A simpler, standard take on delayed open source (like FSL-1.1-MIT). Safe to self-host and modify internally, giving creators a clean 2-year buffer against direct clones.",
    officialUrl: "https://fsl.software/",
    officialLinkLabel: "FSL site",
    aliases: ["FSL", "FSL-1.1-MIT", "FSL-1.1-Apache-2.0", "Functional Source License"],
  },
  {
    id: "polyform-shield",
    name: "PolyForm Shield 1.0.0",
    shortName: "PolyForm Shield",
    section: "source-available",
    spdx: "PolyForm-Shield-1.0.0",
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "success", text: "Free for personal and homelab use" },
    companyUse: { tone: "warning", text: "Allowed internally, cannot compete directly" },
    service: { tone: "warning", text: "Blocked if the service competes with author" },
    shareChanges: { tone: "warning", text: "Edits allowed, no permanent conversion date" },
    description:
      "Permits normal personal and company use while blocking direct commercial competitors. Creators who pick it should define what counts as competition clearly in their README.",
    officialUrl: "https://polyformproject.org/licenses/shield/1.0.0",
    aliases: ["PolyForm Shield License 1.0.0", "PolyForm-Shield-1.0.0"],
  },
  {
    id: "sustainable-use",
    name: "Sustainable Use License",
    shortName: "Sustainable Use",
    section: "source-available",
    spdx: null,
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "success", text: "Free for personal and internal hosting" },
    companyUse: { tone: "success", text: "Free for internal business workflows" },
    service: { tone: "danger", text: "Blocked, cannot resell or host for outsiders" },
    shareChanges: { tone: "neutral", text: "Depends on vendor text, check each repo" },
    description:
      "Made famous by n8n: free to self-host for your own team, paid if you offer the tool to customers. Because wording varies by vendor, always read that specific project's license.",
    officialUrl: "https://github.com/n8n-io/n8n/blob/master/LICENSE.md",
    officialLinkLabel: "Example text",
    aliases: ["Sustainable Use License", "Sustainable Use License 1.0", "SUL"],
  },
  {
    id: "polyform-noncommercial",
    name: "PolyForm Noncommercial 1.0.0",
    shortName: "PolyForm NC",
    section: "source-available",
    spdx: "PolyForm-Noncommercial-1.0.0",
    tag: { label: "Source-available", tone: "warning" },
    selfHost: { tone: "success", text: "Free for personal non-commercial use" },
    companyUse: { tone: "danger", text: "Blocked, commercial teams need permission" },
    service: { tone: "danger", text: "Blocked, cannot use in paid services" },
    shareChanges: { tone: "warning", text: "Allowed only for non-commercial purposes" },
    description:
      "Fine in a home lab, off limits on company servers without a paid license. Creators pick it when hobbyists are welcome for free and businesses should pay.",
    officialUrl: "https://polyformproject.org/licenses/noncommercial/1.0.0",
    aliases: ["PolyForm Noncommercial 1.0.0", "PolyForm-Noncommercial-1.0.0"],
  },
  {
    id: "proprietary-eula",
    name: "Proprietary EULA",
    shortName: "Proprietary / EULA",
    section: "source-available",
    spdx: null,
    tag: { label: "Proprietary", tone: "danger" },
    selfHost: { tone: "neutral", text: "Depends on free tier in the vendor terms" },
    companyUse: { tone: "neutral", text: "Often requires paid seats or business tier" },
    service: { tone: "danger", text: "Usually blocked without a commercial deal" },
    shareChanges: { tone: "danger", text: "Not allowed, no right to fork or modify" },
    description:
      "Free to download does not mean open source. Self-hosters should check personal versus business limits early, and creators should spell out paid gates clearly up front.",
    officialUrl: null,
    aliases: [
      "Proprietary EULA",
      "Proprietary",
      "Proprietary software",
      "Commercial",
      "Custom",
      "Tdarr EULA",
      "Statamic License",
    ],
  },
  {
    id: "no-license-declared",
    name: "No license declared",
    shortName: "No license",
    section: "source-available",
    spdx: null,
    tag: { label: "All rights reserved", tone: "danger" },
    selfHost: { tone: "danger", text: "No legal grant, ask the author first" },
    companyUse: { tone: "danger", text: "Blocked by default copyright law" },
    service: { tone: "danger", text: "Not allowed without written permission" },
    shareChanges: { tone: "danger", text: "No right to fork, modify, or redistribute" },
    description:
      "A public GitHub repo with no LICENSE file is all rights reserved by default. If you build a self-hosted app, always add a LICENSE file or careful users will walk away.",
    officialUrl: "https://choosealicense.com/no-permission/",
    officialLinkLabel: "GitHub guide",
    aliases: [
      "No license file declared (all rights reserved by default)",
      "No license",
      "LicenseRef-No-License-Published",
      "No software license published (default copyright)",
      "No open-source license declared",
      "License not publicly specified",
    ],
  },

  // --- Content & docs (3) ---
  {
    id: "cc-by-4-0",
    name: "Creative Commons BY 4.0",
    shortName: "CC BY 4.0",
    section: "cc-content",
    spdx: "CC-BY-4.0",
    tag: { label: "Content", tone: "neutral" },
    selfHost: { tone: "success", text: "Free to use, credit the author" },
    companyUse: { tone: "success", text: "Free commercially with attribution" },
    service: { tone: "success", text: "Allowed with clear credit" },
    shareChanges: { tone: "success", text: "Not required, note if changes were made" },
    description:
      "Made for docs, icons, and datasets rather than backend code. Self-hosters should check if the app itself uses MIT or AGPL while CC BY only covers the docs.",
    officialUrl: "https://creativecommons.org/licenses/by/4.0/",
    aliases: ["CC-BY-4.0", "CC BY 4.0", "CC-BY"],
  },
  {
    id: "cc-by-sa-4-0",
    name: "Creative Commons BY-SA 4.0",
    shortName: "CC BY-SA 4.0",
    section: "cc-content",
    spdx: "CC-BY-SA-4.0",
    tag: { label: "Content", tone: "neutral" },
    selfHost: { tone: "success", text: "Free to host and read with credit" },
    companyUse: { tone: "success", text: "Free commercially with attribution" },
    service: { tone: "warning", text: "Allowed, public edits keep the same license" },
    shareChanges: { tone: "warning", text: "Shared adaptations must use CC BY-SA" },
    description:
      "The Wikipedia-style share-alike license for wikis, guides, and media packs. Great for community docs, while creators should keep application code on a real software license.",
    officialUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    aliases: ["CC-BY-SA-4.0", "CC BY-SA 4.0", "CC-BY-SA"],
  },
  {
    id: "cc-by-nc",
    name: "Creative Commons BY-NC 4.0",
    shortName: "CC BY-NC 4.0",
    section: "cc-content",
    spdx: "CC-BY-NC-4.0",
    tag: { label: "Content", tone: "warning" },
    selfHost: { tone: "success", text: "Free for personal hobby use with credit" },
    companyUse: { tone: "danger", text: "Blocked for commercial or work sites" },
    service: { tone: "danger", text: "Blocked in paid or ad-supported services" },
    shareChanges: { tone: "warning", text: "Non-commercial edits only, give credit" },
    description:
      "Allows personal sharing with credit, but blocks commercial use. Watch out before pulling NC-licensed themes, icons, or templates into a company deployment.",
    officialUrl: "https://creativecommons.org/licenses/by-nc/4.0/",
    aliases: ["CC BY-NC 4.0", "CC-BY-NC", "CC BY-NC-SA 4.0", "CC-BY-NC-SA-4.0"],
  },

  // --- Licensing patterns (3) ---
  {
    id: "dual-licensing",
    name: "Dual licensing",
    shortName: "Dual licensing",
    section: "patterns",
    spdx: null,
    tag: { label: "Pattern", tone: "neutral" },
    selfHost: { tone: "success", text: "Follow the free community license path" },
    companyUse: { tone: "success", text: "Use free path or buy commercial terms" },
    service: { tone: "neutral", text: "Depends on which license track you take" },
    shareChanges: { tone: "neutral", text: "Free track follows copyleft, paid waives it" },
    description:
      "Gives the same code two legal tracks, usually AGPL for free self-hosting and a paid commercial license for companies. Creators should explain both tracks plainly in the README.",
    officialUrl: null,
    aliases: ["AGPL-3.0/MIT", "MIT/AGPL-3.0", "Apache-2.0 or GPL-2.0", "dual"],
  },
  {
    id: "community-enterprise-split",
    name: "Community + enterprise split",
    shortName: "Community + enterprise",
    section: "patterns",
    spdx: null,
    tag: { label: "Pattern", tone: "neutral" },
    selfHost: { tone: "neutral", text: "Core is free, check gated features first" },
    companyUse: { tone: "neutral", text: "SSO, audit logs, and RBAC often cost extra" },
    service: { tone: "neutral", text: "Depends on whether you enable paid folders" },
    shareChanges: { tone: "neutral", text: "Open core stays open, enterprise stays closed" },
    description:
      "Open-core apps can show MIT or AGPL while putting SSO or team controls in a paid folder. Always check what is in the free edition, and publish a clear matrix if you build one.",
    officialUrl: null,
    aliases: [
      "AGPL-3.0 core; enterprise directory separately licensed",
      "MIT Expat core; enterprise features separately licensed",
      "AGPL-3.0 / Commercial License",
    ],
  },
  {
    id: "or-later-and-exceptions",
    name: "or-later, exceptions & mixed trees",
    shortName: "or-later / mixed trees",
    section: "patterns",
    spdx: null,
    tag: { label: "Pattern", tone: "neutral" },
    selfHost: { tone: "success", text: "Fine when running official shipped releases" },
    companyUse: { tone: "success", text: "Fine internally, audit subfolders before forking" },
    service: { tone: "neutral", text: "Depends on the strictest folder you modify" },
    shareChanges: { tone: "neutral", text: "Version suffixes and exceptions change rules" },
    description:
      "Labels like GPL-3.0-only vs GPL-3.0-or-later or multi-package monorepos can have different rules per folder. Creators save everyone headaches by picking one clear root license.",
    officialUrl: null,
    aliases: [
      "GPL-2.0 with linking exceptions",
      "MIT with exceptions",
      "GPL-2.0-or-GPL-3.0",
      "Mixed",
    ],
  },
];

export function licensesInSection(sectionId: LicenseSectionId): LicenseEntry[] {
  return softwareLicenses.filter((license) => license.section === sectionId);
}

const concreteLicenses = softwareLicenses.filter((license) => license.section !== "patterns");

function matchLicenseLabel(label: string | null | undefined): string | null {
  if (!label) return null;
  const normalized = label.trim().toLowerCase();
  if (!normalized) return null;

  for (const license of concreteLicenses) {
    const candidates = [license.name, license.shortName, license.spdx, ...license.aliases]
      .filter((value): value is string => Boolean(value))
      .map((value) => value.toLowerCase());
    if (candidates.includes(normalized)) return license.id;
  }

  const firstPart = normalized.split(/[/;]/)[0]?.trim();
  if (firstPart && firstPart !== normalized) {
    return matchLicenseLabel(firstPart);
  }

  return null;
}

/**
 * Map a self_host_apps row to one of the 30 concrete license card IDs.
 * Prefers `license_spdx_id` first so rows that carry a real SPDX ID are never
 * miscounted as "no-license-declared".
 */
export function findDirectoryLicenseId(
  spdxId: string | null | undefined,
  label: string | null | undefined,
): string | null {
  return matchLicenseLabel(spdxId) ?? matchLicenseLabel(label);
}

/**
 * Filter license cards by a plain-text search query.
 * Matches names, SPDX IDs, tags, aliases, and rule rows first so license-name searches
 * like "agpl" do not pull in unrelated cards that only mention AGPL in prose comparisons;
 * falls back to full card descriptions when no core field matches (e.g. "n8n").
 */
export function filterSoftwareLicenses(
  queryText: string,
  entries: readonly LicenseEntry[] = softwareLicenses,
): LicenseEntry[] {
  const normalized = queryText.trim().toLowerCase().replace(/\s+/g, " ");
  const words = normalized.split(" ").filter(Boolean);
  if (words.length === 0) return [...entries];

  if (words.length > 1) {
    const phraseMatches = entries.filter((entry) => {
      const identity = [
        entry.name,
        entry.shortName,
        entry.spdx ?? "",
        entry.tag.label,
        ...entry.aliases,
      ]
        .join(" ")
        .toLowerCase();
      return identity.includes(normalized);
    });
    if (phraseMatches.length > 0) return phraseMatches;
  }

  const primary = entries.filter((entry) => {
    const haystack = [
      entry.name,
      entry.shortName,
      entry.spdx ?? "",
      entry.tag.label,
      entry.section,
      entry.selfHost.text,
      entry.companyUse.text,
      entry.service.text,
      entry.shareChanges.text,
      ...entry.aliases,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => haystack.includes(word));
  });

  if (primary.length > 0) return primary;

  return entries.filter((entry) => {
    const haystack = [
      entry.name,
      entry.shortName,
      entry.spdx ?? "",
      entry.tag.label,
      entry.section,
      entry.selfHost.text,
      entry.companyUse.text,
      entry.service.text,
      entry.shareChanges.text,
      entry.description,
      ...entry.aliases,
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}

export type LicenseFamilyId =
  | "permissive"
  | "copyleft"
  | "source-available"
  | "no-license"
  | "other";

export type LicenseFamilySummary = {
  id: LicenseFamilyId;
  label: string;
  count: number;
  muted?: boolean;
};

/** Roll up raw license counts into high-level families for StackBars. */
export function summarizeLicenseFamilies(
  byLicenseId: Record<string, number>,
  totalApps: number,
): LicenseFamilySummary[] {
  let permissive = 0;
  let copyleft = 0;
  let sourceAvailable = 0;
  let noLicense = 0;

  for (const entry of concreteLicenses) {
    const count = byLicenseId[entry.id] ?? 0;
    if (count <= 0) continue;
    if (entry.id === "no-license-declared") {
      noLicense += count;
    } else if (entry.section === "permissive") {
      permissive += count;
    } else if (entry.section === "weak-copyleft" || entry.section === "strong-copyleft") {
      copyleft += count;
    } else if (entry.section === "source-available") {
      sourceAvailable += count;
    }
  }

  const accounted = permissive + copyleft + sourceAvailable + noLicense;
  const other = Math.max(0, totalApps - accounted);

  const items: LicenseFamilySummary[] = [
    { id: "permissive", label: "Permissive & public domain", count: permissive },
    { id: "copyleft", label: "Copyleft (GPL, AGPL, MPL, more)", count: copyleft },
    { id: "source-available", label: "Source-available & proprietary", count: sourceAvailable },
    { id: "no-license", label: "No license declared", count: noLicense },
    { id: "other", label: "Other or unknown", count: other, muted: true },
  ];
  return items.filter((item) => item.count > 0);
}
