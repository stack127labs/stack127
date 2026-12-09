import Link from "next/link";
import { Page } from "@/components/layout/page";

export default function NotFound() {
  return (
    <Page width="prose">
      <p className="font-mono text-sm text-accent-text">404</p>
      <h1 className="mt-2 text-[1.75rem] md:text-[2rem]">Page not found</h1>
      <p className="mt-2 text-muted">This page doesn’t exist or has moved.</p>
      <Link
        className="mt-6 inline-flex h-9 items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast hover:brightness-95"
        href="/"
      >
        Go home
      </Link>
    </Page>
  );
}
