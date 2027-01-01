# Party Rescue — an open agentic website

**The introvert rescuer for dead-air parties.** A small agent network runs entirely in the
visitor's browser: `party_host` (Barry) delegates to `need_parser`, `game_recommender`,
`memory_keeper` and `round_host` to parse your group, recommend a game that actually fits
(with an honest misfit reason), remember what your crew loved, and write a first-round
hosting script you can read aloud.

Built for the Open Agentic Web Challenge (MVP Profile 0.2).

## How it conforms

| Requirement | Where |
|---|---|
| Public manifest | `agent-manifest.json` (network name, `front_man`, `hocon`, peer policy, BYOK router metadata) |
| Resolved data-only network | `party_rescue.network.json` (no includes, no substitutions, no local paths, no secrets) |
| Peer link map | `links.json` — two declared neighbours: `meetup_weave`, `lingo_bridge` |
| Browser runtime | `runtime.js` — validates the graph, runs delegation, emits agent-to-agent JSON messages |
| Interface | `index.html` — form + visualized message flow + memory/forget-me |
| Pluggable inference | Deterministic local path needs no key; optional BYOK (OpenAI-compatible) only polishes wording, key stays in the visitor's browser and goes only to their chosen router |
| Private context | `sly_data` allow-list is empty; memory never leaves the browser |
| Peer contact | Deny-by-default; only [MeetupWeave](https://pythonzjw.github.io/meetup-weave/meetup_weave) (time/venue/food/budget) and [Lingo Bridge](https://lingo-bridge-271272218381.us-central1.run.app/lingo_bridge) (translation) declared in `party_host` tools + `allowed_peers`, contacted only after explicit visitor consent naming the origin, credential-free GET of public agent files, graceful degradation |

## What you get
- 18-game catalogue with how-to-play, why/honest-misfit evidence and alternatives with rejection reasons
- Whole-evening three-act plan with a host cue sheet (cumulative minute offsets) and a deterministic "running 10 min late" trim that drops whole acts (closer first, then warm-up) and never rescales a game below its real catalogue minutes — segment lengths are always the catalogue length, setup/transitions charged to the spare, impossible overruns reported not faked; hard constraints (no-drinking, shy-friendly) re-checked every act, on reroll and after trimming — and they are a wall, not a score penalty: reroll away every compliant game and you get an honest "out of games" with the excluded games listed as not selectable, never a bent constraint
- Big-group table split: 25–30 players split into the fewest balanced tables inside the game's range; impossible splits report the leftover honestly instead of faking a fit
- Shareable plan link (allow-listed fields only), in-page conformance self-check panel, redacted trace export
- Scenario-aware memory (same game, different crew = different verdict), one-click forget-me

## Run locally

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory .
# open http://127.0.0.1:4173/
node --test test/*.test.js
```

## Deploy

Static hosting with CORS on the JSON files (e.g. GitHub Pages — `.nojekyll` included so
dot-directories survive). Submit the exact page URL that serves `agent-manifest.json`.

## Honest limits

- 18 hand-written games, each with a one-line how-to-play; scoring is deterministic, not learned.
- BYOK agent run depends on the visitor's router allowing browser CORS; failure degrades to the local plan.
- Not yet validated against the organizers' Stage 1 checker on a public URL (needs deployment).

MIT licensed. No accounts, no tracking, no server.
