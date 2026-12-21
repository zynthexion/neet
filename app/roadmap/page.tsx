import { redirect } from "next/navigation";

// The full roadmap is now a tab on Home.
export default function RoadmapPage() {
  redirect("/?view=roadmap");
}
