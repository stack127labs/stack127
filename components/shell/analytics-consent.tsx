"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { X } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  ANALYTICS_CONSENT_STORAGE_KEY,
  type AnalyticsConsent,
  buildAnalyticsPageLocation,
  buildAnalyticsPageReferrer,
  buildGoogleAnalyticsConsentState,
  isGoogleAnalyticsAllowedHost,
  isGoogleAnalyticsCookieName,
  parseAnalyticsConsent,
  serializeAnalyticsConsent,
} from "@/lib/google-analytics";

const openSettingsEvent = "stack127:open-analytics-settings";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

function getGtag() {
  window.dataLayer = window.dataLayer ?? [];
  window.gtag =
    window.gtag ??
    function gtag() {
      // Google reads gtag commands as Arguments objects rather than arrays.
      // biome-ignore lint/complexity/noArguments: required by Google Tag Manager's dataLayer queue
      window.dataLayer?.push(arguments);
    };
  return window.gtag;
}

function setAnalyticsDisabled(measurementId: string, disabled: boolean) {
  const target = window as unknown as Record<string, unknown>;
  target[`ga-disable-${measurementId}`] = disabled;
}

function clearGoogleAnalyticsCookies() {
  const cookieNames = document.cookie
    .split(";")
    .map((part) => part.trim().split("=", 1)[0])
    .filter(isGoogleAnalyticsCookieName);

  if (cookieNames.length === 0) return;

  const hostname = window.location.hostname;
  const cookieDomains = new Set([hostname]);
  if (hostname === "stack127.com" || hostname.endsWith(".stack127.com")) {
    cookieDomains.add("stack127.com");
  }
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  for (const name of cookieNames) {
    // biome-ignore lint/suspicious/noDocumentCookie: intentional deletion of GA cookies on opt-out
    document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
    if (secure) {
      // biome-ignore lint/suspicious/noDocumentCookie: clear Secure-scoped GA cookies on HTTPS
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${secure}`;
    }
    for (const domain of cookieDomains) {
      // biome-ignore lint/suspicious/noDocumentCookie: clear domain-scoped GA cookies on opt-out
      document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${domain}; SameSite=Lax`;
      if (secure) {
        // biome-ignore lint/suspicious/noDocumentCookie: clear domain+Secure GA cookies on HTTPS
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${domain}; SameSite=Lax${secure}`;
      }
    }
  }
}

function storeConsent(choice: AnalyticsConsent) {
  try {
    window.localStorage.setItem(ANALYTICS_CONSENT_STORAGE_KEY, serializeAnalyticsConsent(choice));
  } catch {
    // The choice still applies for this session when storage is unavailable.
  }
}

/** Footer trigger that reopens the analytics consent card so visitors can change their choice. */
export function AnalyticsConsentButton() {
  return (
    <button onClick={() => window.dispatchEvent(new Event(openSettingsEvent))} type="button">
      Consent
    </button>
  );
}

/**
 * Strict opt-in Google Analytics 4 tag + compact bottom-right consent card (Option A).
 * Never loads gtag/js until the visitor clicks Allow; strips URL query/hash before sending.
 */
export function GoogleAnalyticsConsent({ measurementId }: { measurementId: string }) {
  const pathname = usePathname();
  const headingId = useId();
  const [choice, setChoice] = useState<AnalyticsConsent | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shouldLoadTag, setShouldLoadTag] = useState(false);
  const initialized = useRef(false);
  const lastTrackedPath = useRef<string | null>(null);
  const lastTrackedLocation = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const closeSettings = useCallback(() => {
    const focusWasInsideCard =
      cardRef.current !== null &&
      document.activeElement instanceof Node &&
      cardRef.current.contains(document.activeElement);
    setSettingsOpen(false);
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener?.isConnected) {
      window.requestAnimationFrame(() => opener.focus());
    } else if (focusWasInsideCard) {
      window.requestAnimationFrame(() => {
        document.getElementById("content")?.focus({ preventScroll: true });
      });
    }
  }, []);

  useEffect(() => {
    let savedChoice: AnalyticsConsent | null = null;
    try {
      savedChoice = parseAnalyticsConsent(
        window.localStorage.getItem(ANALYTICS_CONSENT_STORAGE_KEY),
      );
    } catch {
      savedChoice = null;
    }
    const allowedHost = isGoogleAnalyticsAllowedHost(window.location.hostname);
    setChoice(savedChoice);
    setAnalyticsDisabled(measurementId, !allowedHost || savedChoice !== "granted");
    setHydrated(true);

    function onStorage(event: StorageEvent) {
      if (event.key !== ANALYTICS_CONSENT_STORAGE_KEY) return;
      const next = parseAnalyticsConsent(event.newValue);
      if (next === "denied") {
        if (initialized.current) {
          getGtag()("consent", "update", buildGoogleAnalyticsConsentState("denied"));
        }
        setAnalyticsDisabled(measurementId, true);
        clearGoogleAnalyticsCookies();
        lastTrackedPath.current = null;
        lastTrackedLocation.current = null;
      } else if (next === "granted") {
        setAnalyticsDisabled(measurementId, !allowedHost);
      }
      setChoice(next);
      if (next !== null) setSettingsOpen(false);
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [measurementId]);

  useEffect(() => {
    function openSettings() {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setSettingsOpen(true);
      window.requestAnimationFrame(() => headingRef.current?.focus());
    }
    window.addEventListener(openSettingsEvent, openSettings);
    return () => window.removeEventListener(openSettingsEvent, openSettings);
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (
        cardRef.current &&
        event.target instanceof Node &&
        !cardRef.current.contains(event.target)
      ) {
        return;
      }
      closeSettings();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeSettings, settingsOpen]);

  useEffect(() => {
    if (choice !== "granted") return;
    if (!isGoogleAnalyticsAllowedHost(window.location.hostname)) {
      setAnalyticsDisabled(measurementId, true);
      return;
    }

    const pageLocation = buildAnalyticsPageLocation(window.location.origin, pathname);
    if (!pageLocation) return;

    const gtag = getGtag();
    const pageReferrer =
      lastTrackedLocation.current ?? buildAnalyticsPageReferrer(document.referrer);
    setAnalyticsDisabled(measurementId, false);

    if (!initialized.current) {
      gtag("consent", "default", buildGoogleAnalyticsConsentState("granted"));
      gtag("set", "ads_data_redaction", true);
      gtag("js", new Date());
      initialized.current = true;
      setShouldLoadTag(true);
    } else {
      gtag("consent", "update", buildGoogleAnalyticsConsentState("granted"));
    }

    gtag("set", {
      page_location: pageLocation,
      page_referrer: pageReferrer,
    });
    gtag("config", measurementId, {
      allow_ad_personalization_signals: false,
      allow_google_signals: false,
      page_location: pageLocation,
      page_referrer: pageReferrer,
      send_page_view: false,
    });

    if (lastTrackedPath.current !== pathname) {
      gtag("event", "page_view", {
        page_location: pageLocation,
        page_path: pathname,
        page_referrer: pageReferrer,
        page_title: document.title,
      });
      lastTrackedPath.current = pathname;
      lastTrackedLocation.current = pageLocation;
    }
  }, [choice, measurementId, pathname]);

  function allowAnalytics() {
    storeConsent("granted");
    setChoice("granted");
    closeSettings();
  }

  function declineAnalytics() {
    if (initialized.current) {
      getGtag()("consent", "update", buildGoogleAnalyticsConsentState("denied"));
    }
    storeConsent("denied");
    setAnalyticsDisabled(measurementId, true);
    clearGoogleAnalyticsCookies();
    lastTrackedPath.current = null;
    lastTrackedLocation.current = null;
    setChoice("denied");
    closeSettings();
  }

  const showConsent = hydrated && (choice === null || settingsOpen);

  return (
    <>
      {shouldLoadTag ? (
        <Script
          data-stack127-analytics="google"
          id="stack127-google-analytics"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
          strategy="afterInteractive"
        />
      ) : null}

      {showConsent ? (
        <section
          aria-labelledby={headingId}
          className="fixed inset-x-3 bottom-[calc(var(--tabbar-height)+var(--safe-bottom)+12px)] z-30 mx-auto w-auto max-w-[21.5rem] rounded-lg border border-line-strong bg-surface p-3.5 text-fg shadow-float md:inset-x-auto md:right-4 md:bottom-4 md:mx-0 md:w-[21.5rem]"
          data-consent-card=""
          ref={cardRef}
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              className="font-display text-sm font-semibold tracking-[-0.01em] text-fg focus:outline-none"
              id={headingId}
              ref={headingRef}
              tabIndex={settingsOpen ? -1 : undefined}
            >
              {settingsOpen ? "Analytics settings" : "Analytics cookies"}
            </h2>
            <div className="flex items-center gap-1.5">
              {settingsOpen && choice !== null ? (
                <span
                  className={
                    choice === "granted"
                      ? "rounded border border-line px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none text-success"
                      : "rounded border border-line px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none text-faint"
                  }
                >
                  {choice === "granted" ? "on" : "off"}
                </span>
              ) : (
                <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none text-faint">
                  optional
                </span>
              )}
              {settingsOpen ? (
                <button
                  aria-label="Close analytics settings"
                  className="inline-flex size-6 items-center justify-center rounded-md text-muted transition hover:bg-surface-2 hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-text"
                  onClick={closeSettings}
                  type="button"
                >
                  <X aria-hidden className="size-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <p className="mt-2 text-[0.8125rem] leading-[1.5] text-muted">
            Allow Google Analytics cookies to help us see which tools get used. Tool inputs are
            never sent.{" "}
            <Link
              className="text-fg underline decoration-line-strong underline-offset-3 hover:decoration-current"
              href="/privacy"
            >
              Privacy
            </Link>
          </p>

          <div className="mt-3 flex items-center justify-end gap-2">
            <Button onClick={declineAnalytics} size="sm" variant="secondary">
              Decline
            </Button>
            <Button onClick={allowAnalytics} size="sm" variant="primary">
              Allow
            </Button>
          </div>
        </section>
      ) : null}
    </>
  );
}
