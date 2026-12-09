"use client";

import { useState } from "react";
import { DateTimeField } from "@/components/ui/date-time-field";
import { FileUpload, type UploadFile } from "@/components/ui/file-upload";
import { NumberField } from "@/components/ui/number-field";
import { RepeatableList } from "@/components/ui/repeatable-list";
import { Example } from "../gallery";

type Disk = { id: string; size: string };
let nextId = 3;

/** Dates, repeated rows and file uploads (the second half of Forms and actions). */
export function FormsMoreExamples() {
  const [disks, setDisks] = useState<Disk[]>([
    { id: "1", size: "4" },
    { id: "2", size: "4" },
  ]);
  const [files, setFiles] = useState<UploadFile[]>([
    {
      id: "a",
      name: "manuscript-final.pdf",
      size: 2_400_000,
      status: "done",
      message: "Checked: 214 pages",
    },
    {
      id: "b",
      name: "cover.png",
      size: 380_000,
      status: "error",
      message: "Too small: 1200 × 1800 px needed",
    },
  ]);

  return (
    <>
      <Example
        components={["DateTimeField"]}
        note="A date, a time, or both. Type into it, or pick from our calendar and time list. Values are ISO strings."
        source="components/ui/date-time-field.tsx"
        title="Dates and times"
        usage={`<DateTimeField label="Renewal date" />
<DateTimeField label="Start time" mode="time" minuteStep={30} />
<DateTimeField label="Scheduled for" mode="datetime" min="2026-12-01" />`}
      >
        <div className="grid gap-5 md:grid-cols-3">
          <DateTimeField defaultValue="2026-12-09" label="Renewal date" />
          <DateTimeField defaultValue="09:30" label="Start time" minuteStep={30} mode="time" />
          <DateTimeField hint="Your local time." label="Scheduled for" mode="datetime" />
        </div>
      </Example>

      <Example
        components={["RepeatableList"]}
        note="Rows the visitor can add and remove. You draw each row's fields; it handles adding, removing and the limits."
        source="components/ui/repeatable-list.tsx"
        title="Repeated rows"
        usage={`<RepeatableList label="Disks" items={disks} onChange={setDisks}
  itemKey={(d) => d.id} newItem={() => ({ id: newId(), size: "4" })}
  renderItem={(disk, i, update) => <NumberField label={\`Disk \${i + 1}\`} … />} />`}
      >
        <div className="max-w-md">
          <RepeatableList
            addLabel="Add disk"
            itemKey={(disk) => disk.id}
            items={disks}
            label="Disks"
            max={8}
            min={1}
            newItem={() => ({ id: String(nextId++), size: "4" })}
            onChange={setDisks}
            renderItem={(disk, index, update) => (
              <NumberField
                label={`Disk ${index + 1}`}
                onChange={(event) => update({ ...disk, size: event.target.value })}
                unit="TB"
                value={disk.size}
              />
            )}
          />
        </div>
      </Example>

      <Example
        components={["FileUpload"]}
        note="Drop or choose files; each one shows its state. Wrong types and files over the size limit are refused with a message."
        source="components/ui/file-upload.tsx"
        title="File uploads"
      >
        <div className="max-w-xl">
          <FileUpload
            accept=".pdf,image/*"
            files={files}
            hint="PDF or image, up to 50 MB."
            label="Book files"
            maxSizeMB={50}
            multiple
            onFiles={(added) =>
              setFiles((current) => [
                ...current,
                ...added.map((file) => ({
                  id: `${file.name}-${file.size}-${Date.now()}`,
                  name: file.name,
                  size: file.size,
                  status: "ready" as const,
                })),
              ])
            }
            onRemove={(id) => setFiles((current) => current.filter((file) => file.id !== id))}
          />
        </div>
      </Example>
    </>
  );
}
