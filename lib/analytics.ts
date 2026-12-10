import { isIP } from "node:net";

type AnalyticsEnvironment = {
  UMAMI_URL?: string;
  UMAMI_WEBSITE_ID?: string;
};

type PragnaticsEnvironment = {
  PRAGNATICS_URL?: string;
  PRAGNATICS_SITE_ID?: string;
};

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const pragnaticsSiteIdPattern = /^[A-Za-z0-9_-]{12,64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function prepareUmamiEventBody(body: string, headers: Headers) {
  const clientIp = headers.get("cf-connecting-ip")?.trim();

  if (!clientIp || isIP(clientIp) === 0) {
    return body;
  }

  try {
    const event: unknown = JSON.parse(body);

    if (!isRecord(event) || !isRecord(event.payload)) {
      return body;
    }

    return JSON.stringify({
      ...event,
      payload: {
        ...event.payload,
        ip: clientIp,
      },
    });
  } catch {
    return body;
  }
}

function getUmamiBaseUrl(urlValue?: string) {
  if (!urlValue) {
    return null;
  }

  try {
    const url = new URL(urlValue.trim());

    if (url.protocol !== "https:") {
      return null;
    }

    return url.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function getUmamiUpstreamUrls(
  environment: Pick<AnalyticsEnvironment, "UMAMI_URL"> = {
    UMAMI_URL: process.env.UMAMI_URL,
  },
) {
  const baseUrl = getUmamiBaseUrl(environment.UMAMI_URL);

  if (!baseUrl) {
    return null;
  }

  return {
    eventUrl: `${baseUrl}/api/send`,
    scriptUrl: `${baseUrl}/script.js`,
  };
}

export function getUmamiConfig(
  environment: AnalyticsEnvironment = {
    UMAMI_URL: process.env.UMAMI_URL,
    UMAMI_WEBSITE_ID: process.env.UMAMI_WEBSITE_ID,
  },
) {
  const baseUrl = getUmamiBaseUrl(environment.UMAMI_URL);
  const websiteId = environment.UMAMI_WEBSITE_ID?.trim();

  if (!baseUrl || !websiteId || !uuidPattern.test(websiteId)) {
    return null;
  }

  return {
    scriptUrl: "/vitals/core.js",
    websiteId,
  };
}

export function getPragnaticsConfig(
  environment: PragnaticsEnvironment = {
    PRAGNATICS_URL: process.env.PRAGNATICS_URL,
    PRAGNATICS_SITE_ID: process.env.PRAGNATICS_SITE_ID,
  },
) {
  const baseUrl = getUmamiBaseUrl(environment.PRAGNATICS_URL);
  const siteId = environment.PRAGNATICS_SITE_ID?.trim();

  if (!baseUrl || !siteId || !pragnaticsSiteIdPattern.test(siteId)) {
    return null;
  }

  return {
    scriptUrl: baseUrl.endsWith(".js") ? baseUrl : `${baseUrl}/p.js`,
    siteId,
  };
}
