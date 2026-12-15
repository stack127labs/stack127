import { INSTALL_METHOD_CATALOG, normalizeSafeHttpUrl } from "./search.ts";
import type { SelfHostDockerSupport } from "./types.ts";

export type InstallSupportLevel = "official" | "community" | "third_party";

export type SelfHostInstallOption = {
  method: string;
  label: string;
  iconSrc: string;
  url: string;
  supportLevel: InstallSupportLevel;
  image: string | null;
  note: string | null;
};

const INSTALL_LABELS = new Map<string, string>(
  INSTALL_METHOD_CATALOG.map(([value, label]) => [value, label]),
);

export const INSTALL_ICON_FILES: Readonly<Record<string, string>> = {
  docker: "docker.svg",
  compose: "compose.svg",
  unraid: "unraid.svg",
  truenas_scale: "truenas-scale.svg",
  umbrel: "umbrel.svg",
  yunohost: "yunohost.svg",
  casaos: "casaos.svg",
  runtipi: "runtipi.svg",
  cosmos: "cosmos.svg",
  openmediavault: "openmediavault.svg",
  synology: "synology.svg",
  qnap: "qnap.svg",
  proxmox: "proxmox.svg",
  home_assistant_os: "home-assistant.svg",
  kubernetes: "kubernetes.svg",
  helm: "helm.svg",
  native: "native.svg",
  binary: "binary.svg",
  package: "package.svg",
  other: "other.svg",
};

const METHOD_ORDER: Readonly<Record<string, number>> = {
  compose: 1,
  docker: 2,
  truenas_scale: 3,
  umbrel: 4,
  unraid: 5,
  yunohost: 6,
  casaos: 7,
  runtipi: 8,
  cosmos: 9,
  proxmox: 10,
  home_assistant_os: 11,
  openmediavault: 12,
  synology: 13,
  qnap: 14,
  helm: 15,
  kubernetes: 16,
  native: 17,
  package: 18,
  binary: 19,
  other: 20,
};

const SUPPORT_PRIORITY: Readonly<Record<InstallSupportLevel, number>> = {
  official: 0,
  community: 1,
  third_party: 2,
};

export function installMethodIconSrc(method: string): string {
  return `/install-icons/${INSTALL_ICON_FILES[method] ?? "other.svg"}`;
}

export function cleanDockerImageRef(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Drop immutable @sha256:... suffix when a readable version tag precedes it.
  return trimmed.replace(/:([^:@/\s]+)@sha256:[a-f0-9]{32,}$/i, ":$1");
}

function normalizeSupportLevel(value: unknown): InstallSupportLevel {
  if (value === "official" || value === "community" || value === "third_party") {
    return value;
  }
  return "community";
}

export function normalizeInstallOptions(
  rawOptions: unknown,
  fallbacks: {
    composeUrl: string | null;
    dockerUrl: string | null;
    installDocsUrl: string | null;
    dockerImage: string | null;
    dockerSupport: SelfHostDockerSupport;
  },
): SelfHostInstallOption[] {
  const byMethod = new Map<string, SelfHostInstallOption>();

  if (Array.isArray(rawOptions)) {
    for (const item of rawOptions) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const method = typeof obj.method === "string" ? obj.method.trim() : "";
      const url = normalizeSafeHttpUrl(typeof obj.url === "string" ? obj.url : null);
      if (!method || !url) continue;

      const supportLevel = normalizeSupportLevel(obj.support_level);
      const label =
        INSTALL_LABELS.get(method) ??
        (typeof obj.label === "string" && obj.label.trim() ? obj.label.trim() : method);
      const image = cleanDockerImageRef(typeof obj.image === "string" ? obj.image : null);
      const note = typeof obj.note === "string" && obj.note.trim() ? obj.note.trim() : null;

      const existing = byMethod.get(method);
      if (!existing || SUPPORT_PRIORITY[supportLevel] < SUPPORT_PRIORITY[existing.supportLevel]) {
        byMethod.set(method, {
          method,
          label,
          iconSrc: installMethodIconSrc(method),
          url,
          supportLevel,
          image,
          note,
        });
      }
    }
  }

  if (!byMethod.has("compose") && fallbacks.composeUrl) {
    byMethod.set("compose", {
      method: "compose",
      label: "Docker Compose",
      iconSrc: installMethodIconSrc("compose"),
      url: fallbacks.composeUrl,
      supportLevel: fallbacks.dockerSupport === "official" ? "official" : "community",
      image: fallbacks.dockerImage,
      note: null,
    });
  }

  if (!byMethod.has("docker") && fallbacks.dockerUrl) {
    byMethod.set("docker", {
      method: "docker",
      label: "Docker",
      iconSrc: installMethodIconSrc("docker"),
      url: fallbacks.dockerUrl,
      supportLevel: fallbacks.dockerSupport === "official" ? "official" : "community",
      image: fallbacks.dockerImage,
      note: null,
    });
  }

  if (byMethod.size === 0 && fallbacks.installDocsUrl) {
    byMethod.set("other", {
      method: "other",
      label: "Install guide",
      iconSrc: installMethodIconSrc("other"),
      url: fallbacks.installDocsUrl,
      supportLevel: "official",
      image: null,
      note: null,
    });
  }

  return [...byMethod.values()].sort((a, b) => {
    const orderA = METHOD_ORDER[a.method] ?? 99;
    const orderB = METHOD_ORDER[b.method] ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    return a.label.localeCompare(b.label);
  });
}
