import type { PageCopy } from "@/lib/pages/copy";

export function punycodeConverterCopy(): PageCopy {
  return {
    title: "Punycode & IDN Converter (Unicode to xn-- & Homograph Check)",
    description:
      "Convert internationalized domain names between Unicode and ASCII Punycode (xn--) with live UTS-46 validation and mixed-script homograph detection.",
    h1: "<mark>Punycode</mark> & IDN converter",
    type: "WebApplication",
  };
}
