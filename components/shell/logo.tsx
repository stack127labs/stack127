import styles from "./shell.module.css";

// stack127's logo artwork, in light and dark versions; CSS shows the one for the current theme.

/** The full "stack127" wordmark. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <>
      <img
        alt=""
        className={`${className} ${styles.onDark}`}
        height={790}
        src="/logos/stack127-wordmark-on-dark.svg"
        width={3438}
      />
      <img
        alt=""
        className={`${className} ${styles.onLight}`}
        height={790}
        src="/logos/stack127-wordmark-on-light.svg"
        width={3438}
      />
    </>
  );
}

/** The short "127." mark, for the collapsed sidebar. */
export function Mark({ className = "" }: { className?: string }) {
  return (
    <>
      <img
        alt=""
        className={`${className} ${styles.onDark}`}
        height={2110}
        src="/logos/stack127-mark-on-dark.svg"
        width={3976}
      />
      <img
        alt=""
        className={`${className} ${styles.onLight}`}
        height={2110}
        src="/logos/stack127-mark-on-light.svg"
        width={3976}
      />
    </>
  );
}
