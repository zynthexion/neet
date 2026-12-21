import { MAX_DOUBT_LENGTH } from "@/lib/doubt";
import { toManglish } from "@/lib/manglish";
import { transcribe } from "@/lib/listen";
import { recordListening } from "@/lib/usage";

const TIMEOUT_MS = 8000;
const MAX_BYTES = 2_000_000; // 25 seconds of speech is well under this

/** The recording is held in memory for this one request and never saved. */
export async function POST(request: Request) {
  const recording = await request.blob();
  if (!recording.type.startsWith("audio/") || !recording.size || recording.size > MAX_BYTES) {
    return Response.json({ error: "Invalid recording" }, { status: 400 });
  }
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)]);
    const heard = (await transcribe(recording, signal)).slice(0, MAX_DOUBT_LENGTH);
    // The browser says how long it was held. Capped, so a wrong number cannot inflate the count.
    const seconds = Math.min(60, Math.max(0, Number(request.headers.get("X-Recording-Seconds")) || 0));
    recordListening(seconds);
    // On screen it is always English letters. That text is also what gets asked.
    return Response.json({ heard: toManglish(heard) });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Listening failed");
    return Response.json({ error: "Not heard" }, { status: 502 });
  }
}
