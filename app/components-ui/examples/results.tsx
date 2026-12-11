import { BlueprintFrame } from "@/components/ui/blueprint";
import { CodeBlock } from "@/components/ui/code-block";
import { MatrixGrid } from "@/components/ui/matrix-grid";
import { ProgressBar, SplitBar } from "@/components/ui/meter";
import { Badge, DetailList, PrimaryResult, Stats, StatusDot } from "@/components/ui/results";
import { StepTimeline } from "@/components/ui/timeline";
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
        components={["Badge", "StatusDot"]}
        note="Badge is a sparse uppercase label (one or two words). StatusDot is the quiet 6px dot used inside tables and status lines instead of boxed pills."
        source="components/ui/results.tsx"
        title="Status words and dots"
        usage={`<Badge tone="success">Pass</Badge>
<StatusDot tone="success">Match</StatusDot>`}
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Badge>Neutral</Badge>
            <Badge tone="accent">New</Badge>
            <Badge tone="success">Pass</Badge>
            <Badge tone="warning">Slow</Badge>
            <Badge tone="danger">Fail</Badge>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <StatusDot>Neutral</StatusDot>
            <StatusDot tone="accent">Authoritative</StatusDot>
            <StatusDot tone="success">Match</StatusDot>
            <StatusDot tone="warning">Cached</StatusDot>
            <StatusDot tone="danger">Mismatch</StatusDot>
          </div>
        </div>
      </Example>

      <Example
        components={["StepTimeline"]}
        note="A hairline-connected vertical step chain for delegation hops, DNSSEC validation, domain lifecycle dates, or payout schedules."
        source="components/ui/timeline.tsx"
        title="Step timeline"
        usage={`<StepTimeline steps={[{ title: "Root servers", detail: "Referred to .com", meta: "14 ms", tone: "success" }]} />`}
      >
        <StepTimeline
          className="max-w-xl"
          steps={[
            {
              title: "Root zone (.)",
              detail: "a.root-servers.net -> referred to .com",
              meta: "14 ms",
              tone: "success",
            },
            {
              title: ".com TLD registry",
              detail: "a.gtld-servers.net -> delegated to cloudflare.com",
              meta: "22 ms",
              tone: "success",
            },
            {
              title: "Authoritative nameserver",
              detail: "anirban.ns.cloudflare.com -> 104.21.44.18 (A)",
              meta: "11 ms",
              tone: "accent",
            },
          ]}
        />
      </Example>

      <Example
        components={["MatrixGrid", "BlueprintFrame"]}
        note="MatrixGrid draws compact 1px-divided grids (permissions, sensitivity checks). BlueprintFrame holds proportional vector diagrams or proofs on --surface."
        source="components/ui/matrix-grid.tsx"
        title="Matrix grid and blueprint frame"
        usage={`<MatrixGrid columns={3} cells={[{ label: "Owner", value: "rwx (7)", tone: "accent" }]} />
<BlueprintFrame title="6 x 9 cover wrap">{svg}</BlueprintFrame>`}
      >
        <div className="grid gap-6 md:grid-cols-2">
          <MatrixGrid
            cells={[
              { label: "Owner", value: "rwx (7)", highlight: true, tone: "accent" },
              { label: "Group", value: "r-x (5)", tone: "success" },
              { label: "Other", value: "r-x (5)", tone: "success" },
              { label: "Setuid", value: "off" },
              { label: "Setgid", value: "off" },
              { label: "Sticky", value: "off" },
            ]}
            columns={3}
          />
          <BlueprintFrame note="Proportional vector surface on --surface." title="Proof surface">
            <div className="flex items-center justify-between rounded border border-dashed border-line-strong bg-bg px-4 py-5 font-mono text-xs text-muted">
              <span>Back · 6.00&quot;</span>
              <span className="text-accent-text">Spine · 0.70&quot;</span>
              <span>Front · 6.00&quot;</span>
            </div>
          </BlueprintFrame>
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
