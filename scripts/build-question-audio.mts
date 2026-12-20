// Makes the spoken praise and explanations for the question bank, in the answer voice.
// Run: npm run question-audio
// Only new or changed lines use credit. Audio that is no longer used is removed.
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { allSpeech, QUESTION_AUDIO } from "../lib/questions.ts";
import { audioId, synthesize } from "../lib/tts.ts";

const AT_ONCE = 4;
const folder = `public/${QUESTION_AUDIO}`;
process.loadEnvFile(".env.local");
mkdirSync(folder, { recursive: true });

const wanted = new Map(allSpeech.map((speech) => [`${audioId("answer", speech)}.mp3`, speech]));
const queue = [...wanted].filter(([file]) => !existsSync(`${folder}/${file}`));
console.log(`${wanted.size} lines, ${queue.length} to make`);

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
