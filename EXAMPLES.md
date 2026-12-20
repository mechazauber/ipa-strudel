# Example usage

Every pattern below was verified in headless Chrome against the hosted pack
(`verify/examples_demo.mjs`, 2026-12-20): all parse, all audible (master-bus
peaks 61–85). Paste them into [strudel.cc](https://strudel.cc) or any Strudel REPL.

## Load the library

```strudel
samples('github:mechazauber/ipa-strudel')
```

(One-time per session. Alternatively paste `ipa-samples.js` for the
zero-dependency version, or use `strudel.wikimedia.json` from any static host.)

## 1. Consonant ping-pong

```strudel
s("p t k").fast(2)
```

The basics: voiceless stops. `.fast(2)` doubles the rate — crank it to `.fast(4)`
for a percussive run.

## 2. Fricative wash

```strudel
s("s ʃ f x").fast(2)
```

Continuous noise sounds as a "wash". Swap in `ʃ tʃ x ɣ h` for different textures.

## 3. Vowel glide

```strudel
s("a e i o u").slow(2)
```

The five cardinal vowels, stretched. Try `s("i e ɛ a ɑ ɔ o u").slow(4)` for the
full vowel space, or reverse it for a descending glide.

## 4. Spell a word

```strudel
s("s t ɹ u d ɛ l")
```

"strudel" in IPA: /ˈstɹuːdɛl/. Any word works as long as you have its sounds —
check `audition.html` (or the README table) for names. Add `.fast(2)` to speak faster.

## 5. The exotics (ASCII names)

Sounds whose IPA symbols contain combining diacritics or supplementary-plane
characters can't be typed into `s()` — use their ASCII names:

```strudel
s("voiceless-bilabial-implosive palatal-lateral-ejective-affricate retrflx-click").fast(2)
```

That's ɓ̥ (voiceless bilabial implosive), c𝼆ʼ (palatal lateral ejective affricate)
and k𝼊 (retroflex click). Full name table in the README; `audition.html` has
click-to-copy names for all 238.

## 6. Speed playground

```strudel
s("a a a a").speed("1 1.5 2 0.75")
```

`.speed()` is playback rate on samples: 2× turns /a/ into a chipmunk, 0.75×
makes it demonic. Combine with `.gain()` to keep levels even.

## 7. Layered beat

```strudel
stack(
  s("p t k t").fast(2),
  s("voiceless-bilabial-nasal ~ m ~").fast(2),
  s("a a a a").gain(0.5)
)
```

`stack()` layers patterns: stops as hi-hats, the voiceless-m̥ nasal (slug name)
and /m/ as a sparse bassline, vowels as a soft pad. `~` = rest.

## Tips

- `.gain(2)`–`.gain(4)` if a sound is quiet (d𝼅 / `voiced-retroflex-lateral-affricate`
  is the quietest at peak 0.05 — give it `.gain(2)`).
- `.fast(n)` multiplies rate; `.slow(n)` divides; both work on samples.
- One unparseable token kills the whole pattern — if nothing plays, check the
  name against the README table (77 sounds need ASCII names).