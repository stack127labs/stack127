import type { PageCopy } from "@/lib/pages/copy";

export function kdpPdfPreflightCheckerCopy(): PageCopy {
  return {
    title: "KDP PDF Preflight Checker: Trim, Bleed, Fonts & Image DPI",
    description:
      "Check your KDP interior or cover PDF before upload. We flag wrong page sizes, missing bleed, stray pages, unembedded fonts and low-DPI images, in-browser.",
    h1: "Will KDP accept your <mark>PDF</mark>? Check it before you upload",
    type: "WebApplication",
  };
}
