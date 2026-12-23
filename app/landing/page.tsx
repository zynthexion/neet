import { redirect } from "next/navigation";

/** The landing page is the front page now. */
export default function OldLandingPage() {
  redirect("/");
}
