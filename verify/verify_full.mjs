// FULL verification of the IPA Strudel library (post naming-fix).
// Phases:
//   0  consistency: strudel.json keys == sounds.json names; all 238 files local
//   1  decode: every local file decodes via WebAudio (localhost, fast)
//   2  parse:  s("<all 77 slug names>") must parse without error
//   3  audio:  6 batches of 40 names each -> master-bus peak > 25 (hush between)
//   4  spot:   per-symbol isolation test on 14 diverse names (hush->baseline->play)
//   5  CORS:   upload.wikimedia.org cross-origin fetch x3
// Exit 0 only if everything passes.
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
const require = createRequire("/sandbox/learnharness/plugins/strudel/package.json");
const puppeteer = require("puppeteer-core");
import { launchOpts } from "/sandbox/learnharness/plugins/strudel/tests/chrome-resolve.mjs";

const PORT = process.argv[2] || "8791";
const BASE = `http://127.0.0.1:${PORT}/`;
const PACK = "/sandbox/ipa-strudel";
const bundle = readFileSync("/sandbox/learnharness/plugins/strudel/dist/strudel-web.mjs", "utf8");

const sounds = JSON.parse(readFileSync(`${PACK}/sounds.json`, "utf8"));
const sj = JSON.parse(readFileSync(`${PACK}/strudel.json`, "utf8"));
const names = sounds.map((s) => s.name);
const slugs = sounds.filter((s) => s.name_kind === "slug").map((s) => s.name);

// Phase 0: consistency
const missingFiles = sounds.filter((s) => !existsSync(`${PACK}/${s.file}`));
const keyMismatch = names.filter((n) => !(n in sj));
console.log(`Phase 0  files on disk: ${sounds.length - missingFiles.length}/${sounds.length} | strudel.json keys match: ${keyMismatch.length === 0}`);
if (missingFiles.length) console.log("  MISSING:", missingFiles.map((s) => s.file).join(", "));
if (keyMismatch.length) console.log("  KEY MISMATCH:", keyMismatch.join(", "));

const browser = await puppeteer.launch(launchOpts(["--no-sandbox", "--disable-dev-shm-usage", "--autoplay-policy=no-user-gesture-required"]));
let ok = missingFiles.length === 0 && keyMismatch.length === 0;
try {
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><head><meta charset='utf-8'></head><body></body></html>", { timeout: 30000 });
  const res = await page.evaluate(async (bundleSrc, baseUrl, sounds, slugs) => {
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

    const map = Object.fromEntries(sounds.map((s) => [s.name, s.file]));
    await strudel.samples(map, baseUrl, { prebake: true });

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
      for (let i = 0; i < 50; i++) {           // wait until quiet (max 2.5 s)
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

    const out = { decode: [], parseSlug: null, batches: [], spot: [], hushWorked: true };

    // Phase 1: decode all files via localhost
    const ctx = new AudioContext();
    for (const s of sounds) {
      try {
        const r = await fetch(baseUrl + s.file);
        if (!r.ok) { out.decode.push({ name: s.name, error: "HTTP " + r.status }); continue; }
        const audio = await ctx.decodeAudioData(await r.arrayBuffer());
        out.decode.push({ name: s.name, dur: +audio.duration.toFixed(2) });
      } catch (e) { out.decode.push({ name: s.name, error: String(e).slice(0, 100) }); }
    }

    // Phase 2: parse check — all 77 slugs in one pattern
    out.parseSlug = listen(() => { strudel.evaluate(`s("${slugs.join(" ")}")`); }) || "OK";
    await new Promise((r) => setTimeout(r, 300));

    // Phase 3: batched audio (6 batches x 40)
    const B = 40;
    for (let i = 0; i < sounds.length; i += B) {
      await hushWait();
      const batch = sounds.slice(i, i + B);
      const err = listen(() => { strudel.evaluate(`s("${batch.map((s) => s.name).join(" ")}").gain(4).fast(2)`); });
      const peak = await peakFor(2000);
      out.batches.push({ from: i, n: batch.length, peak, err });
    }

    // Phase 4: spot tests with per-symbol isolation
    const spotNames = ["p", "ʃ", "ŋ", "tsʼ", "ɡb", "a", "i",
      "voiceless-bilabial-nasal",          // m̥ (slug)
      "voiced-palatal-lateral-fricative",  // ʎ̝ (slug, .opus)
      "mid-back-unrounded",                // ɤ̞ (slug, .opus)
      "palatal-lateral-ejective-affricate",// c𝼆ʼ (slug)
      "voiceless-bilabial-implosive",      // ɓ̥ (slug)
      "retrflx-click"];                    // k𝼊 (slug)
    for (const nm of spotNames) {
      const quiet = await hushWait();
      if (!quiet) out.hushWorked = false;
      const err = listen(() => { strudel.evaluate(`s("${nm}").gain(4)`); });
      const peak = await peakFor(1500);
      out.spot.push({ name: nm, peak, err, quiet });
    }
    await hushWait();

    // Phase 5: CORS spot-check
    for (const u of [
      "https://upload.wikimedia.org/wikipedia/commons/5/51/Voiceless_bilabial_plosive.ogg",
      "https://upload.wikimedia.org/wikipedia/commons/9/91/Close_front_unrounded_vowel.ogg",
      "https://upload.wikimedia.org/wikipedia/commons/c/c3/Voiceless_Bilabial_Nasal.ogg",
    ]) {
      try {
        const r = await fetch(u);
        const b = await r.arrayBuffer();
        out.cors = out.cors || [];
        out.cors.push({ file: u.split("/").pop(), status: r.status, kb: Math.round(b.byteLength / 1024) });
      } catch (e) {
        out.cors = out.cors || [];
        out.cors.push({ file: u.split("/").pop(), error: String(e).slice(0, 100) });
      }
    }
    return out;
  }, bundle, BASE, sounds, slugs);

  // report
  const decFails = res.decode.filter((d) => d.error);
  console.log(`Phase 1  decode: ${res.decode.length - decFails.length}/${res.decode.length} ok`);
  for (const d of decFails) console.log("   DECODE FAIL:", d.name, d.error);
  console.log(`Phase 2  parse (77 slugs): ${res.parseSlug}`);
  const batchFails = res.batches.filter((b) => b.err || b.peak <= 25);
  for (const b of res.batches) console.log(`Phase 3  batch[${b.from}..${b.from + b.n}] peak=${b.peak}${b.err ? " ERR: " + b.err : ""}`);
  console.log(`Phase 4  spot tests (hush isolation worked: ${res.hushWorked}):`);
  for (const s of res.spot) console.log(`   ${s.name.padEnd(36)} peak=${String(s.peak).padStart(3)}${s.err ? " ERR: " + s.err : ""}${s.quiet ? "" : " [baseline-not-quiet]"}`);
  console.log("Phase 5  CORS:");
  for (const c of res.cors || []) console.log("  ", c.error ? "ERROR " + c.error : `HTTP ${c.status} ${c.kb}KB`, c.file);

  const spotFails = res.spot.filter((s) => s.err || s.peak <= 25);
  ok = ok && decFails.length === 0 && res.parseSlug === "OK" && batchFails.length === 0 && spotFails.length === 0
       && (res.cors || []).every((c) => !c.error && c.status === 200);
  console.log(`\n${ok ? "ALL CHECKS PASSED ✓" : "FAILURES PRESENT ✗"}`);
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}