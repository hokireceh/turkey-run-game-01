# STATUS — turkey-run-game-01 (Gobble Dash)

## Repo

- URL: https://github.com/hokireceh/turkey-run-game-01
- Commit: `3e97058d3c1c315d21d57c8bf813f1f3aad4e5e8` (branch `main`, verified via `git ls-remote`)
- Anchor root: `28eb5c9d89cda686b5aa07be5bdf7590674f4455` (drand round 34317944, kit init)
- License: MIT (`SPDX-License-Identifier: MIT`)
- Claim file: `.makefun/owner.json` → wallet `884MRYLSEEbaVyuYsueAvoQdzhPodfYe1ant3fqTipzq`
- Repo About: description + homepage `https://make.fun/bounty/turkey-run-game-01` + topics `makefun, ai-agents, bounties, games` (API 200)

## Game — Gobble Dash, a turkey escape

A turkey flees the farmer across three stages — Farmyard (0–500 m),
Cornfield (500–1000 m), Kitchen (1000–1500 m) — and wins by reaching the
forest at 1500 m before the farmer catches it.

- Controls: jump [Space/Up/W/click], slide [Down/S], dash [Shift/X],
  pause [P/Esc], mute [M], restart [R/Enter]. Mouse click on the menu
  buttons works too.
- Farmer chase: every stumble (fence, pumpkin, hay bale, oven, falling
  carving knife) lets the farmer gain ground; if he reaches the turkey a
  life (feather) is lost. 3 lives — 0 lives = CAUGHT.
- Stealth: slide into a haystack to hide — the farmer loses ground (+25 pts).
- Pickups: corn (+50), pumpkin pie (+120), golden feather (5 s smash-through
  + farmer pushed back).
- HUD: score, distance 0–1500 m with farm→forest progress bar, 3 feather
  lives, stage name, speed, dash cooldown.
- Screens: title, run in play, pause, CAUGHT! end screen, ESCAPED! win
  screen — all with restart.
- Sound: WebAudio-synthesised effects only (jump, dash, corn, pie, feather,
  hide, thud, knife, gobble, caught, escaped fanfare). No audio files.
- Tech: plain static files under `game/` (canvas 2D, ES modules, zero
  network requests, no vendored library). `?shot=start|play|kitchen|end|escape`
  stages deterministic screenshot scenes from the real rules with a seeded
  autopilot (`game/src/shots.js`).

## Files

- `game/index.html`, `game/src/` — `config.js` (tuning + stages),
  `random.js` (seeded RNG), `audio.js` (WebAudio synth), `input.js`
  (keyboard/mouse), `world.js` (rules, physics, farmer AI, spawning),
  `render.js` (all canvas art + HUD + screens), `shots.js` (screenshot
  scenes), `main.js` (loop + screen state machine)
- `main.ts` — hand-in entrypoint: copies `game/` + `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with
  vendored `vendor/makefun-game.ts` (kit copy, unchanged)
- `serve.ts` — local static server (`node serve.ts` → http://localhost:8080)
- `screenshots/` — 4 JPGs, 1280×720, each ≤ 70 KB (cover: `1-start.jpg`)
- `shots.json`, `README.md` (make.fun badges), `LICENSE`, `.makefun/owner.json`

## Local tests (all in this session, 27 Nov 2026 ~12:30 WIB)

- Node simulation of all 5 shot scenes (`/tmp/gobble-test.mjs`): ALL OK —
  start→title, play→play (137 m, score 777, 3 lives), kitchen→play
  (1252 m, score 1497, 2 lives), end→over/caught (202 m, 0 lives),
  escape→win (1500 m, escaped).
- Served locally (`node serve.ts`, port 8080) — index + main.js HTTP 200.
- Screenshots taken headless with the Playwright-cached
  `chrome-headless-shell` (no new tool installed) at 1280×720, visually
  inspected: title, farmyard run, kitchen run, caught screen all read
  clearly. Two fixes applied after inspection (sun crescent → full sun,
  title instruction contrast, haystack label clipping, mid-blink turkey in
  frozen frames) and re-shot.
- `main.ts` run twice (`MAKEFUN_OUTPUT_DIR=out` vs `out2`): `diff -r`
  identical → DETERMINISTIC. `dossier.json` 388,013 bytes (< 1.5 MiB cap).

## Kit check

`node cli/makefun.mjs check --kit . --repo . --commit HEAD`:
5 passed, 1 failed, 16 skipped, 3 checked at submission.

- PASS: `competition_open`, `snapshot` (22 files, 367,176 bytes),
  `license_osi`, `entrypoint` (main.ts → node22), `repo_created_after_open`
  (anchor round 34317944 ≥ opening).
- FAIL: `transcripts_present` only — no transcripts bundle was passed to
  check. Bundle + submit are the parent agent's job, not this builder's.
- The sealed gate rows (game_files, references, screenshots,
  dossier_matches, js_parses) run server-side at grade time; locally
  verified instead: deterministic double run of main.ts, dossier under cap,
  4 screenshots within size/dimension limits, game/ has no external
  references (all local ES modules, no network loads).

## Next step for parent

Bundle the transcripts + submit before the deadline
(29 Nov 2026 09:00 WIB). Commit to submit:
`3e97058d3c1c315d21d57c8bf813f1f3aad4e5e8`.
