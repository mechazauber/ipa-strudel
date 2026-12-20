#!/usr/bin/env python3
"""Polite, resumable, ADAPTIVE downloader for the IPA Strudel sample pack.

Pacing policy (Wikimedia rate-limited us at ~2 req/s earlier):
  - start at 3 s between requests (+-0.4 s jitter)
  - on HTTP 429: honour Retry-After, then double the interval (cap 12 s)
  - after 5 consecutive successes: halve the interval (floor 2 s)
  - size-verify every file; skip files already present with correct size
Progress + final summary go to /sandbox/ipa-strudel/download.log.
"""
import json, os, random, time, urllib.request, urllib.error

B = '/sandbox/ipa-strudel'
SAMP = f'{B}/samples'
os.makedirs(SAMP, exist_ok=True)
jobs = json.load(open('/sandbox/.hermes/cache/scratch/ipa_build/jobs.json'))
UA = {'User-Agent': 'IPA-Strudel-SoundLibrary/1.0 (personal live-coding sample pack; single-client fetch) python-urllib/3'}

log = open(f'{B}/download.log', 'a', buffering=1)
def logp(*a): print(*a, file=log, flush=True)

interval = 3.0
STREAK = 0
logp(f'=== adaptive download start: {len(jobs)} jobs, interval={interval}s ===')
ok = skip = fail = 0
fails = []
for i, j in enumerate(jobs):
    dest = f'{SAMP}/{j["slug"]}.{j["ext"]}'
    if os.path.exists(dest) and os.path.getsize(dest) == j['size']:
        skip += 1
        continue
    for att in range(8):
        try:
            req = urllib.request.Request(j['url'], headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                data = r.read()
            if len(data) != j['size']:
                raise IOError(f'size {len(data)} != expected {j["size"]}')
            open(dest, 'wb').write(data)
            ok += 1
            STREAK += 1
            if STREAK >= 5 and interval > 2.0:
                interval = max(2.0, interval / 2)
                STREAK = 0
                logp(f'  (success streak -> interval {interval:.1f}s)')
            logp(f'[{i+1}/{len(jobs)}] OK {j["slug"]}.{j["ext"]} ({len(data)}b) interval={interval:.1f}s')
            break
        except urllib.error.HTTPError as e:
            if e.code == 429:
                try: wait = int(e.headers.get('Retry-After', '0') or 0)
                except Exception: wait = 0
                interval = min(12.0, interval * 2)
                STREAK = 0
                wait = wait or min(30 * (att + 1), 120)
                logp(f'[{i+1}/{len(jobs)}] 429 {j["slug"]}: Retry-After={wait}s, interval->{interval:.1f}s')
                time.sleep(wait)
            else:
                logp(f'[{i+1}/{len(jobs)}] HTTP {e.code} {j["slug"]}: retry (att {att+1})')
                time.sleep(min(10 * (att + 1), 60))
        except Exception as e:
            logp(f'[{i+1}/{len(jobs)}] ERR {j["slug"]}: {e!r} retry (att {att+1})')
            time.sleep(min(5 * (att + 1), 30))
    else:
        fail += 1
        fails.append(j['slug'])
        logp(f'[{i+1}/{len(jobs)}] FAIL {j["slug"]}')
    time.sleep(interval + random.uniform(-0.4, 0.4))

logp(f'=== DONE ok={ok} skip={skip} fail={fail} fails={fails} ===')