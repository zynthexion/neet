// Spots "I know this" in English or Manglish. Only when the message says nothing else, so
// "I know this has DNA, but why?" is still a doubt.

// Speech joins words: "ithu enikku ariyaam" is heard as "ithenikkariyaam".
const KNOW = /^(know|knew|(ith|ee)?(enikk(ith)?)?ariyaa?m|padich[a-z]*|studied|learnt|learned|skip)$/;
const AROUND =
  /^(i|we|this|it|that|one|ithu?|ee|enikk?u?|enikkithu?|ithenikku?|njaa?n|already|nerathe|munpe|munbe|well|fully|muzhuvan|ellaa?m|slide|part|topic|bhaa?gam|have|can|want|to|please|ok|okay|sir|miss|teacher|chechi|chetta|aanu|undu|cheyyaa?m|cheyyanam|cheyyoo?|cheyyu)$/;

export function wantsToSkip(text: string) {
  if (text.includes("?")) return false;
  const words = text.toLowerCase().match(/[a-z]+|[^\sa-z.,!'’-]+/g) ?? [];
  return words.some((w) => KNOW.test(w)) && words.every((w) => KNOW.test(w) || AROUND.test(w));
}
