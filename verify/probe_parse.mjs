// Deterministic probe: strudel.mini2ast() per symbol (synchronous, throws on parse error)
// + audio-verified workaround tests (array form, quoted form) via master-bus peak.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire("/sandbox/learnharness/plugins/strudel/package.json");
const puppeteer = require("puppeteer-core");
import { launchOpts } from "/sandbox/learnharness/plugins/strudel/tests/chrome-resolve.mjs";

const bundle = readFileSync("/sandbox/learnharness/plugins/strudel/dist/strudel-web.mjs", "utf8");
const sounds = JSON.parse(readFileSync("/sandbox/ipa-strudel/sounds.json", "utf8"));
const syms = sounds.map((s) => s.symbol);

const browser = await puppeteer.launch(launchOpts(["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]));
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>", { timeout: 30000 });
  const out = await page.evaluate(async (bundleSrc, syms, map) => {
    // master-bus tap (same as verify harness)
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

    // Q1: deterministic per-symbol parse verdict via mini2ast (synchronous throw)
    const parseable = [], unparseable = [];
    for (const sym of syms) {
      let ok = true;
      try { strudel.mini2ast(sym); } catch { ok = false; }
      (ok ? parseable : unparseable).push(sym);
    }

    // register all samples for workaround audio tests (base = local CORS server)
    await strudel.samples(map, "http://127.0.0.1:8791/", { prebake: true });

    const playPeak = async (code, ms = 1200) => {
      let err = null;
      const onLog = (e) => { const d = e.detail; if (d?.type === "error" && d.message) err = d.message.slice(0, 120); };
      document.addEventListener("strudel.log", onLog);
      try { strudel.evaluate(code); } catch (e) { err = String(e).slice(0, 120); }
      let peak = 0;
      for (let i = 0; i < ms / 50; i++) {
        await new Promise((r) => setTimeout(r, 50));
        if (tap.analyser && tap.data.length) {
          tap.analyser.getByteTimeDomainData(tap.data);
          for (let j = 0; j < tap.data.length; j++) { const d = Math.abs((tap.data[j] ?? 128) - 128); if (d > peak) peak = d; }
        }
      }
      document.removeEventListener("strudel.log", onLog);
      try { strudel.hush(); } catch {}
      await new Promise((r) => setTimeout(r, 100));
      return { peak, err };
    };

    // Q2: array-form workaround with a combining-mark symbol (m̥) and a control (p)
    const arrBroken = await playPeak('s(["m̥","p","m̥"]).gain(4).fast(2)');
    // Q3: quoted-token workaround
    const quoted = await playPeak('s("\'m̥\'").gain(4)');
    // control: plain parseable symbol must play
    const control = await playPeak('s("p").gain(4)');

    return { parseable, unparseable, arrBroken, quoted, control };
  }, bundle, syms, Object.fromEntries(sounds.map((s) => [s.symbol, s.file])));

  console.log("=== mini2ast verdicts (deterministic) ===");
  console.log("PARSEABLE:", out.parseable.length, "/ 238");
  console.log("UNPARSEABLE:", out.unparseable.length);
  console.log(out.unparseable.join(" "));
  console.log("\n=== workaround audio tests (peak on master bus, >20 = audible) ===");
  console.log("array form  s([\"m̥\",\"p\",\"m̥\"]):", JSON.stringify(out.arrBroken));
  console.log("quoted form s(\"'m̥'\")       :", JSON.stringify(out.quoted));
  console.log("control     s(\"p\")          :", JSON.stringify(out.control));
} finally {
  await browser.close();
}