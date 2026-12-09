import { Callout, Faq, Prose } from "@/components/ui/content";
import { Example } from "../gallery";

export function ContentExamples() {
  return (
    <>
      <Example
        components={["Prose"]}
        note="Wrap reading text in Prose: Markdown output, guides, about pages. Spacing between blocks is automatic."
        source="components/ui/content.tsx, app/globals.css (.prose)"
        title="Reading text"
        usage={`<Prose>
  <p className="lede">…</p>
  <h2>…</h2>
  <p>…</p>
</Prose>`}
      >
        <Prose>
          <p className="lede">A short opening line that sets up the page.</p>
          <h2>A section heading</h2>
          <p>
            Body text with a <a href="#example">link to another page</a>, some{" "}
            <strong>bold words</strong> and <code>inline code</code>. Lines stay at a readable
            length.
          </p>
          <ul>
            <li>A list item</li>
            <li>Another item, a little longer than the first one</li>
          </ul>
          <h3>A smaller heading</h3>
          <ol>
            <li>First step</li>
            <li>Second step</li>
          </ol>
          <blockquote>A quote, set apart from the text.</blockquote>
          <pre>
            <code>docker compose up -d</code>
          </pre>
        </Prose>
      </Example>

      <Example
        components={["Callout"]}
        note="A note, tip, warning or important message. Keep it to a few lines."
        source="components/ui/content.tsx"
        title="Notes and warnings"
        usage={`<Callout tone="warning">Back up the pool first.</Callout>`}
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Callout>Results come from public DNS and can lag behind by a few minutes.</Callout>
          <Callout tone="tip">
            Use a <a href="#example">mirror</a> close to you for faster downloads.
          </Callout>
          <Callout tone="warning">Expanding a RAIDZ vdev rewrites data. Back up first.</Callout>
          <Callout title="Data loss" tone="danger">
            Formatting the disk removes everything on it.
          </Callout>
        </div>
      </Example>

      <Example
        components={["Faq"]}
        note="Questions open on click. Adds FAQ data for Google from string answers (or answerText)."
        source="components/ui/content.tsx"
        title="Questions"
        usage={`<Faq items={[{ question: "…", answer: "…" }]} />`}
      >
        <Faq
          items={[
            {
              question: "How often is the data updated?",
              answer: "Every day. The date under the title shows the last update.",
            },
            { question: "Is this tool free?", answer: "Yes. There is no sign-up and no limit." },
            {
              question: "Where does the data come from?",
              answer: "Public records and each project's own site.",
            },
          ]}
        />
      </Example>
    </>
  );
}
