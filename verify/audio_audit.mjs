// Definitive audit: play every symbol via s("SYM").gain(4).fast(4) and measure
// master-bus peak. Ground truth for "can the user type and hear this sound".
// peak > 20 = playable; peak 0 + no error = registered but silent; error = parse/other.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire("/sandbox/learnharness/plugins/strudel/package.json");
const puppeteer = require("puppeteer-core");
import { launchOpts } from "/sandbox/learnharness/plugins/strudel/tests/chrome-resolve.mjs";

const bundle = readFileSync("/sandbox/learnharness/plugins/strudel/dist/strudel-web.mjs", "utf8");
const sounds = JSON.parse(readFileSync("/sandbox/ipa-strudel/sounds.json", "utf8"));

const browser = await puppeteer.launch(launchOpts(["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]));
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>", { timeout: 30000 });
  const results = await page.evaluate(async (bundleSrc, sounds) => {
    const proto = AudioNode.prototype;
    const original = proto.connect;
    const tap = { data: new Uint8Array(0), analyser: null };
    proto.connect = function (target) {
      try {
        const destCtx = this.context;
        if (destCtx && target === destCtx.destination && this !== destCtx.destination && !tap.analyser) {
          const analyser = destCtx.createAnalyser();
          analyser.fftSize = 2048;
          tap.analyser = analyser;
          tap.data = new Uint8Array(analyser.frequencyBinCount);
          original.call(this, analyser);
        }
      } catch {}
      return original.apply(this, arguments);
    };

    const blob = new Blob([bundleSrc], { type: "text/javascript" });
    const strudel = await import(URL.createObjectURL(blob));
    await strudel.initStrudel();
    await strudel.initAudio();

    const map = Object.fromEntries(sounds.map((s) => [s.symbol, s.file]));
    await strudel.samples(map, "http://127.0.0.1:8791/", { prebake: true });

    const out = [];
    for (const s of sounds) {
      let err = null;
      const onLog = (e) => { const d = e.detail; if (d?.type === "error" && d.message) err = d.message.slice(0, 120); };
      document.addEventListener("strudel.log", onLog);
      try { strudel.hush(); } catch {}
      try { strudel.evaluate(`s("${s.symbol}").gain(4).fast(4)`); } catch (e) { err = String(e).slice(0, 120); }
      let peak = 0;
      for (let i = 0; i < 12; i++) {           // up to 600 ms, early-exit on signal
        await new Promise((r) => setTimeout(r, 50));
        if (tap.analyser && tap.data.length) {
          tap.analyser.getByteTimeDomainData(tap.data);
          for (let j = 0; j < tap.data.length; j++) { const d = Math.abs((tap.data[j] ?? 128) - 128); if (d > peak) peak = d; }
        }
        if (peak > 25) break;
      }
      document.removeEventListener("strudel.log", onLog);
      out.push({ symbol: s.symbol, peak, err });
    }
    try { strudel.hush(); } catch {}
    return out;
  }, bundle, sounds);

  writeFileSync("/sandbox/ipa-strudel/verify/audio_audit.json", JSON.stringify(results, null, 1));
  const playable = results.filter((r) => r.peak > 20);
  const silent = results.filter((r) => r.peak <= 20 && !r.err);
  const broken = results.filter((r) => r.err);
  console.log(`PLAYABLE (peak>20): ${playable.length}/238`);
  console.log(`SILENT (no error, peak<=20): ${silent.length}`);
  if (silent.length) console.log("  ", silent.map((r) => r.symbol).join(" "));
  console.log(`BROKEN (parse/eval error): ${broken.length}`);
  console.log(broken.map((r) => r.symbol).join(" "));
  console.log("\npeaks: min playable =", Math.min(...playable.map((r) => r.peak)), "| silent max =", silent.length ? Math.max(...silent.map((r) => r.peak)) : "-");
} finally {
  await browser.close();
}