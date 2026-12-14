import { readBoundedJson } from "./bounded-http.mjs";

const MAX_REGISTRY_JSON_BYTES = 2 * 1024 * 1024;

const OCI_INDEX_ACCEPT = [
  "application/vnd.oci.image.index.v1+json",
  "application/vnd.docker.distribution.manifest.list.v2+json",
  "application/vnd.oci.image.manifest.v1+json",
  "application/vnd.docker.distribution.manifest.v2+json",
].join(", ");

const OCI_MANIFEST_ACCEPT = [
  "application/vnd.oci.image.manifest.v1+json",
  "application/vnd.docker.distribution.manifest.v2+json",
].join(", ");

const ALLOWED_ARCHES = new Set(["amd64", "arm64", "arm", "386", "ppc64le", "s390x", "riscv64"]);

export function normalizeArch(value) {
  const raw = String(value ?? "").trim().toLowerCase();
  if (!raw || raw === "unknown" || raw === "none") return null;
  if (raw === "x86_64" || raw === "x64") return "amd64";
  if (raw === "aarch64") return "arm64";
  if (raw.startsWith("armv")) return "arm";
  return ALLOWED_ARCHES.has(raw) ? raw : null;
}

export function sortArches(values) {
  const priority = ["amd64", "arm64", "arm", "386", "riscv64", "ppc64le", "s390x"];
  const set = new Set();
  for (const value of values ?? []) {
    const normalized = normalizeArch(value);
    if (normalized) set.add(normalized);
  }
  return [...set].sort((a, b) => {
    const ai = priority.indexOf(a);
    const bi = priority.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
  });
}

function cleanImageRef(raw) {
  let value = String(raw ?? "").trim();
  if (!value || /[\s$`{}<>]/.test(value)) return null;
  value = value.replace(/^docker(?:\.io)?\s+pull\s+/i, "").trim();
  value = value.replace(/@sha256:[a-f0-9]+$/i, "");
  return value || null;
}

function splitTag(ref) {
  const lastSlash = ref.lastIndexOf("/");
  const lastColon = ref.lastIndexOf(":");
  if (lastColon > lastSlash) {
    const repo = ref.slice(0, lastColon);
    const tag = ref.slice(lastColon + 1).trim();
    return { repo, tag: tag && !/[${}\s]/.test(tag) ? tag : "latest" };
  }
  return { repo: ref, tag: "latest" };
}

function parseImageString(raw) {
  const clean = cleanImageRef(raw);
  if (!clean) return null;
  const { repo, tag } = splitTag(clean);
  const parts = repo.split("/").filter(Boolean);
  if (!parts.length) return null;

  const first = parts[0].toLowerCase();
  if (first === "docker.io" || first === "index.docker.io" || first === "registry-1.docker.io") {
    const rest = parts.slice(1);
    if (!rest.length) return null;
    if (rest.length === 1) return { registry: "docker_hub", namespace: "library", repository: rest[0].toLowerCase(), tag };
    return { registry: "docker_hub", namespace: rest[0].toLowerCase(), repository: rest.slice(1).join("/").toLowerCase(), tag };
  }
  if (first === "ghcr.io" && parts.length >= 3) {
    return { registry: "ghcr", host: "ghcr.io", namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase(), tag };
  }
  if (first === "lscr.io" && parts.length >= 3) {
    return { registry: "lscr", host: "lscr.io", namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase(), tag };
  }
  if (first === "quay.io" && parts.length >= 3) {
    return { registry: "quay", host: "quay.io", namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase(), tag };
  }
  if (first === "registry.gitlab.com" && parts.length >= 3) {
    return { registry: "gitlab", host: "registry.gitlab.com", namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase(), tag };
  }
  if (first === "codeberg.org" && parts.length >= 3) {
    return { registry: "codeberg", host: "codeberg.org", namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase(), tag };
  }
  if (first.includes(".") || first.includes(":")) {
    if (parts.length < 2) return null;
    return { registry: "other", host: first, namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase() || parts[1].toLowerCase(), tag };
  }
  if (parts.length === 1) {
    return { registry: "docker_hub", namespace: "library", repository: parts[0].toLowerCase(), tag };
  }
  return { registry: "docker_hub", namespace: parts[0].toLowerCase(), repository: parts.slice(1).join("/").toLowerCase(), tag };
}

function parseDockerUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  let url;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "hub.docker.com") {
    if (parts[0] === "_" && parts[1]) {
      return { registry: "docker_hub", namespace: "library", repository: parts[1].toLowerCase(), tag: "latest" };
    }
    if (parts[0] === "r" && parts[1] && parts[2]) {
      return { registry: "docker_hub", namespace: parts[1].toLowerCase(), repository: parts[2].toLowerCase(), tag: "latest" };
    }
    if (parts[0] === "u" && parts[1] && parts[2]) {
      return { registry: "docker_hub", namespace: parts[1].toLowerCase(), repository: parts[2].toLowerCase(), tag: "latest" };
    }
    return null;
  }
  if (host === "ghcr.io" && parts.length >= 2) {
    return { registry: "ghcr", host: "ghcr.io", namespace: parts[0].toLowerCase(), repository: parts.slice(1).join("/").toLowerCase(), tag: "latest" };
  }
  if (host === "quay.io" && parts[0] === "repository" && parts.length >= 3) {
    return { registry: "quay", host: "quay.io", namespace: parts[1].toLowerCase(), repository: parts.slice(2).join("/").toLowerCase(), tag: "latest" };
  }
  if (host === "quay.io" && parts.length >= 2 && parts[0] !== "repository") {
    return { registry: "quay", host: "quay.io", namespace: parts[0].toLowerCase(), repository: parts.slice(1).join("/").toLowerCase(), tag: "latest" };
  }
  if (host === "github.com") {
    const idx = parts.indexOf("container");
    if (idx > 0) {
      if ((parts[0] === "orgs" || parts[0] === "users") && parts[1] && parts[idx + 1] === "package" && parts[idx + 2]) {
        return {
          registry: "ghcr",
          host: "ghcr.io",
          namespace: parts[1].toLowerCase(),
          repository: decodeURIComponent(parts[idx + 2]).toLowerCase(),
          tag: "latest",
        };
      }
      if (parts[2] === "pkgs" && parts[idx + 1]) {
        return {
          registry: "ghcr",
          host: "ghcr.io",
          namespace: parts[0].toLowerCase(),
          repository: decodeURIComponent(parts[idx + 1]).toLowerCase(),
          tag: "latest",
        };
      }
    }
  }
  return null;
}

export function parseDockerTarget(row) {
  const candidates = [
    row.docker_image,
    ...(Array.isArray(row.docker_images) ? row.docker_images : []),
  ];
  for (const image of candidates) {
    const parsed = parseImageString(image);
    if (parsed && /^[a-z0-9._-]+$/.test(parsed.namespace) && /^[a-z0-9._/-]+$/.test(parsed.repository)) {
      return parsed;
    }
  }
  const urlCandidates = [
    row.docker_url,
    ...(Array.isArray(row.docker_urls) ? row.docker_urls : []),
  ];
  for (const url of urlCandidates) {
    const parsed = parseDockerUrl(url);
    if (parsed && /^[a-z0-9._-]+$/.test(parsed.namespace) && /^[a-z0-9._/-]+$/.test(parsed.repository)) {
      return parsed;
    }
  }
  return null;
}

async function fetchJsonWithRetry(url, { headers = {}, timeoutMs = 15_000, fetchImpl = fetch, allowStatuses = [] } = {}) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetchImpl(url, {
        headers: { "User-Agent": "stack127-docker-registry-refresh/1.0", ...headers },
        redirect: headers.Authorization ? "error" : "follow",
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (allowStatuses.includes(response.status)) {
        return { status: response.status, data: null, headers: response.headers };
      }
      if (response.status === 429) {
        const retryAfterSec = Number(response.headers.get("retry-after"));
        const delayMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 15_000)
          : 1500 * 2 ** attempt;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, delayMs));
          continue;
        }
      }
      if (!response.ok) {
        const error = new Error(`HTTP ${response.status} for ${url}`);
        error.status = response.status;
        throw error;
      }
      return { status: response.status, data: await readBoundedJson(response, MAX_REGISTRY_JSON_BYTES), headers: response.headers };
    } catch (error) {
      const retryable = !error.status || error.status === 408 || error.status === 429 || error.status >= 500;
      if (attempt === 2 || !retryable) throw error;
      await new Promise((resolve) => setTimeout(resolve, 600 * 2 ** attempt));
    }
  }
}

function bytesToMb(bytes) {
  const numeric = Number(bytes);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  return Math.max(1, Math.round(numeric / (1024 * 1024)));
}

async function fetchDockerHubFacts(target, fetchImpl) {
  const repoPath = `${encodeURIComponent(target.namespace)}/${target.repository.split("/").map(encodeURIComponent).join("/")}`;
  const repoResp = await fetchJsonWithRetry(`https://hub.docker.com/v2/repositories/${repoPath}/`, { fetchImpl });
  const repo = repoResp.data;
  if (!repo || typeof repo !== "object") throw new Error("Empty Docker Hub repository response");

  const pullCount = Number.isInteger(repo.pull_count) && repo.pull_count >= 0 ? repo.pull_count : null;
  const starCount = Number.isInteger(repo.star_count) && repo.star_count >= 0 ? repo.star_count : null;
  const imageUpdatedAt = typeof repo.last_updated === "string" && !Number.isNaN(Date.parse(repo.last_updated))
    ? repo.last_updated
    : null;

  let tagObj = null;
  const tagResp = await fetchJsonWithRetry(
    `https://hub.docker.com/v2/repositories/${repoPath}/tags/${encodeURIComponent(target.tag)}`,
    { fetchImpl, allowStatuses: [404] },
  );
  if (tagResp.data?.images) {
    tagObj = tagResp.data;
  } else {
    const listResp = await fetchJsonWithRetry(
      `https://hub.docker.com/v2/repositories/${repoPath}/tags?page_size=10&ordering=last_updated`,
      { fetchImpl, allowStatuses: [404] },
    );
    const results = Array.isArray(listResp.data?.results) ? listResp.data.results : [];
    tagObj = results.find((item) => item.name === "latest")
      ?? results.find((item) => Array.isArray(item.images) && item.images.length > 0 && !/-(amd64|arm64|arm|386)$/i.test(item.name))
      ?? results.find((item) => Array.isArray(item.images) && item.images.length > 0)
      ?? null;
  }

  const images = Array.isArray(tagObj?.images) ? tagObj.images : [];
  const arches = sortArches(images.map((img) => img?.architecture));
  const amd64Img = images.find((img) => normalizeArch(img?.architecture) === "amd64" && Number(img?.size) > 0);
  const firstSizedImg = images.find((img) => Number(img?.size) > 0);
  const sizeMb = bytesToMb(amd64Img?.size ?? firstSizedImg?.size ?? tagObj?.full_size);

  return {
    docker_registry: target.registry,
    docker_pull_count: pullCount,
    docker_star_count: starCount,
    docker_arches: arches,
    docker_image_size_mb: sizeMb,
    docker_image_updated_at: tagObj?.last_updated ?? imageUpdatedAt,
  };
}

async function fetchOciManifestFacts({ tokenUrl, registryBase, repoPath, tag, registryName, fetchImpl }) {
  const tokenResp = await fetchJsonWithRetry(tokenUrl, { fetchImpl });
  const token = tokenResp.data?.token ?? tokenResp.data?.access_token;
  if (!token) throw new Error(`Missing anonymous OCI token for ${registryName}:${repoPath}`);
  const authHeader = { Authorization: `Bearer ${token}` };

  let manifestResp = await fetchJsonWithRetry(`${registryBase}/v2/${repoPath}/manifests/${encodeURIComponent(tag)}`, {
    headers: { ...authHeader, Accept: OCI_INDEX_ACCEPT },
    fetchImpl,
    allowStatuses: [404],
  });

  if (!manifestResp.data && tag !== "latest") {
    manifestResp = await fetchJsonWithRetry(`${registryBase}/v2/${repoPath}/manifests/latest`, {
      headers: { ...authHeader, Accept: OCI_INDEX_ACCEPT },
      fetchImpl,
      allowStatuses: [404],
    });
  }

  if (!manifestResp.data && tag === "latest") {
    // Some repos (e.g. Immich) publish :release or :main instead of :latest.
    for (const fallbackTag of ["release", "stable", "main"]) {
      manifestResp = await fetchJsonWithRetry(`${registryBase}/v2/${repoPath}/manifests/${fallbackTag}`, {
        headers: { ...authHeader, Accept: OCI_INDEX_ACCEPT },
        fetchImpl,
        allowStatuses: [404],
      });
      if (manifestResp.data) break;
    }
  }

  if (!manifestResp.data) {
    const error = new Error(`No public OCI manifest found for ${registryName}/${repoPath}:${tag}`);
    error.status = 404;
    throw error;
  }

  const mf = manifestResp.data;
  if (Array.isArray(mf.manifests)) {
    const valid = mf.manifests.filter((entry) => {
      const arch = normalizeArch(entry?.platform?.architecture);
      return arch !== null && entry?.annotations?.["vnd.docker.reference.type"] !== "attestation-manifest";
    });
    const arches = sortArches(valid.map((entry) => entry.platform.architecture));
    const preferred = valid.find((entry) => normalizeArch(entry.platform.architecture) === "amd64") ?? valid[0];
    let sizeMb = null;
    if (preferred?.digest) {
      const childResp = await fetchJsonWithRetry(`${registryBase}/v2/${repoPath}/manifests/${preferred.digest}`, {
        headers: { ...authHeader, Accept: OCI_MANIFEST_ACCEPT },
        fetchImpl,
        allowStatuses: [404],
      });
      const layers = Array.isArray(childResp.data?.layers) ? childResp.data.layers : [];
      const totalBytes = layers.reduce((sum, layer) => sum + (Number(layer?.size) || 0), 0);
      sizeMb = bytesToMb(totalBytes);
    }
    return {
      docker_registry: registryName,
      docker_pull_count: null,
      docker_star_count: null,
      docker_arches: arches,
      docker_image_size_mb: sizeMb,
      docker_image_updated_at: null,
    };
  }

  const layers = Array.isArray(mf.layers) ? mf.layers : [];
  const totalBytes = layers.reduce((sum, layer) => sum + (Number(layer?.size) || 0), 0);
  return {
    docker_registry: registryName,
    docker_pull_count: null,
    docker_star_count: null,
    docker_arches: [],
    docker_image_size_mb: bytesToMb(totalBytes),
    docker_image_updated_at: null,
  };
}

export async function fetchDockerRegistryFacts(target, { fetchImpl = fetch } = {}) {
  const repoPath = `${target.namespace}/${target.repository}`;
  if (target.registry === "docker_hub") {
    return fetchDockerHubFacts(target, fetchImpl);
  }
  if (target.registry === "lscr") {
    // lscr.io/linuxserver/* mirrors to Docker Hub for pulls/stars and ghcr.io for OCI manifests.
    let hubFacts = null;
    try {
      hubFacts = await fetchDockerHubFacts({ ...target, registry: "lscr" }, fetchImpl);
    } catch {
      hubFacts = null;
    }
    if (hubFacts && (hubFacts.docker_pull_count !== null || hubFacts.docker_arches.length > 0)) {
      return hubFacts;
    }
    return fetchOciManifestFacts({
      tokenUrl: `https://ghcr.io/token?scope=${encodeURIComponent(`repository:${repoPath}:pull`)}`,
      registryBase: "https://ghcr.io",
      repoPath,
      tag: target.tag,
      registryName: "lscr",
      fetchImpl,
    });
  }
  if (target.registry === "ghcr") {
    return fetchOciManifestFacts({
      tokenUrl: `https://ghcr.io/token?scope=${encodeURIComponent(`repository:${repoPath}:pull`)}`,
      registryBase: "https://ghcr.io",
      repoPath,
      tag: target.tag,
      registryName: "ghcr",
      fetchImpl,
    });
  }
  if (target.registry === "quay") {
    const oci = await fetchOciManifestFacts({
      tokenUrl: `https://quay.io/v2/auth?service=quay.io&scope=${encodeURIComponent(`repository:${repoPath}:pull`)}`,
      registryBase: "https://quay.io",
      repoPath,
      tag: target.tag,
      registryName: "quay",
      fetchImpl,
    });
    return oci;
  }
  if (target.registry === "gitlab") {
    return fetchOciManifestFacts({
      tokenUrl: `https://gitlab.com/jwt/auth?service=container_registry&scope=${encodeURIComponent(`repository:${repoPath}:pull`)}`,
      registryBase: "https://registry.gitlab.com",
      repoPath,
      tag: target.tag,
      registryName: "gitlab",
      fetchImpl,
    });
  }
  return {
    docker_registry: target.registry,
    docker_pull_count: null,
    docker_star_count: null,
    docker_arches: [],
    docker_image_size_mb: null,
    docker_image_updated_at: null,
  };
}
