import { deriveStorageTier, formatRamRange } from "./search.ts";
import type { SelfHostAppRecord, SelfHostStorageTier } from "./types.ts";

export type RamCategoryBenchmark = {
  categoryName: string;
  peerCount: number;
  medianMb: number;
  medianLabel: string;
  /** Visual 0..100 position along the category RAM distribution. */
  positionPercent: number;
  summary: string;
  summaryBeforeCategory: string;
  summaryAfterCategory: string;
};

export type DockerRegistryInfo = {
  label: string;
  description: string;
};

export type GpuSupportDisplay = {
  label: string;
  tone: "accent" | "warning" | "muted";
};

const ARCH_PRIORITY = ["amd64", "arm64", "arm", "386", "ppc64le", "riscv64", "s390x"] as const;

const AUTH_METHOD_ORDER = [
  "builtin",
  "oidc",
  "oauth2",
  "saml",
  "ldap",
  "proxy",
  "2fa",
  "passkeys",
  "none",
] as const;

const AUTH_METHOD_LABELS: Record<string, string> = {
  builtin: "Built-in",
  oidc: "OIDC",
  oauth2: "OAuth2",
  saml: "SAML",
  ldap: "LDAP",
  proxy: "Reverse proxy",
  "2fa": "2FA",
  passkeys: "Passkeys",
  none: "None",
};

const DOCKER_REGISTRY_INFO: Record<string, DockerRegistryInfo> = {
  docker_hub: {
    label: "Docker Hub",
    description:
      "Docker Hub (hub.docker.com): the default public registry for Docker container images.",
  },
  ghcr: {
    label: "GHCR",
    description: "GitHub Container Registry (ghcr.io): container images hosted on GitHub Packages.",
  },
  lscr: {
    label: "LinuxServer",
    description:
      "LinuxServer Container Registry (lscr.io): community-maintained Docker images built by LinuxServer.io.",
  },
  quay: {
    label: "Quay",
    description: "Quay.io: Red Hat's public container image registry.",
  },
  gitlab: {
    label: "GitLab Registry",
    description:
      "GitLab Container Registry: container images hosted alongside the project on GitLab.",
  },
  codeberg: {
    label: "Codeberg",
    description: "Codeberg Packages: container images hosted on Codeberg.",
  },
};

function effectiveRamMb(app: Pick<SelfHostAppRecord, "ramMinMb" | "ramMaxMb">): number | null {
  if (app.ramMinMb !== null && app.ramMaxMb !== null) {
    return (app.ramMinMb + app.ramMaxMb) / 2;
  }
  return app.ramMinMb ?? app.ramMaxMb;
}

export function formatMbShort(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024;
    const text = Number.isInteger(gb) ? String(gb) : gb.toFixed(1).replace(/\.0$/, "");
    return `${text} GB`;
  }
  return `${Math.round(mb)} MB`;
}

export function formatImageSizeMb(sizeMb: number | null): string | null {
  if (sizeMb === null || !Number.isFinite(sizeMb) || sizeMb <= 0) return null;
  return formatMbShort(sizeMb);
}

export function formatStorageRange(minGb: number | null, maxGb: number | null): string | null {
  const formatGb = (gb: number): string => {
    if (gb > 0 && gb < 1) {
      const mb = Math.round(gb * 1024);
      return mb < 1 ? "<1 MB" : `${mb} MB`;
    }
    const text = Number.isInteger(gb) ? String(gb) : gb.toFixed(1).replace(/\.0$/, "");
    return `${text} GB`;
  };
  if (minGb !== null && maxGb !== null) {
    if (Math.abs(minGb - maxGb) < 0.01) return formatGb(minGb);
    return `${formatGb(minGb)} - ${formatGb(maxGb)}`;
  }
  if (minGb !== null) return `${formatGb(minGb)}+`;
  if (maxGb !== null) return `Up to ${formatGb(maxGb)}`;
  return null;
}

export function formatRamRangeHyphen(minMb: number | null, maxMb: number | null): string | null {
  const formatted = formatRamRange(minMb, maxMb);
  if (!formatted) return null;
  return formatted.replaceAll("\u2013", " - ");
}

export function storageTierIndex(
  storageProfile: string | null,
  storageMinGb: number | null,
): { tier: SelfHostStorageTier | null; index: number | null; label: string | null } {
  const tier = deriveStorageTier({ storageProfile, storageMinGb });
  if (tier === "tiny") return { tier, index: 0, label: "Tiny" };
  if (tier === "low") return { tier, index: 1, label: "Low" };
  if (tier === "medium") return { tier, index: 2, label: "Medium" };
  if (tier === "high") return { tier, index: 3, label: "High" };
  if (tier === "depends") return { tier, index: null, label: "Depends on data" };
  return { tier: null, index: null, label: null };
}

export function computeRamCategoryBenchmark(
  target: Pick<SelfHostAppRecord, "ramMinMb" | "ramMaxMb">,
  peers: readonly Pick<SelfHostAppRecord, "ramMinMb" | "ramMaxMb">[],
  categoryName: string,
): RamCategoryBenchmark | null {
  const targetMb = effectiveRamMb(target);
  if (targetMb === null) return null;

  const values = peers
    .map((peer) => effectiveRamMb(peer))
    .filter((val): val is number => val !== null && val > 0)
    .sort((a, b) => a - b);

  if (values.length < 3) return null;

  const mid = Math.floor(values.length / 2);
  const medianMb =
    values.length % 2 === 1 ? values[mid] : Math.round((values[mid - 1] + values[mid]) / 2);

  let strictlyLess = 0;
  let equalCount = 0;
  let strictlyMore = 0;
  for (const val of values) {
    if (val < targetMb) strictlyLess += 1;
    else if (val > targetMb) strictlyMore += 1;
    else equalCount += 1;
  }

  // Mid-rank percentile maps directly onto the Lightest -> Median -> Heaviest gauge.
  const midRank = (strictlyLess + equalCount / 2) / values.length;
  const positionPercent = Math.max(6, Math.min(94, Math.round(midRank * 100)));
  const lighterThanPct = Math.round((strictlyMore / values.length) * 100);
  const heavierThanPct = Math.round((strictlyLess / values.length) * 100);

  let summaryBeforeCategory: string;
  let summaryAfterCategory: string;
  if (targetMb < medianMb && lighterThanPct >= 50) {
    summaryBeforeCategory = `Lighter than ${lighterThanPct}% in `;
    summaryAfterCategory = "";
  } else if (targetMb > medianMb && heavierThanPct >= 50) {
    summaryBeforeCategory = `Heavier than ${heavierThanPct}% in `;
    summaryAfterCategory = "";
  } else {
    summaryBeforeCategory = "Near the ";
    summaryAfterCategory = " median";
  }
  const summary = `${summaryBeforeCategory}${categoryName}${summaryAfterCategory}`;

  return {
    categoryName,
    peerCount: values.length,
    medianMb,
    medianLabel: `Median ${formatMbShort(medianMb)}`,
    positionPercent,
    summary,
    summaryBeforeCategory,
    summaryAfterCategory,
  };
}

/**
 * Checks whether stored catalog manifests explicitly request GPU access.
 * Used only as a fallback when `self_host_apps.gpu_support` is not populated.
 */
export function hasCatalogGpuPermission(raw: unknown): boolean {
  if (!Array.isArray(raw)) return false;
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const payload = (entry as Record<string, unknown>).payload;
    if (!payload || typeof payload !== "object") continue;
    const manifest = (payload as Record<string, unknown>).manifest;
    if (
      typeof manifest === "string" &&
      /^\s*permissions:\s*\n(?:\s*-\s*.+\n)*?\s*-\s*GPU\b/m.test(manifest)
    ) {
      return true;
    }
  }
  return false;
}

export function formatGpuSupport(gpuSupport: string | null): GpuSupportDisplay | null {
  if (!gpuSupport) return null;
  const key = gpuSupport.trim().toLowerCase();
  if (key === "required") return { label: "Required", tone: "warning" };
  if (key === "optional") return { label: "Optional", tone: "accent" };
  if (key === "none") return { label: "Not required", tone: "muted" };
  return null;
}

export function formatAuthMethods(methods: readonly string[]): string | null {
  const keys = new Set<string>();
  for (const raw of methods) {
    const key = raw.trim().toLowerCase();
    if (key) keys.add(key);
  }
  if (keys.size === 0) return null;
  if (keys.size > 1) keys.delete("none");

  const ordered: string[] = [];
  for (const key of AUTH_METHOD_ORDER) {
    if (keys.has(key)) {
      ordered.push(AUTH_METHOD_LABELS[key] ?? key);
      keys.delete(key);
    }
  }
  for (const extra of [...keys].sort()) {
    ordered.push(AUTH_METHOD_LABELS[extra] ?? extra);
  }
  return ordered.length > 0 ? ordered.join(" · ") : null;
}

export function normalizeDockerArches(arches: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const raw of arches) {
    const key = raw.trim().toLowerCase();
    if (key) seen.add(key);
  }
  const rank = new Map<string, number>(ARCH_PRIORITY.map((arch, idx) => [arch, idx]));
  return [...seen].sort((a, b) => {
    const ra = rank.get(a) ?? 99;
    const rb = rank.get(b) ?? 99;
    return ra - rb || a.localeCompare(b);
  });
}

export function isArmArch(arch: string): boolean {
  const key = arch.trim().toLowerCase();
  return key === "arm64" || key === "arm";
}

export function formatArchCompatibilityNote(arches: readonly string[]): string | null {
  if (arches.length === 0) return null;
  const set = new Set(arches.map((a) => a.trim().toLowerCase()));
  if (set.has("arm64")) return "Raspberry Pi / ARM64 ready";
  if (set.has("arm")) return "ARM ready";
  if (set.has("amd64")) return "x86_64 only";
  return null;
}

export function formatDockerRegistryInfo(registry: string | null): DockerRegistryInfo | null {
  if (!registry) return null;
  const key = registry.trim().toLowerCase();
  return DOCKER_REGISTRY_INFO[key] ?? null;
}

export function formatDockerRegistryLabel(registry: string | null): string | null {
  return formatDockerRegistryInfo(registry)?.label ?? null;
}

export function formatDockerPullCommand(image: string): string {
  const clean = image
    .trim()
    .replace(/^docker\s+pull\s+/i, "")
    .trim();
  return `docker pull ${clean}`;
}

export function formatSurfacesList(surfaces: readonly string[]): string | null {
  if (!surfaces.length) return null;
  const labels: Record<string, string> = {
    web: "Web",
    mobile: "Mobile",
    ios: "iOS",
    android: "Android",
    desktop: "Desktop",
    cli: "CLI",
    browser: "Browser",
    api: "API",
  };
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of surfaces) {
    const key = raw.trim().toLowerCase();
    if (!key) continue;
    const label = labels[key] ?? raw.trim();
    if (seen.has(label)) continue;
    seen.add(label);
    out.push(label);
  }
  return out.length > 0 ? out.join(" · ") : null;
}

export function formatDockerSummary(
  dockerSupport: SelfHostAppRecord["dockerSupport"],
  composeSupport: boolean | null,
): string | null {
  const parts: string[] = [];
  if (dockerSupport === "official") parts.push("Official");
  else if (dockerSupport === "community") parts.push("Community");
  else if (dockerSupport === "none") parts.push("None");

  if (composeSupport === true) parts.push("Compose");
  else if (composeSupport === false && parts.length > 0) parts.push("No Compose");

  return parts.length > 0 ? parts.join(" · ") : null;
}
