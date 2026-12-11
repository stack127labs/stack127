import type { PageCopy } from "@/lib/pages/copy";

export function caaCopy(): PageCopy {
  const year = new Date().getUTCFullYear();
  return {
    title: `CAA Checker & Generator (${year}): Inspect SSL Certificate Policy`,
    h1: "Check & generate <mark>CAA</mark> certificate rules",
    description:
      "Inspect live CAA records with parent-domain inheritance, test whether Let's Encrypt or DigiCert can issue certs, and generate DNS CAA rules.",
    type: "WebApplication",
  };
}
