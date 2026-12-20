import type { Metadata } from "next";
import "@fontsource-variable/anek-latin/wght.css";
import "@fontsource/baloo-chettan-2/700.css";
import "@fontsource/kalam/latin-400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "LearnWithAI",
  description: "LearnWithAI demo",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
