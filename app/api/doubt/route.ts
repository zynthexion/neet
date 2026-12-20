import { z } from "zod";
import { MAX_DOUBT_LENGTH, type DoubtReply } from "@/lib/doubt";
import { toManglish } from "@/lib/manglish";
import { offerVoice } from "@/lib/answer-voice";
import { findSaved, savedReply } from "@/lib/saved";
import { askTutor, slideCount, sourceTitle, type TutorAnswer } from "@/lib/tutor";

const NOT_SURE =
  "ഇതിന്റെ ഉത്തരം എനിക്ക് ഉറപ്പില്ല. അതുകൊണ്ട് ഇത് ഒരു subject teacher-ന് വിടുന്നതാണ് നല്ലത്.";

const TIMEOUT_MS = 8000; // covers both tries
// Live answers usually take about a second, so do not keep a room waiting when there is a
// saved answer to fall back on.
const REHEARSED_TIMEOUT_MS = 4000;

const bodySchema = z.object({
  question: z.string().trim().min(1).max(MAX_DOUBT_LENGTH),
  slide: z.number().int().min(0).max(slideCount - 1).nullable(),
});

export async function POST(request: Request) {
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid doubt" }, { status: 400 });

  // Only ever the same doubt in the same words, so it cannot be an answer to something else.
  const saved = findSaved(body.data.question);
  // The tutor has no notes for a doubt that is not from a lesson (the Physics numerical).
  if (saved && !saved.slide) return Response.json(savedReply(saved));

  try {
    const timeout = AbortSignal.timeout(saved ? REHEARSED_TIMEOUT_MS : TIMEOUT_MS);
    const signal = AbortSignal.any([request.signal, timeout]);
    const answer = await askTutor(body.data.question, body.data.slide, signal);
    return Response.json(toReply(answer));
  } catch (error) {
    // Log what failed, never what the student typed.
    const cause = error instanceof z.ZodError ? "reply broke a rule" : describe(error);
    console.error(`Doubt failed: ${cause}`);
    if (saved) return Response.json(savedReply(saved));
    return Response.json({ error: "No answer" }, { status: 502 });
  }
}

function describe(error: unknown) {
  if (!(error instanceof Error)) return "unknown error";
  const status = "statusCode" in error ? ` (${error.statusCode})` : "";
  // JSON errors quote the model's reply, so leave their message out.
  return error instanceof SyntaxError ? "reply was not JSON" : `${error.name}${status}: ${error.message}`;
}

/** Keeps the `speech` text on the server (the browser gets an ID), and drops guesses the tutor was not sure about. */
function toReply(a: TutorAnswer): DoubtReply {
  if (a.kind === "distress") return { kind: "distress" };
  if (a.kind === "declined" && a.display) {
    return { kind: "declined", display: a.display, voice: offerVoice(a.speech) };
  }
  if (a.kind !== "answer" || a.confidence === "low" || !a.board) {
    return { kind: "unsure", display: toManglish(NOT_SURE), voice: offerVoice(NOT_SURE) };
  }
  return {
    kind: "answer",
    saved: false,
    display: a.display,
    source: sourceTitle(a.source),
    board: a.board,
    voice: offerVoice(a.speech),
  };
}
