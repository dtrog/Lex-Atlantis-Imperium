# Wave 39 QA verification — Clean Sand on the combined tree (qa-engineer, t5)

Attempt: 51e52a3a-58c1-4b1b-926e-7e4ca068dd83 · Not committed.

## Tree under test
- Lint/test/build run 2026-12-15T19:17:33Z–19:18:13Z at HEAD `21a2a07` (expanded by external commits to `21a2a07`/… during the run; no source file changed — see checksum file); end HEAD `668326c` (external commit of our own checksum artifact).
- Source sha256 of the 8 Clean Sand / parity / ledger files is unchanged before and after all runs: `tests/e2e/wave39-qa-source-sha256.txt` (`sha256sum -c` all OK).
- Combined tree includes Clean Sand (arenaGear/combatEngine/arenaShow + tests) and the other team's Wave 39 Ludus Roll-Call (arenaLedger + docs parity) work, untouched by QA.

## Static / unit / build
| Check | Exit | Result |
| :--- | :---: | :--- |
| `npm run lint` | 0 | no diagnostics — `tests/e2e/wave39-qa-lint.log` |
| `npm test` | 0 | tests 1794, pass 1794, fail 0, cancelled 0, skipped 0, todo 0, duration_ms 23958.43 — `tests/e2e/wave39-qa-test.log` |
| `npm run build` | 0 | vite v8.4.0, 197 modules transformed, built in 3.21s; only pre-existing >500 kB chunk advisory — `tests/e2e/wave39-qa-build.log` |

## Production bundle (dist/)
- `dist/index.html` 1.41 kB, sha256 07291eb89dadda35269d8df22bacdf0fd7e66d461f16a362da38023cb378d185 (references only the two assets below)
- `dist/assets/index-BV6_n3Bx.js` 2,951.07 kB (gzip 830.57 kB), sha256 3777c3fe7b7b0c1911ccb230881e15b382bfa70f7c87e7756ab52b0f2860a924
- `dist/assets/index-Bo9XQUH_.css` 133.98 kB (gzip 24.17 kB), sha256 ba2e72a89021bc04bf9be80b3a95051e0826129ac95cd216196bcfca265af6f7

## Browser E2E (project runner, hardware GPU: swiftshader=false, no --build; runner serves tsx source)
Own invocation: `E2E_CHROME_NO_SANDBOX=1 node tests/e2e/run-e2e.mjs --tier=1 --filter="LA-(33|37|39|40|41|42)" --json=tests/e2e/wave39-qa-targeted-gpu.json`
- **6/6 passed, 0 failed, 61.6 s**, timestamp 2026-12-15T19:20:06.635Z, every result error=null.
- LA-33 (real-time show mounts CombatArena3D / seeded wound worn) PASS 4357 ms; LA-37 Rivals' Dossier PASS 7841 ms; LA-39 Training Yard PASS 4521 ms; LA-40 Wall of Names PASS 3576 ms; LA-41 Chemist/Eugenicist outcome previews PASS 8041 ms; LA-42 Ludus Roll-Call PASS 6866 ms.
- Log/JSON: `tests/e2e/wave39-qa-targeted-gpu.log` / `.json`. Zero retries/flakes observed in this run.

Corroborating external full-suite run on the same tree (started by another session, not QA's invocation; recorded here as cross-check only):
- `tests/e2e/wave39-la-gpu.log` / `.json`: hardware GPU, tests 42, passed 42, failed 0, total 291.3 s, timestamp 2026-12-15T19:20:16.815Z, no result errors.

## Screenshot / browser proof
- `tests/e2e/wave39-qa-arena-show.png` (1440×900, 481721 bytes, sha256 cbff4c4e997e19c8492c6089e5dec84fd8151dbae2045058fc7d3eb57f3532bb) — live watch-only Gladiator Games show (House Card, fighters rail, 3D stage); captured via AppDriver at HEAD `668326c` with no browser errors; see `tests/e2e/wave39-qa-capture.log`.
- Note: Wave 39 Clean Sand is an engine attribution fix; the UI intentionally does not change, so the screenshot is browser proof of the show, not a visual diff.

## Caveats
- Concurrent external E2E load (another GPU LA run and a long-running SwiftShader tier-1 run) was present on the host during QA's run; 6/6 still passed first try. The external full LA run also passed 42/42.
- Working tree also carries other teams' changes: modified `docs/screenshots/office-docket-ledger-wave34.png`, `docs/screenshots/office-outcomes-wave38.png` and untracked `tests/e2e/wave39-la-gpu.{log,json}` — not made by QA, preserved. QA committed nothing.
- Bundle hash above is the production build from source state whose file hashes match the tested tree; E2E itself runs against tsx source via the dev server, not dist.
