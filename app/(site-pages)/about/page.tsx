import Link from "next/link";
import { siteHeroAboutArt } from "@/art/site--hero-about";
import { InfoPage } from "@/components/layout/info-page";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  fullTitle: "About stack127",
  description:
    "Meet the person behind stack127 and see the tools, directories, references, and courses built for indie hackers, solo developers, and digital creators.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <InfoPage
      art={siteHeroAboutArt}
      intro="stack127 is a toolbox and reference hub for indie hackers, solo developers, and digital creators. It's built by Ravi Teja KNTS."
      title={
        <>
          About <mark>stack127</mark>
        </>
      }
    >
      <section>
        <h2>Who runs this</h2>
        <p>
          I spent several years as a tech writer for TechWiser, iGeeksBlog, and TECHPP, explaining
          consumer tech in plain language. Then I started building my own projects. stack127 is
          where I turn what I learn into resources for other people doing the same.
        </p>
        <p>
          When I keep hitting the same question or the same tedious task, I build a tool, directory,
          or reference page for it. If it helped me, it can probably help you too.
        </p>
      </section>

      <section>
        <h2>Why stack127?</h2>
        <p>
          The 127 comes from 127.0.0.1, the address that always points to your own computer.
          It&apos;s where you build and test before anything goes live.
        </p>
        <p>
          That&apos;s what this site is for: tools to test things, and directories and reference
          pages to check facts. The stack is everything we build and collect along the way.
        </p>
        <p>
          Most of our tools are open source. You can download them and run them on your own
          computer. Find them in the{" "}
          <a href="https://github.com/stack127labs" rel="noreferrer" target="_blank">
            stack127labs GitHub organization
          </a>
          .
        </p>
      </section>

      <section>
        <h2>What you&apos;ll find here</h2>
        <p>
          Tools help you finish one task. Directories help you compare services and software.
          Reference pages keep facts easy to look up. Courses teach a subject step by step. Some
          ideas grow into software products with their own site.
        </p>
        <p>
          You don&apos;t need every section. Use the one that helps with what you came to do. Good
          places to start:
        </p>
        <ul>
          <li>
            <Link href="/kdp-tools">KDP tools</Link> for pricing, royalties, and book setup on
            Amazon KDP
          </li>
          <li>
            <Link href="/saas-tools">SaaS tools</Link> for MRR, churn, and other subscription
            numbers
          </li>
          <li>
            <Link href="/platform-fees">Platform fees</Link> to compare what payment and selling
            platforms charge
          </li>
          <li>
            <Link href="/domain-tools">Domain tools</Link> that answer straight from the registry
          </li>
          <li>
            <Link href="/cli-apps">CLI apps</Link> and{" "}
            <Link href="/self-host-apps">self-host apps</Link> for developers
          </li>
          <li>
            <Link href="/labs">Labs</Link>, including BaseBuddy and our open source projects
          </li>
        </ul>
      </section>

      <section className="scroll-mt-20" id="how-we-earn-money">
        <h2>How we earn money</h2>
        <p>
          Everything on stack127 is free to use. Today the site has no ads and no affiliate links,
          so it earns nothing yet.
        </p>
        <p>
          Later, we plan to add paid tools and products next to the free ones. Ads, sponsors, and
          affiliate links may also help pay for the work. A page with affiliate links will say so,
          and commissions will never change our rankings or placement.
        </p>
      </section>

      <section>
        <h2>Launch directories</h2>
        <p>stack127 is listed on:</p>
        <ul>
          <li>
            <a href="https://www.indieneed.com/products/stack127">IndieNeed</a>
          </li>
          <li>
            <a href="https://launchfree.io/listings/stack127.html">LaunchFree</a>
          </li>
          <li>
            <a href="https://devhunt.org/tool/stack127">DevHunt</a>
          </li>
        </ul>
        <p>
          You can also follow our{" "}
          <a href="https://letslaunch.today/product/stack127">LetsLaunch reservation</a>.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Found a wrong link, an outdated fact, or something missing? Email{" "}
          <a href="mailto:stack127@proton.me">stack127@proton.me</a>. Tell me what&apos;s wrong and
          where you found the right answer, and I&apos;ll fix it.
        </p>
        <p>
          You can also follow my work on{" "}
          <a href="https://x.com/RaviTejaKNTS" rel="noreferrer" target="_blank">
            X
          </a>
          .
        </p>
      </section>
    </InfoPage>
  );
}
