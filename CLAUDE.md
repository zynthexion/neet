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
1. Home (`/home`): today's roadmap (sample data). Open the Cell lesson.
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
- Live annotation on the slides, and no skipping ahead (see Lesson player)
- Understanding check at the end of the topic, and "I know this" to unlock a slide
- Progress screen, using real data from this laptop only
- Raise Hand by push-to-talk and typing, spoken reply, Smartboard, Resume
- "Ask a doubt" on Home: the same doubt screen, outside a lesson
- Answers grounded in our own notes, with an "I'm not sure, sending this to a
  subject teacher" path (the hand-off itself is mocked)
- Calculator check for numericals

**Mock screens, sample data only:** login, sign-up, parent consent, stage and test
plan, first test (diagnostic) and its result, today's plan and the full roadmap (the Cell chapter
is live), subjects, practice and tests, mistakes to revise, study together, profile, parent
report, mentor view, plans. One sample student, Meera; every number on these screens is worked
out from the same sample files, so screens agree. The first test has 60 questions: 1 to 55 are filled
in as sample answers (`content/first-test-sample.json`, chapter and result only, no question text),
and the student answers the last 5 live, from our own question bank (20 drafts marked
`reviewed: false`), worked out in the browser (`lib/first-test.ts`). Its result lists the chapters to
improve, each linking to a chapter page (`/chapter/<slug>`); only Cell has a lesson, the rest say
"Coming in pilot". The roadmap follows the stage, tags and first test (`lib/roadmap.ts`). Nothing is saved or sent.
`?presenter=1` adds a "Next step" walk through the whole story, with a Reset button. They show
how the full app will look: fields are filled in and read-only, and nothing is saved or
sent. Menu on Home lists every screen. They are not part of the demo script.
The "Invite classmate" preview on the lesson is also a mock: presenter link only, labelled
"Coming in pilot" and "Sample data" in the invite dialog and the study group panel, and nothing is
sent or copied. Three sample classmates join (Anu, Rahul, Fathima), shown as coloured initial
circles, never faces. Their avatars in the lesson header open the group panel: a scripted group
chat, a scripted chat with each friend, and a call screen with no sound. What the presenter types
stays in the tab. It leads to a scripted "Study together" run, also presenter only: Anu answers her
end question wrong as scripted, and the presenter explains it by voice, checked live. No
networking. Real group rooms stay unbuilt.
The landing page is the front page (`/`). It tells the product story: sample data and saved audio
only, every unbuilt feature labelled "Coming in pilot", and a beta sign-up form that sends and saves
nothing. Its Log in and Join buttons lead through the sample login or sign-up to the first test and
its result. The old welcome screen is part of it now (`/welcome` leads to `/`). The result has a study planner (target mark out of 720, hours a day, time left): it works
in the browser and saves nothing, labelled Sample data, and never promises marks or ranks. The
student's Home is `/home`. None of this is part of the demo script.

**Chapter test** (`/test`, `/test/report`, `/test/answers`): a timed test from our own question bank
only (no questions written live), NEET marking, a report and an answer review, all worked out in the
browser from the student's taps. Results stay in that browser tab; nothing is saved or sent. Questions
not checked by a teacher are labelled. `?presenter=1` shows a sample finished test, labelled Sample data.
Not part of the demo script. Scoring check: `npm run test-scoring`.

**Do not build:** real login or accounts, payments, pricing pages, database, group rooms,
AI-written test questions, saved test history, student offline app (downloading lessons to a phone), Android app, admin
tools, real-time interruptible voice, KEAM or JEE content. Ask before adding
anything not listed as in scope.

**Offline, to be clear:** we are not building the student offline feature. The demo
itself must still run from start to finish on the laptop with Wi-Fi off, using saved
answers and saved audio. See Reliability.

## Stack

- Next.js (App Router), TypeScript strict, Tailwind, shadcn/ui. Runs locally.
- Vercel AI SDK with `@ai-sdk/openai-compatible`, plus Zod
- Sarvam for chat (`sarvam-105b-conversations`), speech-to-text and the voice of live
  answers (Bulbul)
- ElevenLabs for the lesson narration voice, generated in advance (see Voice)
- Check Sarvam's and ElevenLabs' current docs for speech model names, parameters and
  Malayalam support; do not guess them.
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
- `index.ts`: tutor rules, answer schema, JSON parsing. Its Romanized Manglish
  rule applies only to the written answer, `display` (see Answer format).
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
  second; the plain one took over 6 seconds. Settings belong in `lib/tts.ts`.
- Listening: send the recording type as `audio/webm`, without `;codecs=opus`, or it
  returns error 400.
- It invents "NCERT prakaram" citations. Never show a source the app did not supply.
- Credit is limited (free tier). Cache generated audio, never regenerate narration
  without being asked, and do not call the API in loops.

## Language
- Slides, the Smartboard and all other interface text are in English.
- Narration and spoken answers are in Malayalam (Manglish), keeping every science term
  in English. Never translate a science term into Malayalam.
- Two exceptions on screen, both Manglish in English letters:
  - The written answer (`display`), matching what the voice says.
  - The distress message, because it is easier to take in. It is fixed text, never
    written by the model, and shows Tele-MANAS 14416 and 112 clearly.
- The student's own doubt is shown in the words they used, so a misheard word or number
  is visible.

## Lesson player
- **Live annotation:** each slide has timed cues (underline, circle, box, highlight,
  handwritten text or formula, arrow) synced to narration time. Use `rough-notation` and
  a bundled handwriting font. Marks animate in as if drawn.
- Pause, resume and seeking must redraw the marks correctly for the current time.
- **No skipping ahead:** Next unlocks only after the slide's narration finishes. Students
  can rewind freely.
- **Understanding check:** each topic ends with one question from a pre-written,
  teacher-reviewed bank (2-3 per topic, mostly multiple choice, `reviewed: false` until
  checked). The AI never invents questions live.
  - Correct: short praise, move on.
  - Wrong: explain the mistake in Manglish, replay the slide that covers it, then ask a
    different question from the bank.
  - After 2 wrong answers the student may move on, and the topic is marked "Revise" on
    the progress screen. Never lock a student out.
- **"I know this":** on a locked slide the student can tap it, or say it with Raise Hand.
  - One question about that slide from the bank, answered by voice, typing or tapping. It
    is never the same question as the end-of-topic check.
  - Correct: friendly Manglish praise and the slide unlocks. Wrong: a kind reply, a short
    explanation, and the narration plays from where they were.
  - Log every skip and its result for the progress screen.
- **Presenter link:** `?presenter=1` unlocks every slide and shows a "Presenter" label.
  It saves nothing, neither progress nor position, so rehearsals never change Home.
  It starts with Large text on.

## Answer format
On-screen Manglish is always in English letters. Malayalam script is used only in
the text sent to text-to-speech. Never show the `speech` text on screen.

Each answer returns:
- `display`: Manglish in English letters, under 80 words, no markdown. Code converts it
  from `speech` (`lib/manglish.ts`), so the two cannot disagree. The model never writes it.
  Example: "Ribosome-inu membrane illa"
- `speech`: the same answer for the voice, with Malayalam words in Malayalam script
  and English science terms in Latin script. Example: "Ribosome-ന് membrane ഇല്ല"
- `board`: ordered steps in English; for numericals also given values, units and formula
- `confidence`: `high` or `low`; `low` goes to the subject-teacher path

`display` and `speech` must say the same thing, with the same facts, numbers and
units. After changing the tutor or the converter, re-run all test doubts and have a
Malayalam speaker check them. Lesson narration scripts follow the `speech` rule.

Students may type in English letters, Malayalam script or English; accept all three.
If speech-to-text returns Malayalam script, show the transcript in English letters.

Show the transcript of what was heard before the answer, so a misheard number is
visible. The calculator code computes numerical results; never trust the model's
arithmetic.

## Voice
- **Lesson narration:** ElevenLabs, generated in advance and saved in `public/audio/`.
  Never called during the demo.
  - For now, narration and answers both use Sarvam (`ishita_hi_edtech`). ElevenLabs voice
    `QddF6FE7j4ZjMcrHQ2BK` is to be tried later.
- **Live Raise Hand answers:** Sarvam Bulbul. Choose the narrator first, then a Sarvam
  speaker that matches the narrator's gender, pace and tone.
- Raise Hand shows a "Doubt helper" label and plays a short chime before each spoken
  answer, so the change of voice is expected. Bundle the chime locally. Distress
  replies have no chime and no voice.
- All text-to-speech goes through `lib/tts.ts`, with the provider set separately for
  each use (`narration` and `answer`), so either can be switched with one setting.
- ElevenLabs, from its docs on 19 Dec 2026: `eleven_v4`, `eleven_v4_turbo`, `eleven_v3`
  and `eleven_v3_conversational` list Malayalam (`ml`). The API's default model,
  `eleven_multilingual_v2`, does not, so always set the model. Check again before use.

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
- The AI usage bar (`?cost=1`) is for Jino only: real counts from this server, rupee costs
  only from rates Jino fills in (`lib/ai-rates.ts`). Never on the presenter link or in
  front of investors.
- No rank or result guarantees.
- Do not put prices, budget or cost figures in the app; prices are still proposals. The Plans
  page (`/plans`) compares what each plan includes only: every price reads "To be tested in
  pilot", there are no ₹ figures, voice minutes or buy buttons, and "Join the beta" leads to the
  landing page form.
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
- API keys (`SARVAM_API_KEY`, `ELEVENLABS_API_KEY`) stay in `.env.local`, server-side
  only, never in client code or logs.
- Before the first git commit, ignore `.env*`, `PRIVATE-*` and the plan documents.

## Brand and design
- Friendly for 16-18 year olds: warm and encouraging, not childish or corporate.
- Mobile-first: design for phone width, then scale up for the projector.
- Large type, high contrast and few words per slide, readable across a room. Normal sizes
  by default; the "Large text" switch (or the L key) scales every screen up for the projector.
- On-screen text in English, except the written answer and the distress message
  (Manglish in English letters). Malayalam script is for speech only.
- Our own visual style. Do not copy another product's layout or colours.
- The narrator character is Pena (Malayalam for pen), the purple pen: on the landing page only,
  drawn as a pen with no face, and always called our AI teacher, never a person.
- Lesson screen: the slides keep the narrator theme (white, purple pen). The frame around
  them (controls, progress, question, doubt panel, Smartboard) uses the subject colour and
  the purple pen. Raise Hand yellow stays the only yellow and the most prominent control.
- Other screens: each subject has its own colour (Biology green, Physics blue, Chemistry
  pink), plus the purple pen. Yellow stays only for Raise Hand. Calm motion: one entrance
  per page, filling bars, reacting cards, all off for reduced motion.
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
