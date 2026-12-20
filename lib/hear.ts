// In the browser: sends a recording to be turned into text.

// A little longer than the server's own limit, in case the server never replies.
const GIVE_UP_MS = 9000;

/** What was said, or "" if there were no words. Throws when listening fails. */
export async function listen(recording: Blob, signal: AbortSignal): Promise<string> {
  const response = await fetch("/api/transcribe", {
    method: "POST",
    headers: { "Content-Type": recording.type },
    body: recording,
    signal: AbortSignal.any([signal, AbortSignal.timeout(GIVE_UP_MS)]),
  });
  if (!response.ok) throw new Error("Not heard");
  return ((await response.json()) as { heard: string }).heard;
}
