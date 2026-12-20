// Amplitude audit: decode every file, compute peak amplitude, flag silent/near-silent recordings.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire("/sandbox/learnharness/plugins/strudel/package.json");
const puppeteer = require("puppeteer-core");
import { launchOpts } from "/sandbox/learnharness/plugins/strudel/tests/chrome-resolve.mjs";

const sounds = JSON.parse(readFileSync("/sandbox/ipa-strudel/sounds.json", "utf8"));
const browser = await puppeteer.launch(launchOpts(["--no-sandbox", "--disable-dev-shm-usage"]));
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>", { timeout: 30000 });
  const res = await page.evaluate(async (sounds, base) => {
    const ctx = new AudioContext();
    const out = [];
    for (const s of sounds) {
      try {
        const r = await fetch(base + s.file);
        const audio = await ctx.decodeAudioData(await r.arrayBuffer());
        const ch = audio.getChannelData(0);
        let mx = 0;
        for (let i = 0; i < ch.length; i += 4) { const v = Math.abs(ch[i]); if (v > mx) mx = v; }
        out.push({ name: s.name, sym: s.symbol, peak: +mx.toFixed(4), dur: +audio.duration.toFixed(2) });
      } catch (e) { out.push({ name: s.name, sym: s.symbol, error: String(e).slice(0, 80) }); }
    }
    return out;
  }, sounds, "http://127.0.0.1:8791/");

  writeFileSync("/sandbox/ipa-strudel/verify/amplitude_audit.json", JSON.stringify(res, null, 1));
  const errs = res.filter((r) => r.error);
  const quiet = res.filter((r) => !r.error && r.peak < 0.01);
  const low = res.filter((r) => !r.error && r.peak >= 0.01 && r.peak < 0.05);
  const okPeaks = res.filter((r) => !r.error && r.peak >= 0.05).map((r) => r.peak);
  console.log(`decoded: ${res.length - errs.length}/${res.length}`);
  if (errs.length) console.log("ERRORS:", errs.map((e) => `${e.name}:${e.error}`).join("\n "));
  console.log(`silent (<0.01): ${quiet.length}`, quiet.map((q) => q.name).join(", ") || "");
  console.log(`quiet (0.01-0.05): ${low.length}`, low.map((q) => `${q.name}(${q.peak})`).join(", ") || "");
  console.log(`healthy (>=0.05): ${okPeaks.length} | peak range: ${Math.min(...okPeaks).toFixed(3)} – ${Math.max(...okPeaks).toFixed(3)}`);
  const durs = res.filter((r) => !r.error).map((r) => r.dur);
  console.log(`duration range: ${Math.min(...durs)}–${Math.max(...durs)} s`);
} finally {
  await browser.close();
}