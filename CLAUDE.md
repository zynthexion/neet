# LearnWithAI investor demo

A prototype for a live demo to non-technical investors, due by about 26 Dec 2026.
It is a demo, not the start of the production app. Prefer the simplest thing that
works reliably on one laptop.

Product source of truth: `LearnWithAI-final-product-plan-Jan-Jun-2027.md`.
Background: `LearnWithAI-handover-note.pdf`. If they conflict with this file on
demo scope, this file wins.

## The demo must prove one thing

A student watching a Manglish AI-narrated lesson gets stuck, taps Raise Hand, gets
a correct spoken answer with the working on a Smartboard, then resumes the lesson
from the same second.

### Demo script
1. Home: today's roadmap (sample data). Open the Cell lesson.
2. Narrated slides play, with English subtitles.
3. Tap Raise Hand. The lesson pauses and its position is saved.
4. Ask a Cell doubt in Manglish, by push-to-talk or typing.
5. The AI answers by voice while the Smartboard shows the steps.
6. Tap Resume. The lesson continues from the saved second.
7. Ask the prepared Physics numerical. The board shows given values, units,
   formula, steps and a calculator-checked result.
8. Show the parent report (sample data).

## Scope

**Works for real**
- Lesson player: 6-8 slides, 3-5 minutes, pre-generated narration, subtitles
- Raise Hand by push-to-talk and typing, spoken reply, Smartboard, Resume
- "Ask a doubt" on Home: the same doubt screen, outside a lesson
- Answers grounded in our own notes, with an "I'm not sure, sending this to a
  subject teacher" path (the hand-off itself is mocked)
- Calculator check for numericals

**Mock screens, sample data only:** diagnostic result, roadmap, parent report.

**Do not build:** login, payments, pricing pages, database, group rooms, mock-test
engine, student offline app (downloading lessons to a phone), Android app, admin
tools, real-time interruptible voice, KEAM or JEE content. Ask before adding
anything not listed as in scope.

**Offline, to be clear:** we are not building the student offline feature. The demo
itself must still run from start to finish on the laptop with Wi-Fi off, using saved
answers and saved audio. See Reliability.

## Stack

- Next.js (App Router), TypeScript strict, Tailwind, shadcn/ui. Runs locally.
- Vercel AI SDK with `@ai-sdk/openai-compatible`, plus Zod
- Sarvam for chat (`sarvam-105b-conversations`), speech-to-text and text-to-speech
  (Bulbul). Check Sarvam's current docs for speech model names and parameters;
  do not guess them.
- No database. Content and sample data are files in the repo.
- Bundle fonts and all other assets locally. Nothing may load from a CDN.

Suggested layout:
- `app/` screens, and API routes for doubt, speech-to-text and text-to-speech
- `lib/` Sarvam client, retrieval, tutor prompt, calculator
- `content/` our notes, slides and fallback answers
- `public/audio/` pre-generated narration and fallback audio
- `scripts/` narration generation and doubt checks

### Reuse
From `~/Desktop/untitled folder/ts-ai-sdk-demo`, copy and adapt:
- `retrieve.ts`: Sarvam client only. Query rewrite and BM25 search are not used: our
  notes are short, so all of them go in the prompt. Add search when there are many chapters.
- `index.ts`: tutor rules, answer schema, JSON parsing. Keep its Romanized Manglish
  rule for on-screen text; add the separate `speech` field (see Answer format).
- `doubts.json`: test doubts (update the expected section IDs)

Do NOT copy its `content/` folder or `.env`.

## Skills and tools

- Use the `frontend-design` skill for all UI work. Avoid the generic AI look.
- Use shadcn/ui and Tailwind for components.
- Use the `webapp-testing` skill (Playwright) to click through the full demo script
  before each rehearsal. Check real microphone input by hand.
- If either skill is not installed, tell Jino instead of silently skipping it.
- Use plan mode before each build-order step. Commit to git after each working step.
- Model: Opus for planning and the core loop; Sonnet is fine for small fixes.

## Known Sarvam behaviour
- `generateObject` and `responseFormat` are not supported. Ask for JSON in the
  prompt, then parse and validate with Zod. Retry once, then use the fallback.
- `sarvam-105b-conversations` always runs with reasoning off and ignores the setting.
  If answers have factual errors, compare with `sarvam-105b`, which can reason but is
  slower. Re-run the doubt checks after any model or prompt change.
- Voice: use the streaming address (`/text-to-speech/stream`). It starts in under a
  second; the plain one took over 6 seconds. Settings are in `lib/speech.ts`.
- Listening: send the recording type as `audio/webm`, without `;codecs=opus`, or it
  returns error 400.
- It invents "NCERT prakaram" citations. Never show a source the app did not supply.
- Credit is limited (free tier). Cache generated audio, never regenerate narration
  without being asked, and do not call the API in loops.

## Answer format
On-screen Manglish is always in English letters. Malayalam script is used only in
the text sent to text-to-speech, because Bulbul sounds best that way. Never show the
`speech` text on screen.

Each answer returns:
- `display`: Manglish in English letters, under 80 words, no markdown.
  Example: "Ribosome-inu membrane illa"
- `speech`: the same answer for the voice, with Malayalam words in Malayalam script
  and English science terms in Latin script. Example: "Ribosome-ന് membrane ഇല്ല"
- `board`: ordered steps; for numericals also given values, units and formula
- `confidence`: `high` or `low`; `low` goes to the subject-teacher path

`display` and `speech` must say the same thing, with the same facts, numbers and
units. The `speech` field is new, so re-run all test doubts and have a Malayalam
speaker compare the two. Lesson narration scripts follow the `speech` rule.

Students may type in English letters, Malayalam script or English; accept all three.
If speech-to-text returns Malayalam script, show the transcript in English letters.

Show the transcript of what was heard before the answer, so a misheard number is
visible. The calculator code computes numerical results; never trust the model's
arithmetic.

## Reliability
- Every rehearsed doubt has a saved answer, board and audio in the repo.
- Use the saved version on an error or timeout (start at 8 seconds, then tune).
- With Wi-Fi off, push-to-talk cannot transcribe. Provide tappable rehearsed doubts
  so the demo script still works.
- An unrehearsed doubt that fails gets an honest "please try again" message.
  Never show an unrelated saved answer.

## Honesty with investors
- Label saved answers "Saved answer" and mock screens "Sample data".
- Do not fake live AI, usage numbers, testimonials or student results.
- No rank or result guarantees.
- Do not put prices, budget or cost figures in the app; prices are still proposals.
- "Kerala's first" is our claim, not a verified fact. Keep it out of the app unless
  asked.

## Content rules
- Write lesson notes in our own words from the NCERT syllabus. Never copy textbook
  text, figures or section numbers. Redraw all diagrams.
- Mark notes and answers `reviewed: false` until a person has checked the science.
  List unreviewed items before the demo.
- No human teacher, face or avatar on screen.

## Safety
- If a student sounds distressed, do not counsel or give study advice. Reply kindly,
  suggest a mentor or trusted adult, and show Tele-MANAS 14416 and 112.
- Do not store voice recordings. Use no real student data.

## Privacy and secrets
- Salary and equity notes are private and kept outside this folder. Never look for,
  open, quote or commit them, or any `PRIVATE-*` file.
- Keep the plan documents out of `public/` and out of any deployment.
- The API key stays in `.env.local`, server-side only, never in client code or logs.
- Before the first git commit, ignore `.env*`, `PRIVATE-*` and the plan documents.

## Brand and design
- Friendly for 16-18 year olds: warm and encouraging, not childish or corporate.
- Mobile-first: design for phone width, then scale up for the projector.
- Large type, high contrast and few words per slide, readable across a room.
- On-screen Manglish in English letters; Malayalam script is for speech only.
- One accent colour, used mainly for Raise Hand, the most prominent control on the
  lesson screen. Everything else stays neutral.
- Plain English in the interface; no AI jargon.

## Build order
1. Lesson player with pause and exact resume
2. Typed doubt -> answer -> Smartboard
3. Spoken reply, then push-to-talk
4. Saved fallbacks and Wi-Fi-off run
5. Physics numerical with calculator check
6. Mock screens
7. Full rehearsals on the demo laptop, projector and microphone

If time runs short, cut in this order: diagnostic screen, push-to-talk (type
instead), roadmap detail. Never cut resume, the Smartboard or the fallbacks.

## Done means
- The demo script runs start to finish three times in a row, live
- It also runs once with Wi-Fi off
- All rehearsed answers have been checked by a person
- The production build and type checks pass

## Working with Jino
- Jino is a full-stack JavaScript developer learning AI engineering. Briefly explain
  AI-specific choices; skip web basics.
- The plan documents say "Paul"; that is Jino.
- Be direct about risks and weak assumptions. Label facts, estimates and opinions
  when discussing the plan.
- Use ₹ and IST.
