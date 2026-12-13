import { validateSummary } from "./summary-rules.mjs";
import { isManagedMediaUrl } from "../../stack127/media/storage.mjs";
import { hasCompleteResourceEstimate } from "./resource-review.mjs";

// Publication QA rules shared by qa-gate.mjs and the publish pipeline, so a
// pre-write check and the post-publish gate can never drift apart.
export const dockerHighRiskPattern =
  /(^|\/)(\.github|\.ci|\.devcontainer|dev|vendor|test|tests|testing|ci|e2e(?:[-_][^/]*)?|fixtures?|examples?|docker-compose-examples|test-infrastructure|tests_integration)(\/|$)|devcontainer|dev-container|compose\.dev|docker-compose\.dev|docker-compose[-.]ci|compose[-.]ci|example|gitpod|\.ddev/i;

export function iconBlockers(row) {
  return isManagedMediaUrl(row.icon_url, { directory: "self-host-apps", kind: "icons" })
    ? []
    : ["icon_not_managed"];
}

export function summaryBlockers(row) {
  const issues = [];
  const text = String(row.summary ?? "").trim();
  const result = validateSummary(text);

  if (!text) issues.push("summary_missing");
  if (result.errors.some((error) => error.includes("required"))) issues.push("summary_missing");
  if (/^(and|or)\s/i.test(text)) issues.push("summary_bad_start");
  if (/^the official (source code )?repository\b/i.test(text)) issues.push("summary_bad_start");
  if (/^mirror of\b/i.test(text)) issues.push("summary_mirror_text");
  if (/^[^A-Za-z0-9]+/.test(text)) issues.push("summary_broken_text");
  if (/\bis an? (app|tool|platform|solution)\.?$/i.test(text)) issues.push("summary_generic_tail");

  return issues;
}

// Record-level consistency rules that need no resource estimate or icon.
export function consistencyBlockers(row) {
  const issues = [];
  const databaseTypes = Array.isArray(row.database_types) ? row.database_types : [];
  if (
    row.requires_database === false &&
    databaseTypes.length > 0 &&
    !(databaseTypes.length === 1 && databaseTypes[0] === "sqlite")
  ) {
    issues.push("database_contradiction");
  }
  if ((row.requires_database === null || row.requires_database === undefined) && databaseTypes.length > 0) {
    issues.push("database_types_without_requirement");
  }
  if (row.docker_url && dockerHighRiskPattern.test(row.docker_url)) issues.push("docker_high_risk_url");
  if (
    row.docker_support === "official" &&
    !row.docker_image &&
    !row.docker_url &&
    !row.compose_url &&
    !row.install_docs_url
  ) {
    issues.push("official_docker_without_image_or_docs");
  }
  if (row.source_model === "closed_source" && (!row.website_url || !row.publisher_name)) {
    issues.push("closed_source_without_official_identity");
  }
  if (
    ["open_source", "source_available"].includes(row.source_model) &&
    (!row.source_code_url || !row.license || String(row.license).toLowerCase() === "unknown")
  ) {
    issues.push("source_project_without_code_or_license");
  }
  return issues;
}

export function rowBlockers(row) {
  const issues = [];
  issues.push(...iconBlockers(row));
  issues.push(...summaryBlockers(row));

  if (!hasCompleteResourceEstimate(row, "ram")) issues.push("ram_estimate_missing");
  if (!hasCompleteResourceEstimate(row, "storage")) issues.push("storage_estimate_missing");

  issues.push(...consistencyBlockers(row));
  return [...new Set(issues)];
}

// Columns qa-gate reads; the publish pipeline reuses them for its focused check.
export const qaRowSelect = `
  self_host_apps.id,
  slug, name, summary, icon_url, source_code_url, website_url, docs_url, install_docs_url,
  docker_url, docker_image, compose_url, license, source_model, publisher_name, published,
  self_hosting_status, requires_database, database_types, docker_support,
  resource.ram_estimate_min_mb, resource.ram_estimate_max_mb, resource.ram_estimate_kind,
  resource.ram_estimate_confidence, resource.ram_estimate_basis, resource.ram_source_urls,
  resource.storage_estimate_min_gb, resource.storage_estimate_max_gb, resource.storage_estimate_kind,
  resource.storage_estimate_confidence, resource.storage_estimate_basis, resource.storage_source_urls`;
