import { CodeBlock } from "@/components/ui/code-block";
import { ProgressBar, SplitBar } from "@/components/ui/meter";
import { Badge, DetailList, PrimaryResult, Stats } from "@/components/ui/results";
import { Example } from "../gallery";

export function ResultsExamples() {
  return (
    <>
      <Example
        components={["PrimaryResult"]}
        note="The main answer of a tool. One big value, and one line that says what it means."
        source="components/ui/results.tsx"
        title="Main result"
        usage={`<PrimaryResult label="Usable capacity" value="21.8" unit="TB" lead="…" live />`}
      >
        <div className="grid gap-8 md:grid-cols-2">
          <PrimaryResult
            label="Usable capacity"
            lead="Six 4 TB disks in RAIDZ2 keep running if any two disks fail."
            unit="TB"
            value="14.5"
          />
          <PrimaryResult
            label="Domain status"
            lead="Registered and set to renew."
            tone="success"
            value="Active"
          />
        </div>
      </Example>

      <Example
        components={["Stats"]}
        note="A row of numbers with labels. Wraps to as many columns as fit, each at least minWidth (9rem; pass a smaller one, like 6.5rem, to keep three across on phones)."
        source="components/ui/results.tsx"
        title="Numbers"
        usage={`<Stats items={[{ label: "Sites", value: "12,480" }, …]} />`}
      >
        <Stats
          items={[
            { label: "Sites", value: "12,480" },
            { label: "Networks", value: "38" },
            { label: "Median DR", value: "41", note: "Ahrefs estimate" },
            { label: "Updated", value: "Dec 9" },
          ]}
        />
      </Example>

      <Example
        components={["DetailList"]}
        note="Label and value rows. Set mono for technical values."
        source="components/ui/results.tsx"
        title="Details"
      >
        <div className="grid gap-8 md:grid-cols-2">
          <DetailList
            items={[
              { label: "Registrar", value: "Example Registrar, Inc." },
              { label: "Created", value: "Mar 14, 2009" },
              { label: "Expires", value: "Mar 14, 2027" },
              { label: "Status", value: <Badge tone="success">Active</Badge> },
            ]}
          />
          <DetailList
            items={[
              { label: "A", value: "93.184.216.34" },
              { label: "AAAA", value: "2606:2800:220:1:248:1893:25c8:1946" },
              { label: "MX", value: "10 mail.example.com." },
            ]}
            mono
          />
        </div>
      </Example>

      <Example
        components={["Badge"]}
        note="One or two words only."
        source="components/ui/results.tsx"
        title="Status words"
      >
        <div className="flex flex-wrap gap-2">
          <Badge>Neutral</Badge>
          <Badge tone="accent">New</Badge>
          <Badge tone="success">Pass</Badge>
          <Badge tone="warning">Slow</Badge>
          <Badge tone="danger">Fail</Badge>
        </div>
      </Example>

      <Example
        components={["ProgressBar", "SplitBar"]}
        note="ProgressBar shows how full something is. SplitBar shows shares of a whole, with a legend."
        source="components/ui/meter.tsx"
        title="Bars"
        usage={`<ProgressBar label="Pool used" value={3.2} max={4} valueText="3.2 of 4 TB" />
<SplitBar label="Raw capacity" segments={[{ label: "Usable", value: 16 }, …]} />`}
      >
        <div className="grid gap-8 md:grid-cols-2">
          <div className="flex flex-col gap-5">
            <ProgressBar label="Pool used" max={4} value={3.2} valueText="3.2 of 4 TB" />
            <ProgressBar label="Quota" tone="warning" value={91} />
            <ProgressBar label="Score" tone="success" value={64} />
          </div>
          <SplitBar
            format={(value) => `${value} TB`}
            label="24 TB raw capacity"
            segments={[
              { label: "Usable", value: 16 },
              { label: "Parity", value: 8 },
            ]}
          />
        </div>
      </Example>

      <Example
        components={["CodeBlock"]}
        note="Code or raw output with a copy button. wrap breaks long lines; maxHeight scrolls inside."
        source="components/ui/code-block.tsx"
        title="Code and output"
        usage={`<CodeBlock title="docker-compose.yml" language="yaml" code={yaml} />`}
      >
        <div className="flex flex-col gap-4">
          <CodeBlock
            code={`services:
  app:
    image: nginx:1.27
    ports:
      - "8080:80"
    restart: unless-stopped`}
            language="yaml"
            title="docker-compose.yml"
          />
          <CodeBlock
            code={
              ';; ANSWER SECTION:\nexample.com.\t\t300\tIN\tA\t93.184.216.34\nexample.com.\t\t300\tIN\tTXT\t"v=spf1 -all" "a very long text record that keeps going so the wrap option has something to break onto the next line"'
            }
            title="Raw answer"
            wrap
          />
        </div>
      </Example>
    </>
  );
}
