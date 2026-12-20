// Records what is written in advance, in the answer voice: the question bank's praise and
// explanations, and the saved answers.
// Run: npm run saved-audio
// Only new or changed lines use credit. Recordings that are no longer used are removed.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { AUDIO } from "../lib/line.ts";
import { questionSpeech } from "../lib/questions.ts";
import { savedSpeech } from "../lib/saved.ts";
import { audioId, synthesize } from "../lib/tts.ts";

const AT_ONCE = 4;
process.loadEnvFile(".env.local");

for (const [set, lines] of Object.entries({ questions: questionSpeech, saved: savedSpeech })) {
  const folder = `public/${AUDIO[set as keyof typeof AUDIO]}`;
  mkdirSync(folder, { recursive: true });
  const wanted = new Map(lines.map((speech) => [`${audioId("answer", speech)}.mp3`, speech]));
  const queue = [...wanted].filter(([file]) => !existsSync(`${folder}/${file}`));
  console.log(`${set}: ${wanted.size} lines, ${queue.length} to record`);

  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [file, speech] = next;
        const audio = await synthesize("answer", speech, "mp3");
        writeFileSync(`${folder}/${file}`, Buffer.from(await new Response(audio).arrayBuffer()));
      }
    }),
  );
  for (const file of readdirSync(folder)) if (!wanted.has(file)) rmSync(`${folder}/${file}`);
}
