// For checks: Sarvam never replies, as on very bad Wi-Fi. Load it into the server with
// NODE_OPTIONS="--import ./scripts/slow-internet.mjs"
const real = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = String(input?.url ?? input);
  if (!url.includes("api.sarvam.ai")) return real(input, init);
  const signal = init?.signal ?? input?.signal;
  return new Promise((_, reject) => {
    const stop = () => reject(signal.reason);
    if (signal?.aborted) stop();
    signal?.addEventListener("abort", stop);
  });
};
