#!/usr/bin/env node

import { pathToFileURL } from "node:url";
import { parseArgs, numberArg } from "./lib/args.mjs";
import { withClient } from "./lib/db.mjs";
import { databaseOptions } from "./lib/environment.mjs";
import { normalizeAuthMethods, normalizeDefaultPort, normalizeGpuSupport } from "./lib/schema.mjs";
import { jobSummary } from "./lib/job-summary.mjs";

const INFRA_PORTS = new Set([5432, 3306, 6379, 27017, 9200, 5672, 11211, 2375, 2376]);

export function parsePortFromUnraidWebUi(webUi) {
  if (!webUi || typeof webUi !== "string") return null;
  const bracket = webUi.match(/\[PORT:(\d{1,5})\]/i);
  if (bracket) return normalizeDefaultPort(bracket[1]);
  const colon = webUi.match(/:(\d{2,5})(?:\/|$)/);
  if (colon) return normalizeDefaultPort(colon[1]);
  return null;
}

export function pickBestUnraidPort(webUis) {
  const counts = new Map();
  for (const webUi of webUis ?? []) {
    const port = parsePortFromUnraidWebUi(webUi);
    if (!port) continue;
    const num = Number(port);
    if (INFRA_PORTS.has(num)) continue;
    counts.set(port, (counts.get(port) ?? 0) + 1);
  }
  if (!counts.size) return null;
  const ranked = [...counts.entries()].sort((a, b) => {
    // Prefer dedicated app ports over generic 80/443 if both appear in templates.
    const aGeneric = a[0] === "80" || a[0] === "443" ? 1 : 0;
    const bGeneric = b[0] === "80" || b[0] === "443" ? 1 : 0;
    return aGeneric - bGeneric || b[1] - a[1] || Number(a[0]) - Number(b[0]);
  });
  return ranked[0][0];
}

export function parseComposeHomelabSpecs(composeText, { containerPortOnly = false } = {}) {
  if (!composeText || typeof composeText !== "string") {
    return { default_port: null, gpu_support: null, auth_methods: [] };
  }
  const text = composeText;
  let port = null;

  // 1. Long-syntax compose ports: prefer container `target:` (upstream listening port)
  // over host `published:` (appliance catalogs like CasaOS remap host ports).
  const targetMatch = text.match(/^\s*(?:-\s*)?target:\s*["']?(\d{1,5})["']?\s*$/m);
  if (targetMatch) {
    const num = Number(targetMatch[1]);
    if (!INFRA_PORTS.has(num)) port = normalizeDefaultPort(num);
  }
  if (!port && !containerPortOnly) {
    const publishedMatch = text.match(/^\s*(?:-\s*)?published:\s*["']?(\d{1,5})["']?\s*$/m);
    if (publishedMatch) {
      const num = Number(publishedMatch[1]);
      if (!INFRA_PORTS.has(num)) port = normalizeDefaultPort(num);
    }
  }

  // 2. Short-syntax compose ports: - "8080:8080" or - 127.0.0.1:2283:2283/tcp
  if (!port) {
    const portBlockMatches = [...text.matchAll(/^\s*-\s*["']?(?:(?:\d{1,3}\.){3}\d{1,3}:|\$\{[^}]+\}:)?(\d{1,5}):(\d{1,5})(?:\/(?:tcp|udp))?["']?\s*(?:#.*)?$/gm)];
    for (const match of portBlockMatches) {
      const hostPort = Number(match[1]);
      const containerPort = Number(match[2]);
      if (INFRA_PORTS.has(hostPort) || INFRA_PORTS.has(containerPort)) continue;
      port = normalizeDefaultPort(containerPortOnly ? containerPort : hostPort);
      if (port) break;
    }
  }

  // 3. Env-default compose port: - "${APP_PORT:-3000}:3000"
  if (!port) {
    const envPort = text.match(/^\s*-\s*["']?\$\{[A-Z0-9_]+:-(\d{1,5})\}:(\d{1,5})/m);
    if (envPort) {
      const hostNum = Number(envPort[1]);
      const containerNum = Number(envPort[2]);
      const chosen = containerPortOnly ? containerNum : hostNum;
      if (!INFRA_PORTS.has(chosen)) port = normalizeDefaultPort(chosen);
    }
  }

  // 4. GPU signals in compose files.
  let gpuSupport = null;
  if (
    /driver:\s*["']?nvidia["']?/i.test(text)
    || /runtime:\s*["']?nvidia["']?/i.test(text)
    || /capabilities:\s*\[[^\]]*gpu[^\]]*\]/i.test(text)
    || /\/dev\/dri\b/i.test(text)
    || /\/dev\/kfd\b/i.test(text)
    || /NVIDIA_VISIBLE_DEVICES|CUDA_VISIBLE_DEVICES|ROCM_VISIBLE_DEVICES/i.test(text)
  ) {
    gpuSupport = "optional";
  }

  // 5. Auth / SSO env variables in compose files.
  const auth = [];
  if (/\b(?:OIDC_|OPENID_)/i.test(text)) auth.push("oidc");
  if (/\bOAUTH2?_(?:CLIENT_ID|ISSUER|PROVIDER|REDIRECT)/i.test(text)) auth.push("oauth2");
  if (/\bLDAP_(?:URL|HOST|URI|SERVER|BIND|BASE_DN)/i.test(text)) auth.push("ldap");
  if (/\bSAML_(?:IDP|ENTITY_ID|SSO|CERT|METADATA)/i.test(text)) auth.push("saml");
  if (/\b(?:FORWARD_AUTH|REMOTE_USER|AUTH_HEADER|TRUSTED_PROXY_HEADER)/i.test(text)) auth.push("proxy");

  return {
    default_port: port,
    gpu_support: gpuSupport,
    auth_methods: normalizeAuthMethods(auth),
  };
}

export function extractAuthFromTextAndTopics({ topics = [], texts = [] }) {
  const auth = [];
  const lowerTopics = new Set((topics ?? []).map((t) => String(t).toLowerCase()));
  if (lowerTopics.has("oidc") || lowerTopics.has("openid-connect") || lowerTopics.has("openid")) auth.push("oidc");
  if (lowerTopics.has("oauth2") || lowerTopics.has("oauth")) auth.push("oauth2");
  if (lowerTopics.has("ldap") || lowerTopics.has("active-directory")) auth.push("ldap");
  if (lowerTopics.has("saml") || lowerTopics.has("saml2")) auth.push("saml");
  if (lowerTopics.has("2fa") || lowerTopics.has("totp") || lowerTopics.has("mfa")) auth.push("2fa");
  if (lowerTopics.has("webauthn") || lowerTopics.has("passkeys") || lowerTopics.has("fido2")) auth.push("passkeys");

  const combined = texts.filter(Boolean).join("\n");
  if (combined) {
    if (/\b(?:oidc|openid\s+connect)\b/i.test(combined)) auth.push("oidc");
    if (/\boauth\s*2(?:\.0)?\b/i.test(combined)) auth.push("oauth2");
    if (/\b(?:ldap|active\s+directory)\b/i.test(combined)) auth.push("ldap");
    if (/\bsaml(?:\s*2(?:\.0)?)?\b/i.test(combined)) auth.push("saml");
    if (/\b(?:2fa|totp|two-factor\s+auth(?:entication)?)\b/i.test(combined)) auth.push("2fa");
    if (/\b(?:webauthn|passkeys?|fido2)\b/i.test(combined)) auth.push("passkeys");
  }
  return normalizeAuthMethods(auth);
}

export function extractGpuFromTextAndTopics({ topics = [], texts = [], extraParams = [] }) {
  const params = extraParams.filter(Boolean).join("\n");
  if (/--gpus\s+all|--runtime=nvidia|--device=\/dev\/dri|--device=\/dev\/kfd/i.test(params)) {
    return "optional";
  }
  const combined = texts.filter(Boolean).join("\n");
  if (/\b(?:requires?\s+(?:an?\s+)?(?:nvidia|amd|cuda|rocm)?\s*gpu|gpu\s+is\s+required)\b/i.test(combined)) {
    return "required";
  }
  if (/\b(?:hardware\s+(?:transcoding|acceleration)|nvidia\s+gpu|cuda\s+support|intel\s+quicksync|va-?api|rocm\s+support|gpu\s+acceleration)\b/i.test(combined)) {
    return "optional";
  }
  const lowerTopics = new Set((topics ?? []).map((t) => String(t).toLowerCase()));
  if (lowerTopics.has("cuda") || lowerTopics.has("rocm") || lowerTopics.has("gpu") || lowerTopics.has("nvidia")) {
    return "optional";
  }
  return null;
}

function toRawGithubUrl(url) {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (/^https:\/\/raw\.githubusercontent\.com\//i.test(trimmed)) return trimmed;
  const match = trimmed.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (match) return `https://raw.githubusercontent.com/${match[1]}/${match[2]}/${match[3]}`;
  return null;
}

async function fetchComposeText(url, fetchImpl) {
  const rawUrl = toRawGithubUrl(url);
  if (!rawUrl || !/\.(?:ya?ml)$/i.test(rawUrl)) return null;
  try {
    const response = await fetchImpl(rawUrl, {
      headers: { "User-Agent": "stack127-homelab-specs/1.0" },
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok || !response.body) return null;
    const reader = response.body.getReader();
    const chunks = [];
    let bytes = 0;
    const maxBytes = 128 * 1024;
    try {
      while (bytes < maxBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        bytes += value.length;
      }
    } finally {
      await reader.cancel().catch(() => {});
    }
    return Buffer.concat(chunks.map((c) => Buffer.from(c))).subarray(0, maxBytes).toString("utf8");
  } catch {
    return null;
  }
}

export async function assertHomelabSpecsSchema(client) {
  const result = await client.query(`
    select count(*) = 3 as available
    from pg_attribute
    where attrelid = 'public.self_host_apps'::regclass
      and attname in ('default_port', 'gpu_support', 'auth_methods')
      and not attisdropped
  `);
  if (result.rows[0]?.available !== true) {
    throw new Error("Homelab spec columns are missing (apply migration 20261214180000_self_host_telemetry_data_layer.sql first).");
  }
}

function isApplianceCatalogComposeUrl(url) {
  return /getumbrel\/umbrel-apps|IceWhaleTech\/CasaOS-AppStore/i.test(String(url ?? ""));
}

export async function backfillHomelabSpecs(client, args, { fetchImpl = fetch } = {}) {
  await assertHomelabSpecsSchema(client);
  const dryRun = Boolean(args["dry-run"]) || !args.apply;
  const fetchCompose = Boolean(args["fetch-compose"]);
  const concurrency = Math.max(1, Math.min(numberArg(args, "concurrency", 8), 16));
  const limit = numberArg(args, "limit", 10000);

  // Only read verified install options (self_host_app_install_options); never query unverified candidates.
  const appsRes = await client.query(`
    select
      a.id, a.slug, a.summary, a.compose_url, a.github_topics, a.source_topics,
      a.default_port, a.gpu_support, a.auth_methods,
      i.compose_urls,
      i.catalog_sources
    from public.self_host_apps a
    left join public.self_host_app_install_options i on i.app_id = a.id
    where a.published = true and a.self_hosting_status = 'self_hostable'
    order by a.popularity_score desc nulls last, a.slug
    limit $1
  `, [limit]);

  let portsFilled = 0;
  let gpuFilled = 0;
  let authFilled = 0;
  let rowsUpdated = 0;
  let composeFetched = 0;

  const updates = [];
  const needComposeFetch = [];

  for (const app of appsRes.rows) {
    const sources = Array.isArray(app.catalog_sources) ? app.catalog_sources : [];
    let port = app.default_port ? normalizeDefaultPort(app.default_port) : null;
    let gpu = app.gpu_support ? normalizeGpuSupport(app.gpu_support) : null;
    const authSet = new Set(normalizeAuthMethods(app.auth_methods));

    const extraParams = [];
    const texts = [app.summary];
    const unraidWebUis = [];
    let casaosTargetPort = null;

    const catalogComposeUrls = [];
    for (const entry of sources) {
      const payload = entry?.payload;
      if (!payload || typeof payload !== "object") continue;
      if (typeof payload.compose_url === "string" && payload.compose_url.trim()) {
        catalogComposeUrls.push(payload.compose_url.trim());
      }
      if (entry.source === "unraid_apps") {
        const unraidApp = payload.app ?? payload;
        if (unraidApp?.WebUI) unraidWebUis.push(String(unraidApp.WebUI));
        if (unraidApp?.ExtraParams) extraParams.push(String(unraidApp.ExtraParams));
        if (unraidApp?.Overview) texts.push(String(unraidApp.Overview));
      } else if (entry.source === "casaos_apps" && typeof payload.compose === "string") {
        // Appliance catalogs remap host ports; only trust the container's `target:` port.
        const parsed = parseComposeHomelabSpecs(payload.compose, { containerPortOnly: true });
        if (!casaosTargetPort && parsed.default_port) casaosTargetPort = parsed.default_port;
        if (!gpu && parsed.gpu_support) gpu = parsed.gpu_support;
        for (const a of parsed.auth_methods) authSet.add(a);
      } else if (entry.source === "umbrel_apps" && typeof payload.manifest === "string") {
        texts.push(payload.manifest);
      } else if (entry.source === "truenas_apps" && typeof payload.raw?.app_readme === "string") {
        texts.push(payload.raw.app_readme);
      }
    }

    // Priority: Unraid container WebUI port > official upstream Compose > CasaOS container target port.
    // Never use Umbrel's `port:` field (UmbrelOS assigns random collision-free host ports).
    if (!port) port = pickBestUnraidPort(unraidWebUis);

    const topics = [...(app.github_topics ?? []), ...(app.source_topics ?? [])];
    if (!gpu) gpu = extractGpuFromTextAndTopics({ topics, texts, extraParams });
    for (const a of extractAuthFromTextAndTopics({ topics, texts })) authSet.add(a);

    const allComposeUrls = [...new Set([
      app.compose_url,
      ...(Array.isArray(app.compose_urls) ? app.compose_urls : []),
      ...catalogComposeUrls,
    ].filter(Boolean))];
    const composeUrl = allComposeUrls.find((u) => !isApplianceCatalogComposeUrl(u)) ?? allComposeUrls[0] ?? null;
    if (fetchCompose && composeUrl && (!port || !gpu || authSet.size === 0)) {
      needComposeFetch.push({ app, port, casaosTargetPort, gpu, authSet, composeUrl });
    } else {
      updates.push({ app, port: port ?? casaosTargetPort, gpu, auth: [...authSet] });
    }
  }

  // Optional remote fetch for GitHub raw docker-compose.yml files (bounded chunks).
  for (let i = 0; i < needComposeFetch.length; i += concurrency) {
    const chunk = needComposeFetch.slice(i, i + concurrency);
    const resolved = await Promise.all(
      chunk.map(async (item) => {
        const composeText = await fetchComposeText(item.composeUrl, fetchImpl);
        if (composeText) {
          composeFetched += 1;
          const appliance = isApplianceCatalogComposeUrl(item.composeUrl);
          const parsed = parseComposeHomelabSpecs(composeText, { containerPortOnly: appliance });
          if (!item.port && parsed.default_port) item.port = parsed.default_port;
          if (!item.gpu && parsed.gpu_support) item.gpu = parsed.gpu_support;
          for (const a of parsed.auth_methods) item.authSet.add(a);
        }
        return { app: item.app, port: item.port ?? item.casaosTargetPort, gpu: item.gpu, auth: [...item.authSet] };
      }),
    );
    updates.push(...resolved);
  }

  const pendingWrites = [];
  for (const item of updates) {
    const nextPort = item.app.default_port ?? item.port;
    const nextGpu = item.app.gpu_support ?? item.gpu;
    const nextAuth = normalizeAuthMethods([...(item.app.auth_methods ?? []), ...item.auth]);

    const portChanged = nextPort && nextPort !== item.app.default_port;
    const gpuChanged = nextGpu && nextGpu !== item.app.gpu_support;
    const authChanged = nextAuth.length > (item.app.auth_methods?.length ?? 0);

    if (portChanged) portsFilled += 1;
    if (gpuChanged) gpuFilled += 1;
    if (authChanged) authFilled += 1;

    if (portChanged || gpuChanged || authChanged) {
      rowsUpdated += 1;
      pendingWrites.push({
        id: item.app.id,
        default_port: nextPort,
        gpu_support: nextGpu,
        auth_methods: nextAuth,
      });
    }
  }

  // Commit in short 250-row bulk transactions so row locks stay brief and never time out.
  const WRITE_CHUNK = 250;
  if (!dryRun) {
    for (let i = 0; i < pendingWrites.length; i += WRITE_CHUNK) {
      const slice = pendingWrites.slice(i, i + WRITE_CHUNK);
      await client.query("begin");
      try {
        await client.query(
          `
            update public.self_host_apps app
            set
              default_port = coalesce(app.default_port, v.default_port),
              gpu_support = coalesce(app.gpu_support, v.gpu_support),
              auth_methods = v.auth_methods
            from jsonb_to_recordset($1::jsonb) as v(id uuid, default_port text, gpu_support text, auth_methods text[])
            where app.id = v.id
          `,
          [JSON.stringify(slice)],
        );
        await client.query("commit");
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw error;
      }
    }
  }

  const report = {
    dry_run: dryRun,
    apps_scanned: appsRes.rows.length,
    compose_files_fetched: composeFetched,
    rows_updated: rowsUpdated,
    ports_filled: portsFilled,
    gpu_filled: gpuFilled,
    auth_filled: authFilled,
  };
  jobSummary("Deterministic homelab specs backfill", {
    "Apps scanned": appsRes.rows.length,
    "Compose fetched": composeFetched,
    "Rows updated": rowsUpdated,
    "Ports filled": portsFilled,
    "GPU filled": gpuFilled,
    "Auth filled": authFilled,
    "Dry run": dryRun,
  }, []);
  console.log(JSON.stringify(report, null, 2));
  return report;
}

async function main() {
  const args = parseArgs();
  const dbUrl = args.environment ? databaseOptions(args) : args["database-url"];
  await withClient((client) => backfillHomelabSpecs(client, args), dbUrl);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
