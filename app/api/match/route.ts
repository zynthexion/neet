import { z } from "zod";
import { MAX_DOUBT_LENGTH } from "@/lib/doubt";
import { matchAnswer } from "@/lib/match";
import { skipQuestions, topicQuestions } from "@/lib/questions";
import { soundsDistressed } from "@/lib/tutor";

const TIMEOUT_MS = 5000; // tapping is always there, so do not keep the student waiting

const bodySchema = z.object({ id: z.string(), said: z.string().trim().min(1).max(MAX_DOUBT_LENGTH) });

/** Which option a spoken or typed answer means. `option` is null when that is not clear. */
export async function POST(request: Request) {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  // End-of-topic ids too: the scripted Study together preview checks Anu's question.
  const question = [...skipQuestions, ...topicQuestions].find((q) => q.id === body.data?.id);
  if (!body.success || !question) return Response.json({ error: "Invalid answer" }, { status: 400 });

  const { said } = body.data;
  if (soundsDistressed(said)) return Response.json({ distress: true });
  try {
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(TIMEOUT_MS)]);
    return Response.json({ option: await matchAnswer(question.question, question.options, said, signal) });
  } catch (error) {
    // Never log what the student said.
    console.error(`Answer not matched: ${error instanceof Error ? error.name : "unknown error"}`);
    return Response.json({ option: null });
  }
}
