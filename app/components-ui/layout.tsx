import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageWithNav } from "@/components/layout/page";
import { SectionMenu } from "./section-menu";

// The components page works only on the dev server (npm run dev), like on
// stack127. In production every /components-ui address is a 404.

export const metadata: Metadata = {
  title: "Components",
  robots: { index: false, follow: false },
};

export default function ComponentsLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <PageWithNav nav={<SectionMenu />}>{children}</PageWithNav>;
}
