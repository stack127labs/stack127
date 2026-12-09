// Addresses of the ad network pages, the same as stack127's.

/** The checker page for one site. */
export const checkerHref = (domain: string) =>
  `/ad-network-checker?site=${encodeURIComponent(domain)}`;
