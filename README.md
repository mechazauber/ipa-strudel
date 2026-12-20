# IPA Strudel Sound Library

**238 recordings of International Phonetic Alphabet symbols** — every sound with audio on
Wikipedia's [IPA consonant chart](https://en.wikipedia.org/wiki/IPA_consonant_chart_with_audio)
(205) and [IPA vowel chart](https://en.wikipedia.org/wiki/IPA_vowel_chart_with_audio) (33) —
packaged as a Strudel sample library. **161 sounds are named by their IPA symbol itself**;
77 use ASCII names (see [Naming](#naming-symbols-vs-ascii-names) below).

## Quick start (no hosting needed)

Paste the whole of [`ipa-samples.js`](ipa-samples.js) into [strudel.cc](https://strudel.cc)
(or any Strudel REPL), then play:

```strudel
s("p t k ʔ h")          // consonants
s("i e a ɑ o u")         // vowels
s("p t k s ʃ m n ŋ").fast(2)
```

Layer them like any drum kit:

```strudel
stack(
  s("p*8").gain(0.9),
  s("[t k]*4").gain(0.6),
  s("voiceless-bilabial-nasal voiceless-alveolar-nasal").slow(2),   // m̥ n̥
  s("ɑ ɪ u").slow(3).gain(0.8)
)
```

More verified patterns — words, beats, the `.speed()` playground — in
[`EXAMPLES.md`](EXAMPLES.md).

## Naming: symbols vs ASCII names

Strudel's mini-notation parser (what `s("…")` tokens go through) accepts Unicode *letters*
but **rejects combining diacritics** (U+0300–036F, e.g. the ring in `m̥`, the dental arch in
`n̪`, the breve in `o̞`), modifier *symbols* (`˔ ˷`), and supplementary-plane IPA extension
letters (`𝼄 𝼅 𝼆 𝼈 𝼊`). Quoting and JS-array forms do **not** bypass the parser
(verified in headless Chrome — all fail with `[mini] parse error`).

So the library uses two naming schemes:

- **161 sounds** — named by the IPA symbol itself, typed directly: `s("p t k ʃ ʒ m n ŋ ʔ ɑ")`.
  Multi-codepoint symbols *without* combining marks work fine (`tsʼ`, `ɡb`, `ŋm`, `dɮ`, `ʡʢ`).
- **77 sounds** — named with an ASCII slug derived from the Commons filename
  (e.g. `m̥` → `voiceless-bilabial-nasal`, `ʎ̝` → `voiced-palatal-lateral-fricative`).
  Type or copy these: `s("voiceless-bilabial-nasal")`.

The full symbol → name mapping is in [`sounds.json`](sounds.json) (`symbol`, `name`,
`name_kind` fields) and in [`audition.html`](audition.html) (click any name to copy it).

## Files

| File | Purpose |
|---|---|
| `ipa-samples.js` | paste-ready `samples({…})` map — 238 entries, live Wikimedia URLs |
| `strudel.json` | pack manifest (`_base` + relative `samples/` paths) — this is what `samples('github:mechazauber/ipa-strudel')` loads |
| `strudel.wikimedia.json` | absolute-URL map (no `_base`) — host it on any static host/gist → `samples('https://…/strudel.wikimedia.json')` |
| `samples/` | the 238 audio files (14.6 MB: 208 ogg, 17 wav, 11 oga, 2 opus) |
| `sounds.json` | metadata: symbol → name → articulation (place/manner/voicing, height/backness/rounding), license, author, URLs |
| `ATTRIBUTIONS.md` | per-file credits — **required** for the CC BY-SA files |
| `audition.html` | browser audition table (mp3 streams, filter box, click-to-copy names) |
| `verify/verify_full.mjs` | headless-Chrome verification (decode ×238, parse, batched+spot playback, CORS) |
| `EXAMPLES.md` | verified example patterns (load, words, beats, `.speed()` playground) |
| `verify/verify_github.mjs` | verifies the hosted pack via `samples('github:mechazauber/ipa-strudel')` |
| `verify/audio_audit.mjs`, `verify/amplitude_audit.mjs` | per-symbol parse/play audit + amplitude audit |
| `_meta/` | build provenance (extraction records, job list) |

### Hosted pack

This library is published at **https://github.com/mechazauber/ipa-strudel** — audio streams
from the repo itself (`strudel.json` has `_base` → `raw.githubusercontent.com`). In any REPL:

```strudel
samples('github:mechazauber/ipa-strudel')
s("p t k voiceless-bilabial-nasal ʃ ɑ")
```

Prefer lighter streaming straight from Wikimedia (no repo download)? Use
`strudel.wikimedia.json` from any static host/gist, or just paste `ipa-samples.js`.

## Typeable symbols (161)

Copy any of these straight into `s("…")`.

**Consonants (132):**
ɹ tsʼ sʼ tʼ l kǁ tɬʼ ɬʼ n ɾ r ɕʼ ɸʼ pʼ m ʙ kʘ kǀ tθʼ θʼ ʡ ʔ ɥ ŋm ʋ fʼ ⱱ ɱ j cʼ ʎ ɲ tʃʼ ʃʼ kǂ kǃ ɻ ʈʼ tʂʼ ʂʼ ɽ ɭ ɳ qχʼ χʼ qʼ ɴ ʀ kxʼ xʼ kʼ ʟ ŋ ɫ ɡɓ ᶑ ɗ dɮ ɺ ɮ d z dz dʑ ʑ bβ β ɓ b ð ʡʢ ʢ ɦ ɡb v w ɟʝ ʝ ʄ ɟ ʒ ʕ dʐ ʐ ɖ ɽr ɢʁ ʁ ʛ ɢ ɡɣ ɰ ɣ ɠ ɡ tɬ ɬ t s ts tɕ ɕ pɸ ɸ p θ ɧ ʡʜ ʜ ʔh h tp kp qp f ʍ cç ç c ʃ ħ tʂ tꞎ ꞎ ʂ ʈ qχ χ q kx x k

**Vowels (29):**
o ɤ ɵ ɘ ø e u ɯ ʉ ɨ y i ə ʊ ʏ ɪ ɐ æ ɞ ɜ œ ɛ ɑ ä ɶ ɔ ʌ ɒ a

## Sounds with ASCII names (77)

| Symbol | Strudel name | Description |
|---|---|---|
| β̞ | `bilabial-approximant` | voiced bilabial approximant |
| ˷ | `creaky-voiced-glottal-approximant` | voiced glottal approximant |
| ʡ̆ | `epiglottal-flap` | Epiglottal flap |
| n̼ | `linguolabial-nasal` | voiced linguolabial nasal |
| c𝼆ʼ | `palatal-lateral-ejective-affricate` | voiceless p lateral affricate |
| ɹ̠ | `postalveolar-approximant` | voiced postalveolar approximant |
| k𝼊 | `retrflx-click` | Retrflx click |
| ʟ̠ | `uvular-lateral-approximant` | voiced uvular lateral approximant |
| k𝼄ʼ | `velar-lateral-ejective-affricate` | voiceless v lateral affricate |
| n̪ | `voiced-dental-nasal` | voiced dental nasal |
| ⱱ̟ | `voiced-bilabial-flap` | voiced bilabial tap/flap |
| l̪ | `voiced-dental-lateral-approximant` | voiced dental lateral approximant |
| d̪ð | `voiced-dental-non-sibilant-affricate` | voiced dental non-sibilant affricate |
| d̪z̪ | `voiced-dental-sibilant-affricate` | voiced dental sibilant affricate |
| d̪ | `voiced-dental-stop` | voiced dental plosive |
| b̪v | `voiced-labiodental-affricate` | voiced labiodental non-sibilant affricate |
| b̪ | `voiced-labiodental-plosive` | voiced labiodental plosive |
| ð̼ | `voiced-linguolabial-fricative` | voiced linguolabial non-sibilant fricative |
| d̼ | `voiced-linguolabial-stop` | voiced linguolabial plosive |
| ɟʎ̝ | `voiced-palatal-lateral-affricate` | voiced palatal lateral affricate |
| ʎ̆ | `voiced-palatal-lateral-flap` | Voiced palatal lateral flap |
| d̠ʒ | `voiced-palato-alveolar-affricate` | voiced postalveolar sibilant affricate |
| l̠ | `voiced-postalveolar-lateral-approximant` | voiced postalveolar lateral approximant |
| n̠ | `voiced-postalveolar-nasal` | voiced postalveolar nasal |
| d̠ɹ̠˔ | `voiced-postalveolar-non-sibilant-affricate` | voiced postalveolar non-sibilant affricate |
| ɹ̠˔ | `voiced-postalveolar-non-sibilant-fricative` | voiced postalveolar non-sibilant fricative |
| r̠ | `voiced-postalveolar-trill` | voiced postalveolar trill |
| d𝼅 | `voiced-retroflex-lateral-affricate` | voiced retroflex lateral affricate |
| 𝼈 | `voiced-retroflex-lateral-flap` | voiced retroflex lateral tap/flap |
| 𝼅 | `voiced-retroflex-lateral-fricative` | voiced retroflex lateral fricative |
| ɻ˔ | `voiced-retroflex-non-sibilant-fricative` | voiced retroflex non-sibilant fricative |
| ɢ̆ | `voiced-uvular-tap` | voiced uvular tap/flap |
| ɡʟ̝ | `voiced-velar-lateral-affricate` | voiced velar lateral affricate |
| ʟ̝ | `voiced-velar-lateral-fricative` | voiced velar lateral fricative |
| ɗ̥ | `voiceless-alveolar-implosive` | voiceless a voiceless |
| ɓ̥ | `voiceless-bilabial-implosive` | voiceless bl voiceless |
| kɓ̥ | `voiceless-labial-velar-implosive` | Voiceless-labial–velar-implosive |
| ᶑ̥ | `voiceless-retroflex-implosive` | Voiceless-retroflex-implosive |
| ʛ̥ | `voiceless-uvular-implosive` | voiceless u voiceless |
| ɠ̊ | `voiceless-velar-implosive` | voiceless v voiceless |
| n̥ | `voiceless-alveolar-nasal` | voiceless alveolar nasal |
| m̥ | `voiceless-bilabial-nasal` | voiceless bilabial nasal |
| l̥ | `voiceless-alveolar-lateral-approximant` | voiceless alveolar lateral approximant |
| ɺ̥ | `voiceless-alveolar-lateral-flap` | voiceless alveolar lateral tap/flap |
| ɾ̥ | `voiceless-alveolar-tap` | voiceless alveolar tap/flap |
| r̥ | `voiceless-alveolar-trill` | voiceless alveolar trill |
| ʙ̥ | `voiceless-bilabial-trill-with-aspiration` | voiceless bilabial trill |
| t̪θ | `voiceless-dental-non-sibilant-affricate` | voiceless dental non-sibilant affricate |
| t̪s̪ | `voiceless-dental-sibilant-affricate` | voiceless dental sibilant affricate |
| s̪ | `voiceless-dental-sibilant-fricative` | voiceless dental sibilant fricative |
| t̪ | `voiceless-dental-stop` | voiceless dental plosive |
| p̪f | `voiceless-labiodental-affricate` | voiceless labiodental non-sibilant affricate |
| ɱ̊ | `voiceless-labiodental-nasal` | voiceless labiodental nasal |
| p̪ | `voiceless-labiodental-plosive` | voiceless labiodental plosive |
| θ̼ | `voiceless-linguolabial-fricative` | voiceless linguolabial non-sibilant fricative |
| t̼ | `voiceless-linguolabial-stop` | voiceless linguolabial plosive |
| ʄ̥ | `voiceless-palatal-implosive` | Voiceless palatal implosive |
| c𝼆 | `voiceless-palatal-lateral-affricate` | voiceless palatal lateral affricate |
| 𝼆 | `voiceless-palatal-lateral-fricative` | voiced palatal lateral fricative |
| ɲ̊ | `voiceless-palatal-nasal` | voiceless palatal nasal |
| t̠ʃ | `voiceless-palato-alveolar-affricate` | voiceless postalveolar sibilant affricate |
| t̠ɹ̠̊˔ | `voiceless-postalveolar-non-sibilant-affricate` | voiceless postalveolar non-sibilant affricate |
| ɹ̠̊˔ | `voiceless-postalveolar-non-sibilant-fricative` | voiceless postalveolar non-sibilant fricative |
| 𝼈̊ | `voiceless-retroflex-lateral-flap` | voiceless retroflex lateral tap/flap |
| ɳ̊ | `voiceless-retroflex-nasal` | voiceless retroflex nasal |
| ɻ̊˔ | `voiceless-retroflex-non-sibilant-fricative` | voiceless retroflex non-sibilant fricative |
| ɽ̊r̥ | `voiceless-retroflex-trill` | voiceless retroflex trill |
| ɴ̥ | `voiceless-uvular-nasal` | voiceless uvular nasal |
| ʀ̥ | `voiceless-uvular-trill` | voiceless uvular trill |
| k𝼄 | `voiceless-velar-lateral-affricate` | voiceless velar lateral affricate |
| 𝼄 | `voiceless-velar-lateral-fricative` | voiced velar lateral fricative |
| ŋ̊ | `voiceless-velar-nasal` | voiceless velar nasal |
| ʎ̝ | `voiced-palatal-lateral-fricative` | voiced palatal lateral fricative |
| o̞ | `mid-back-rounded-vowel` | mid back rounded vowel |
| ø̞ | `mid-front-rounded-vowel` | mid front rounded vowel |
| e̞ | `mid-front-unrounded-vowel` | mid front unrounded vowel |
| ɤ̞ | `mid-back-unrounded` | mid back unrounded vowel |

## Licensing & provenance

Audio originates from the Wikipedia IPA chart pages, served via Wikimedia Commons.
Per-file licenses (see `ATTRIBUTIONS.md`): CC BY-SA 3.0 (148), CC BY-SA 4.0 (53),
CC0 (28), public domain (5), CC BY 4.0 (2), CC BY 2.5 (1), CC BY 3.0 (1).

- **CC BY-SA** files require attribution (keep `ATTRIBUTIONS.md` with any redistribution)
  and share-alike *for the recordings themselves*.
- **CC0 / public domain** files have no restrictions.
- The Strudel configuration in this pack (maps, metadata, docs) is original work.

## Format compatibility

- **Chrome / Firefox**: all 238 files decode (verified via Web Audio `decodeAudioData`),
  including the `.oga` and `.opus` files.
- **Safari**: `.ogg`/`.oga`/`.opus` may not decode — convert those to `.wav`/`.mp3`
  if Safari support is needed (ffmpeg is not installed on this machine; say the word).

## Verification (headless Chrome + puppeteer, 2026-12-20)

- ✅ files: 238/238 downloaded (14.6 MB), `strudel.json` keys ↔ metadata names consistent
- ✅ decode: 238/238 files decode via Web Audio (durations 0.54–4.49 s)
- ✅ amplitude: 0 silent files; 237/238 peak ≥ 0.05 (`d𝼅` is quieter at 0.05 — use `.gain(2)`)
- ✅ parse: all 77 ASCII names parse; all 161 symbol names parse (per-symbol audit)
- ✅ playback: 6 batches of 40 names → master-bus peaks 104–128; 13 spot sounds (incl. both
  `.opus`, ejectives, implosives, clicks) → peaks 70–128, all audible
- ✅ CORS: `upload.wikimedia.org` fetches return HTTP 200 cross-origin (paste-ready map viable)
- ✅ hosted: `samples('github:mechazauber/ipa-strudel')` resolves from this repo and symbol-only,
  slug-only and mixed patterns all play (master-bus peak 128) — `verify/verify_github.mjs`
- ⚠️ mini-notation parser rejects combining diacritics in tokens — hence the 77 ASCII names

## Notes

- Most recordings pronounce the sound in a consistent context, following the charts'
  methodology; clip lengths ~0.6–3 s.
- The consonant chart has 219 cells; 5 (`n̪̊`, `n̠̊`, `tɹ̝̊`, `dɹ̝`, `z̪`) have no separate
  recording and are not in the library — every sound *with* audio on the charts is here.
- `˷` (U+02F7) is the symbol the chart/HF dataset attach to the "creaky-voiced glottal
  approximant" recording; its Strudel name is `creaky-voiced-glottal-approximant`.
