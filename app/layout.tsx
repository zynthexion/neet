import type { Metadata } from "next";
import "@fontsource-variable/anek-latin/wght.css";
import "@fontsource/baloo-chettan-2/600.css";
import "@fontsource/baloo-chettan-2/700.css";
import "@fontsource/kalam/latin-400.css";
import "./globals.css";
import { TEXT_SIZE_SCRIPT } from "@/components/text-size";
import { PresenterWalk } from "@/components/presenter-walk";
import { UsageBar } from "@/components/usage-bar";

export const metadata: Metadata = {
  title: "LearnWithAI",
  description: "LearnWithAI demo",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The text size is set before the first paint, so the page never jumps.
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* First in the body, not in the head that Next.js manages: it runs before anything is drawn. */}
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_SCRIPT }} />
        <UsageBar />
        {children}
        <PresenterWalk />
      </body>
    </html>
  );
}
