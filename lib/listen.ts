// Server only: turns a recorded doubt into text, through Sarvam.

// Words it might otherwise mishear. Sarvam takes up to 50.
const KEY_TERMS = [
  "cell", "ribosome", "membrane", "mitochondria", "chloroplast", "nucleus",
  "nucleoid", "nuclear envelope", "prokaryotic", "eukaryotic", "lysosome", "suicidal bag",
  "vacuole", "tonoplast", "Golgi apparatus", "endoplasmic reticulum", "rough ER", "smooth ER",
  "endomembrane system", "plasma membrane", "fluid mosaic model", "phospholipid bilayer",
  "plastid", "centriole", "centrosome", "cell wall", "cellulose", "cristae", "matrix", "stroma",
  "thylakoid", "ATP", "DNA", "RNA", "rRNA", "70S", "80S", "50S", "30S", "60S", "40S",
  "Svedberg unit", "semi-autonomous", "organelle", "powerhouse",
  "km/h", "acceleration", "velocity", "distance", "brake",
];

/** Turns a recording into text: Malayalam in Malayalam script, English in English letters. */
export async function transcribe(recording: Blob, signal: AbortSignal): Promise<string> {
  const form = new FormData();
  // Browsers say "audio/webm;codecs=opus". Sarvam only accepts the short form.
  const type = recording.type.split(";")[0];
  form.append("file", new Blob([recording], { type }), `doubt.${type.split("/")[1]}`);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", "ml-IN");
  form.append("keyterms", JSON.stringify(KEY_TERMS));

  const response = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY ?? "" },
    body: form,
    signal,
  });
  if (!response.ok) {
    const reason = (await response.text()).slice(0, 300);
    throw new Error(`Listening failed (${response.status}): ${reason}`);
  }
  const { transcript } = (await response.json()) as { transcript?: string };
  return transcript?.trim() ?? "";
}
