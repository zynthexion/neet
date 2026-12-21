import { resetUsage, usageNow } from "@/lib/usage";

export const dynamic = "force-dynamic";

/** Numbers only, for the usage bar. */
export function GET() {
  return Response.json(usageNow(), { headers: { "Cache-Control": "no-store" } });
}

export function DELETE() {
  resetUsage();
  return Response.json(usageNow());
}
