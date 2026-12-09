import { DetailList } from "@/components/ui/results";
import { networkFacts } from "@/lib/ad-networks/join-rules";
import { type AdNetworkShortFact, adNetworkShortFacts } from "@/lib/ad-networks/short-facts";
import { formatDay } from "@/lib/ad-networks/site-format";

function FactList({ title, rows }: { title: string; rows: readonly AdNetworkShortFact[] }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-[0.9375rem]">{title}</h3>
      <DetailList items={rows.map((row) => ({ label: row.label, value: row.value }))} />
    </div>
  );
}

/**
 * What a network asks to join and how it pays: two short lists from short-facts.ts, then the
 * sources and the day they were read, from facts.ts. No lists, no section.
 */
export function NetworkTerms({ slug }: { slug: string }) {
  const short = adNetworkShortFacts[slug];
  if (!short || (!short.join.length && !short.pay.length)) return null;
  const facts = networkFacts(slug);
  const checked = facts ? formatDay(facts.checkedAt, true) : null;

  return (
    <section aria-labelledby="terms">
      <h2 className="mb-4 text-xl" id="terms">
        Requirements and pay
      </h2>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        {short.join.length ? <FactList rows={short.join} title="To join" /> : null}
        {short.pay.length ? <FactList rows={short.pay} title="Pay" /> : null}
      </div>
      {facts?.sources.length ? (
        <p className="mt-4 text-[0.8125rem] text-muted">
          <span className="text-faint">Sources: </span>
          {facts.sources.map((source, index) => (
            <span key={source.url + source.label}>
              {index ? ", " : null}
              <a
                className="underline decoration-line-strong underline-offset-3 hover:text-fg hover:decoration-current"
                href={source.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                {source.label}
              </a>
            </span>
          ))}
          {checked ? <span className="text-faint"> · checked {checked}</span> : null}
        </p>
      ) : null}
    </section>
  );
}
