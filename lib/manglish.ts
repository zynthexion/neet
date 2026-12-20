// Turns Malayalam script into Manglish spelling. English words pass through unchanged.
// "Ribosome-ന് membrane ഇല്ല" becomes "Ribosome-inu membrane illa".

const VOWELS: Record<string, string> = {
  അ: "a", ആ: "aa", ഇ: "i", ഈ: "ee", ഉ: "u", ഊ: "oo", ഋ: "ri", എ: "e", ഏ: "e", ഐ: "ai", ഒ: "o", ഓ: "o", ഔ: "au",
};
const SIGNS: Record<string, string> = {
  "\u0d3e": "aa", "\u0d3f": "i", "\u0d40": "ee", "\u0d41": "u", "\u0d42": "oo", "\u0d43": "ri",
  "\u0d46": "e", "\u0d47": "e", "\u0d48": "ai", "\u0d4a": "o", "\u0d4b": "o", "\u0d4c": "au", "\u0d57": "au",
};
const CONSONANTS: Record<string, string> = {
  ക: "k", ഖ: "kh", ഗ: "g", ഘ: "gh", ങ: "ng", ച: "ch", ഛ: "chh", ജ: "j", ഝ: "jh", ഞ: "nj",
  ട: "t", ഠ: "d", ഡ: "d", ഢ: "dh", ണ: "n", ത: "th", ഥ: "th", ദ: "d", ധ: "dh", ന: "n",
  പ: "p", ഫ: "f", ബ: "b", ഭ: "bh", മ: "m", യ: "y", ര: "r", റ: "r", ല: "l", ള: "l", ഴ: "zh",
  വ: "v", ശ: "sh", ഷ: "sh", സ: "s", ഹ: "h",
};
// Letters that end a syllable on their own.
const FINALS: Record<string, string> = { ൽ: "l", ൻ: "n", ർ: "r", ൺ: "n", ൾ: "l", ൿ: "k", "ം": "m", "ഃ": "h" };
// Joined letters that people do not spell letter by letter.
const CLUSTERS: Record<string, string> = {
  "ങ്ങ": "ng", "ങ്ക": "nk", "ച്ച": "ch", "ഞ്ച": "nch", "ഞ്ഞ": "nj", "ണ്ട": "nd", "ത്ത": "th",
  "ന്റ": "nt", "റ്റ": "tt", "മ്പ": "mb", "ശ്ശ": "sh", "ഷ്ഷ": "sh",
};
const VIRAMA = "\u0d4d";
const isMalayalam = (c: string | undefined) => c !== undefined && /[\u0d00-\u0d7f]/.test(c);

/** Fixes endings the model gets wrong: "membrane-ിൽ" and "membraneിൽ" become "membrane-ൽ". */
export function fixEndings(text: string) {
  return text
    .normalize("NFC")
    .replace(/[\u200c\u200d]/g, "")
    .replace(/([A-Za-z0-9])-?[\u0d3e-\u0d4c\u0d57]+(?=[\u0d00-\u0d7f])/g, "$1-");
}

export function toManglish(text: string) {
  const s = fixEndings(text)
    // Endings joined to an English word are said with an "i": "cell-il", "cell-inte", "cell-inu".
    .replace(/([A-Za-z0-9])-?(?=(ൽ|ലും|ലെ|ലാണ്|ന്റെ|നും|നെ|നാണ്|ന്)(?![\u0d00-\u0d7f]))/g, "$1-i");

  let out = "";
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (c in VOWELS || c in FINALS) {
      out += VOWELS[c] ?? FINALS[c];
      i++;
      continue;
    }
    if (!(c in CONSONANTS)) {
      out += c; // English, numbers, spaces and punctuation
      i++;
      continue;
    }

    const cluster = CLUSTERS[s.slice(i, i + 3)];
    let sound = cluster ?? CONSONANTS[c];
    // Soft sounds: "avide", not "avite"; "swantham", not "svantham".
    if (!cluster && c === "ട" && /[aeiou]$/.test(out) && s[i + 1] !== VIRAMA) sound = "d";
    if (!cluster && c === "വ" && s[i - 1] === VIRAMA) sound = "w";
    out += sound;
    i += cluster ? 3 : 1;

    if (s[i] === VIRAMA) {
      i++;
      if (!isMalayalam(s[i])) out += "u"; // the short "u" that ends words like "aanu"
    } else if (s[i] in SIGNS) {
      out += SIGNS[s[i]];
      i++;
    } else {
      out += "a";
    }
  }
  // Capital letter at the start of each sentence.
  return out.replace(/(^|[.!?]\s+)([a-z])/g, (_, before, letter) => before + letter.toUpperCase());
}

const ENDINGS = /[a-z0-9]-(il|ile|ilum|inu|inum|inte|ine|um|yum|ude|yude|aanu|odu)\b/i;
const COMMON_WORDS =
  /\b(aanu|alla|illa|undu|undaakk\w*|ennu|ennaal|enthaanu|oru|ithu|athu|athukondu|ningal|nadakk\w*|ninnu|pole|vendi|cheyy\w*)\b/i;

/** True when text that should be English has Manglish words in it. */
export const hasManglish = (text: string) => ENDINGS.test(text) || COMMON_WORDS.test(text);
