import { speak } from "@/lib/answer-voice";

export async function GET(_request: Request, { params }: RouteContext<"/api/speech/[id]">) {
  try {
    const audio = await speak((await params).id);
    if (!audio) return new Response("Not found", { status: 404 });
    return new Response(audio, { headers: { "Content-Type": "audio/mpeg" } });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Voice failed");
    return new Response("No voice", { status: 502 });
  }
}
