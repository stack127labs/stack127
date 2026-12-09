"use client";

import { useState } from "react";
import { Button, ButtonRow } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusMessage, type Tone } from "@/components/ui/status-message";
import { Example } from "../gallery";

const messages: { tone: Tone; text: string }[] = [
  { tone: "neutral", text: "Checking 4 name servers…" },
  { tone: "success", text: "Saved." },
  { tone: "warning", text: "2 of 4 name servers answered slowly." },
  { tone: "danger", text: "The lookup failed. Try again." },
];

export function FeedbackExamples() {
  const [index, setIndex] = useState(1);
  const message = messages[index];
  return (
    <>
      <Example
        components={["StatusMessage"]}
        note="A one-line message after an action. Screen readers announce each change, so keep it mounted and change the text."
        source="components/ui/status-message.tsx"
        title="Messages"
        usage={`<StatusMessage tone="success">{saved ? "Saved." : null}</StatusMessage>`}
      >
        <div className="flex flex-col gap-4">
          <ButtonRow>
            {messages.map((m, i) => (
              <Button
                key={m.tone}
                onClick={() => setIndex(i)}
                size="sm"
                variant={i === index ? "primary" : "secondary"}
              >
                {m.tone}
              </Button>
            ))}
          </ButtonRow>
          <StatusMessage tone={message.tone}>{message.text}</StatusMessage>
        </div>
      </Example>

      <Example
        components={["EmptyState"]}
        note="What a list or result shows when it is empty, loading, or failed. A title, one line, and an action that fixes it."
        source="components/ui/empty-state.tsx"
        title="Empty, loading, error"
      >
        <div className="grid gap-4 md:grid-cols-3">
          <EmptyState
            action={<Button size="sm">Clear filters</Button>}
            description="No apps match these filters."
            title="Nothing found"
          />
          <EmptyState kind="loading" title="Loading records…" />
          <EmptyState
            action={<Button size="sm">Try again</Button>}
            description="The server did not answer."
            kind="error"
            title="Lookup failed"
          />
        </div>
      </Example>
    </>
  );
}
