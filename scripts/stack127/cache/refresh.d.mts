export declare function selectRevalidationBatch<T extends { entity_type: string }>(
  events: readonly T[],
): T[];
export declare function refreshTargets<T>(
  targets: { verifyPaths: readonly string[]; edgeTags: readonly string[] },
  handlers: {
    invalidate: (targets: unknown) => Promise<void>;
    rebuild: (paths: readonly string[]) => Promise<T[]>;
    purge: (edgeTags: readonly string[]) => Promise<void>;
    warm: (proofs: readonly T[]) => Promise<void>;
  },
): Promise<T[]>;
export declare function cacheBodyDigest(body: string): Promise<string>;
