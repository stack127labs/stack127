"use client";

import { useState } from "react";
import { ArrowRight, Plus } from "@/components/icons";
import { ActionButton } from "@/components/ui/action-button";
import { Button, ButtonRow } from "@/components/ui/button";
import { Checkbox, ChoiceGroup, Switch } from "@/components/ui/choices";
import { Disclosure } from "@/components/ui/disclosure";
import { Field } from "@/components/ui/field";
import { NumberField } from "@/components/ui/number-field";
import { Select } from "@/components/ui/select";
import { TextArea, TextField } from "@/components/ui/text-field";
import { Example } from "../gallery";
import { FormsMoreExamples } from "./forms-more";

const regions = [
  { value: "us-east", label: "US East", description: "Virginia" },
  { value: "eu-west", label: "EU West", description: "Ireland" },
  { value: "ap-south", label: "Asia Pacific", description: "Mumbai" },
];

const countries = [
  "Australia",
  "Brazil",
  "Canada",
  "France",
  "Germany",
  "India",
  "Japan",
  "Netherlands",
  "Singapore",
  "Spain",
  "Sweden",
  "United Kingdom",
  "United States",
].map((name) => ({ value: name.toLowerCase().replace(/\s+/g, "-"), label: name }));

export function FormsExamples() {
  const [region, setRegion] = useState<string | null>("eu-west");
  const [period, setPeriod] = useState<string | string[]>("monthly");
  const [features, setFeatures] = useState<string | string[]>(["backups"]);
  const [unit, setUnit] = useState("gb");

  return (
    <>
      <Example
        components={["Button", "ButtonRow"]}
        note="Primary for the one main action on a screen. Secondary for the rest. Ghost for quiet actions."
        source="components/ui/button.tsx"
        title="Buttons"
        usage={`<ButtonRow>
  <Button variant="primary">Check domain</Button>
  <Button>Reset</Button>
  <Button href="/developer-tools" variant="ghost">All tools</Button>
</ButtonRow>`}
      >
        <div className="flex flex-col gap-4">
          <ButtonRow>
            <Button variant="primary">Primary</Button>
            <Button>Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled variant="primary">
              Disabled
            </Button>
          </ButtonRow>
          <ButtonRow>
            <Button icon={<Plus aria-hidden />} size="sm" variant="primary">
              Small with icon
            </Button>
            <Button size="sm">Small</Button>
            <Button
              href="/developer-tools"
              icon={<ArrowRight aria-hidden />}
              size="sm"
              variant="ghost"
            >
              A link
            </Button>
          </ButtonRow>
        </div>
      </Example>

      <Example
        components={["ActionButton"]}
        note="Copy, share and download in one component. Shows a check for two seconds after it works."
        source="components/ui/action-button.tsx"
        title="Copy, share, download"
        usage={`<ActionButton kind="copy" text={result} />
<ActionButton kind="share" />
<ActionButton kind="download" filename="records.csv" data={csv} type="text/csv" />`}
      >
        <ButtonRow>
          <ActionButton kind="copy" text="dig +short example.com A" />
          <ActionButton kind="share" />
          <ActionButton
            data={"name,value\nexample,42\n"}
            filename="example.csv"
            kind="download"
            type="text/csv"
          />
        </ButtonRow>
      </Example>

      <Example
        components={["TextField", "TextArea", "Field"]}
        note="Every field has a label, an optional hint and an error. Field is the wrapper they share; use it for a custom control."
        source="components/ui/text-field.tsx, field.tsx"
        title="Text fields"
        usage={`<TextField label="Domain" placeholder="example.com" hint="Without https://" />
<TextField label="Search" hideLabel type="search" />
<TextArea label="Records" mono rows={4} />`}
      >
        <div className="grid gap-5 md:grid-cols-2">
          <TextField hint="Without https://" label="Domain" placeholder="example.com" />
          <TextField error="Enter a valid email address." defaultValue="hello@" label="Email" />
          <TextField hideLabel label="Search apps" placeholder="Search apps…" type="search" />
          <TextField disabled label="Disabled" placeholder="Not available" />
          <TextArea
            className="md:col-span-2"
            hint="One record per line."
            label="DNS records"
            mono
            placeholder="example.com. 300 IN A 93.184.216.34"
            rows={4}
          />
          <Field
            hint="Field wraps any control with the same label and hint layout."
            id="custom-control"
            label="Custom control"
          >
            <input className="accent-[var(--accent-text)]" id="custom-control" type="range" />
          </Field>
        </div>
      </Example>

      <Example
        components={["NumberField"]}
        note="A number with a fixed unit, or a unit picker. Opens the number keyboard on phones."
        source="components/ui/number-field.tsx"
        title="Numbers"
        usage={`<NumberField label="Price" unit="USD" />
<NumberField label="Disk size" units={units} unitValue={unit} onUnitChange={setUnit} />`}
      >
        <div className="grid gap-5 md:grid-cols-3">
          <NumberField defaultValue="12" label="Monthly price" unit="USD" />
          <NumberField
            defaultValue="4"
            label="Disk size"
            onUnitChange={setUnit}
            units={[
              { value: "gb", label: "GB" },
              { value: "tb", label: "TB" },
            ]}
            unitValue={unit}
          />
          <NumberField defaultValue="0.5" hint="From 0 to 100." label="Churn rate" unit="%" />
        </div>
      </Example>

      <Example
        components={["Select"]}
        note="A dropdown. Add searchable for long lists, so the visitor can type to filter."
        source="components/ui/select.tsx"
        title="Dropdowns"
        usage={`<Select label="Region" options={regions} value={region} onChange={setRegion} />
<Select label="Country" options={countries} searchable />`}
      >
        <div className="grid gap-5 md:grid-cols-3">
          <Select label="Region" onChange={setRegion} options={regions} value={region} />
          <Select label="Country" options={countries} placeholder="Type a country" searchable />
          <Select
            error="Choose a sort order."
            label="Sort by"
            options={[
              { value: "name", label: "Name" },
              { value: "new", label: "Newest" },
            ]}
          />
        </div>
      </Example>

      <Example
        components={["ChoiceGroup"]}
        note="Pick one (radios) or several (multiple). Three looks: list, chips for filters, segmented for 2 to 4 short options."
        source="components/ui/choices.tsx"
        title="Choices"
        usage={`<ChoiceGroup label="Billing" look="segmented" choices={choices} value={period} onChange={setPeriod} />
<ChoiceGroup label="Features" multiple look="chips" choices={features} />`}
      >
        <div className="grid gap-8 md:grid-cols-3">
          <ChoiceGroup
            choices={[
              { value: "zfs", label: "ZFS", description: "Checksums and snapshots." },
              { value: "btrfs", label: "Btrfs", description: "Built into Linux." },
              { value: "ext4", label: "ext4", description: "Simple and fast." },
            ]}
            defaultValue="zfs"
            label="File system"
          />
          <ChoiceGroup
            choices={[
              { value: "monthly", label: "Monthly" },
              { value: "yearly", label: "Yearly" },
              { value: "lifetime", label: "Lifetime" },
            ]}
            label="Billing"
            look="segmented"
            onChange={setPeriod}
            value={period}
          />
          <ChoiceGroup
            choices={[
              { value: "backups", label: "Backups" },
              { value: "docker", label: "Docker" },
              { value: "sso", label: "SSO" },
              { value: "api", label: "API" },
              { value: "mobile", label: "Mobile app" },
            ]}
            label="Features"
            look="chips"
            multiple
            onChange={setFeatures}
            value={features}
          />
        </div>
      </Example>

      <Example
        components={["Checkbox", "Switch"]}
        note="Checkbox for a choice in a form. Switch for a setting that applies at once."
        source="components/ui/choices.tsx"
        title="Checkbox and switch"
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col gap-3">
            <Checkbox defaultChecked label="Include subdomains" />
            <Checkbox description="Slower, but checks every name server." label="Deep check" />
            <Checkbox disabled label="Disabled" />
          </div>
          <div className="flex flex-col gap-3">
            <Switch defaultChecked label="Live results" />
            <Switch description="Show raw records under each answer." label="Show details" />
          </div>
        </div>
      </Example>

      <Example
        components={["Disclosure"]}
        note="Hides extra settings or details until asked for. Works without JavaScript."
        source="components/ui/disclosure.tsx"
        title="Show more"
        usage={`<Disclosure title="Advanced settings">…</Disclosure>`}
      >
        <Disclosure title="Advanced settings">
          <div className="grid max-w-md gap-4">
            <NumberField defaultValue="5" label="Timeout" unit="sec" />
            <Checkbox label="Follow redirects" />
          </div>
        </Disclosure>
      </Example>
      <FormsMoreExamples />
    </>
  );
}
