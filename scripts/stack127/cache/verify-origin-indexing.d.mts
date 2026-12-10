export declare function inspectOriginIndexing(
  html: string,
  context: {
    path: string;
    page?: { is_indexable: boolean };
    published?: boolean;
    sitemapPages?: Array<{ slug: string; is_published: boolean; is_indexable: boolean }>;
    canonicalOrigin: string;
  },
): void;
export declare function verifyOriginContentRevision(
  html: string,
  path: string,
  rowUpdatedAt: Date | string,
): string | null;
