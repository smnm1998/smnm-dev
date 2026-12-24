import "./font.css";
import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "smnm", template: "%s | smnm" },
  description: "개발하며 배운 것을 기록하는 블로그",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-background text-foreground">{children}</body>
    </html>
  );
}
