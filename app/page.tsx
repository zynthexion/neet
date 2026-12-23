import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = { title: "LearnWithAI: an AI teacher that speaks Manglish" };

export default function FrontPage() {
  return <LandingPage />;
}
