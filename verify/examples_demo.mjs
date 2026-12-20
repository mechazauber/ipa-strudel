// Plays each example pattern from the usage guide and reports master-bus peak.
// Exit 0 only if every example parses AND is audible.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire("/sandbox/learnharness/plugins/strudel/package.json");
const puppeteer = require("puppeteer-core");
import { launchOpts } from "/sandbox/learnharness/plugins/strudel/tests/chrome-resolve.mjs";

const bundle = readFileSync("/sandbox/learnharness/plugins/strudel/dist/strudel-web.mjs", "utf8");

const browser = await puppeteer.launch(launchOpts(["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]));
let ok = false;
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>", { timeout: 30000 });
  const res = await page.evaluate(async (bundleSrc) => {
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
    await strudel.samples("github:mechazauber/ipa-strudel", "", { prebake: true });

    const listen = (fn) => {
      let err = null;
      const onLog = (e) => { const d = e.detail; if (d?.type === "error" && d.message) err = d.message.slice(0, 160); };
      document.addEventListener("strudel.log", onLog);
      fn();
      return new Promise((res) => setTimeout(() => { document.removeEventListener("strudel.log", onLog); res(err); }, 600));
    };
    const peakFor = async (ms) => {
      let peak = 0;
      for (let i = 0; i < ms / 50; i++) {
        await new Promise((r) => setTimeout(r, 50));
        if (tap.analyser && tap.data.length) {
          tap.analyser.getByteTimeDomainData(tap.data);
          for (let j = 0; j < tap.data.length; j++) { const d = Math.abs((tap.data[j] ?? 128) - 128); if (d > peak) peak = d; }
        }
        if (peak > 60) break;
      }
      return peak;
    };
    const hushWait = async () => {
      try { strudel.hush(); } catch {}
      for (let i = 0; i < 50; i++) {
        await new Promise((r) => setTimeout(r, 50));
        if (tap.analyser && tap.data.length) {
          let mx = 0;
          tap.analyser.getByteTimeDomainData(tap.data);
          for (let j = 0; j < tap.data.length; j++) { const d = Math.abs((tap.data[j] ?? 128) - 128); if (d > mx) mx = d; }
          if (mx < 4) return true;
        }
      }
      return false;
    };

    const examples = [
      ["consonant ping-pong", `s("p t k").fast(2)`, 2500],
      ["fricative wash",      `s("s ʃ f x").fast(2)`, 2500],
      ["vowel glide",         `s("a e i o u").slow(2)`, 4000],
      ["word: strudel",       `s("s t ɹ u d ɛ l")`, 3000],
      ["exotics via slugs",   `s("voiceless-bilabial-implosive palatal-lateral-ejective-affricate retrflx-click").fast(2)`, 2500],
      ["speed playground",    `s("a a a a").speed("1 1.5 2 0.75")`, 2500],
      ["layered beat",        `stack(s("p t k t").fast(2), s("voiceless-bilabial-nasal ~ m ~").fast(2), s("a a a a").gain(0.5))`, 2500],
    ];
    const out = [];
    for (const [label, code, ms] of examples) {
      await hushWait();
      const err = await listen(() => { strudel.evaluate(code); });
      const peak = await peakFor(ms);
      out.push({ label, code, peak, err });
    }
    await hushWait();
    return out;
  }, bundle);

  for (const e of res) {
    console.log(`${e.label.padEnd(20)} peak=${String(e.peak).padStart(3)} ${e.err ? "ERR: " + e.err : ""}`);
  }
  ok = res.length === 7 && res.every((e) => !e.err && e.peak > 25);
  console.log(`\n${ok ? "ALL EXAMPLES PLAY ✓" : "FAILURES PRESENT ✗"}`);
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}