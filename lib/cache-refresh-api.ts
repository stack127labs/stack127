import type { SelfHostAppsSearchResponse } from "./self-host-apps/types.ts";

export type ApiRefreshVerifierDeps = {
  isPagePublished: (slug: string) => Promise<boolean>;
  loadSelfHostSearchDefault: () => Promise<SelfHostAppsSearchResponse>;
  loadResourcePlannerApp: (slug: string) => Promise<unknown | null>;
};

const RESOURCE_PLANNER_APP_PATH = /^\/api\/resource-planner-app\/([a-z0-9-]+)$/;
const SELF_HOST_DETAIL_PATH = /^\/api\/self-host-apps\/([a-z0-9-]+)$/;
const APP_DIRECTORY_INDEX_PATH = /^\/api\/app-directories\/([a-z0-9-]+)\/index$/;

/**
 * Resolve the expected JSON payload for `/api/cache/refresh`.
 * Returns `null` when the route should answer 404, or `undefined` when unsupported.
 */
export async function resolveApiRefreshExpected(
  path: string,
  deps: ApiRefreshVerifierDeps,
): Promise<unknown> {
  if (path === "/api/self-host-apps/search") {
    const visible = await deps.isPagePublished("self-host-apps");
    return visible ? await deps.loadSelfHostSearchDefault() : null;
  }

  const plannerMatch = RESOURCE_PLANNER_APP_PATH.exec(path);
  if (plannerMatch) {
    const slug = plannerMatch[1];
    if (slug.length > 100) return null;
    const visible = await deps.isPagePublished("self-hosted-app-resource-planner");
    return visible ? await deps.loadResourcePlannerApp(slug) : null;
  }

  // Known directory APIs still awaiting migration to stack127UI currently answer 404.
  if (
    path === "/api/cli-apps/index" ||
    SELF_HOST_DETAIL_PATH.test(path) ||
    APP_DIRECTORY_INDEX_PATH.test(path)
  ) {
    return null;
  }

  return undefined;
}
