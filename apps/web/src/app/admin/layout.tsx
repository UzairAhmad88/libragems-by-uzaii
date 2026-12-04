import type { Metadata } from "next";
import * as React from "react";

export const metadata: Metadata = {
  title: {
    default: "Administration Portal",
    template: "%s | Admin — Libra Gems",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
