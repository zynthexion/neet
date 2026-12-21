// Server only. Rupee prices for the usage bar (?cost=1). Copy them from Sarvam's
// pricing page and write the date you checked. Leave a price null until checked:
// the bar then shows the count without a cost. Never guess these.
// Checked on: (not yet)
export const RATES: Record<"chatInputPer1kTokens" | "chatOutputPer1kTokens" | "voicePer10kChars" | "listeningPerHour", number | null> = {
  chatInputPer1kTokens: null, // ₹ per 1,000 tokens sent to sarvam-105b-conversations
  chatOutputPer1kTokens: null, // ₹ per 1,000 tokens it writes back
  voicePer10kChars: null, // ₹ per 10,000 characters spoken by Bulbul
  listeningPerHour: null, // ₹ per hour of audio heard by Saaras
};
