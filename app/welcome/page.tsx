import { redirect } from "next/navigation";

/** Welcome is part of the landing page now. */
export default function OldWelcomePage() {
  redirect("/");
}
