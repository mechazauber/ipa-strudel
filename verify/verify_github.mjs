// Verifies the HOSTED library: samples('github:mechazauber/ipa-strudel')
// -> strudel.json fetched from raw.githubusercontent.com, samples streamed
//    from the repo via _base. Plays symbol-only, slug-only and mixed patterns.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire("/sandbox/learnharness/plugins/strudel/package.json");
const puppeteer = require("puppeteer-core");
import { launchOpts } from "/sandbox/learnharness/plugins/strudel/tests/chrome-resolve.mjs";

const bundle = readFileSync("/sandbox/learnharness/plugins/strudel/dist/strudel-web.mjs", "utf8");
const SPEC = "github:mechazauber/ipa-strudel";

const browser = await puppeteer.launch(launchOpts(["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]));
let ok = false;
try {
  const page = await browser.newPage();
  page.on("console", (m) => { if (m.type() === "error") console.log("   [page]", m.text().slice(0, 140)); });
  await page.setContent("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>", { timeout: 30000 });
  const res = await page.evaluate(async (bundleSrc, spec) => {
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

    const out = { spec, registered: null, loadError: null, plays: [] };

    // 1) load the pack via the github: shorthand
    try {
      await strudel.samples(spec, "", { prebake: true });
      out.registered = "samples() resolved";
    } catch (e) {
      out.loadError = String(e).slice(0, 200);
      return out;
    }

    const listen = (fn) => {
      let err = null;
      const onLog = (e) => { const d = e.detail; if (d?.type === "error" && d.message) err = d.message.slice(0, 160); };
      document.addEventListener("strudel.log", onLog);
      const r = fn();
      document.removeEventListener("strudel.log", onLog);
      return err;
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

    // 2) play symbol-only, slug-only and mixed patterns
    const tests = [
      ["symbols", `s("p t k ʃ a ɛ").gain(4).fast(2)`],
      ["slugs",   `s("voiceless-bilabial-nasal voiced-palatal-lateral-fricative mid-back-unrounded").gain(4).fast(2)`],
      ["mixed",   `s("p voiceless-bilabial-nasal ʃ mid-back-unrounded a").gain(4).fast(2)`],
    ];
    for (const [label, code] of tests) {
      await hushWait();
      const err = listen(() => { strudel.evaluate(code); });
      const peak = await peakFor(2500);
      out.plays.push({ label, code, peak, err });
    }
    await hushWait();
    return out;
  }, bundle, SPEC);

  console.log(`spec: ${res.spec}`);
  console.log(`load: ${res.loadError ? "FAILED — " + res.loadError : res.registered}`);
  for (const p of res.plays || []) {
    console.log(`play ${p.label.padEnd(8)} peak=${String(p.peak).padStart(3)} ${p.err ? "ERR: " + p.err : ""}`);
  }
  ok = !res.loadError && (res.plays || []).length === 3 && res.plays.every((p) => !p.err && p.peak > 25);
  console.log(`\n${ok ? "HOSTED LIBRARY VERIFIED ✓" : "FAILURES PRESENT ✗"}`);
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}