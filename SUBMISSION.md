# Devpost submission draft — Open Agentic Web Challenge
<!-- Deadline: 2027-01-11 08:00 PT = Beijing 2027-01-12 00:00. Fill PENDING links only with real, verified URLs. -->

## Project name
Party Rescue — the introvert rescuer for dead-air parties

## Tagline
Five browser agents parse your crew, pick a game that actually fits (with an honest misfit reason), remember what you loved, and hand you a hosting script — no server, no account, no key required.

## What it does
You describe tonight's group in one sentence ("6 coworkers, two shy, no drinking, 30 minutes").
`party_host` (Barry) delegates in your browser:
- `need_parser` extracts players / minutes / vibe / energy / constraints — it never guesses facts you didn't state.
- `game_recommender` scores a hand-written catalogue and returns the pick **plus why it fits and who it won't suit** (decision evidence, not just a result).
- `memory_keeper` recalls what this crew loved last time (localStorage only, one-click forget-me).
- `round_host` writes a first-round script you can read aloud, including a soft-drink downgrade so nobody is forced to drink.
Every agent-to-agent JSON message is shown on the page, so judges can audit the delegation instead of trusting a black box.
Beyond the single pick: an 18-game catalogue (each with a one-line how-to-play), a whole-evening
three-act plan (warm-up → main game → wind-down, hard constraints re-checked in every act) with a host cue sheet, big-group table split (25–30 players, honest leftover when impossible) (cumulative minute offsets, recomputed on reroll so cues never go stale) and a deterministic overrun trim — running late drops whole acts (closer first, then warm-up), never rescales a game below its real catalogue minutes or swaps games, and reports an impossible overrun instead of bending a constraint,
"not this one — reroll" that never breaks your constraints, alternatives with honest rejection
reasons, a shareable plan link (allow-listed fields only — never your text, memory or key),
an in-page conformance self-check panel (10 checks computed live from the manifest + network;
the organizers' Stage 1 checker remains authoritative), and a redacted agent-trace JSON export.

## How it conforms (MVP Profile 0.2)
- `agent-manifest.json` — network index, `front_man: party_host`, peer policy, BYOK router metadata.
- `party_rescue.network.json` — resolved, data-only agent graph (no includes, substitutions, local paths, or secrets).
- `links.json` — peer map with two genuinely complementary neighbours, also declared as
  `party_host` tool URLs with `link_labels`, origins in `allowed_peers`, policy deny-by-default:
  MeetupWeave (`https://pythonzjw.github.io/meetup-weave/meetup_weave` — find a time, venue,
  dietary-aware food, budget split: the parts of a party beyond the game) and Lingo Bridge
  (`https://lingo-bridge-271272218381.us-central1.run.app/lingo_bridge` — translate/localize the
  hosting script for multilingual guests). Contact only after explicit visitor consent naming the
  destination origin (page buttons do exactly this), credential-free GET of public agent files,
  exact network-name match, cross-origin redirect fails closed, unreachable peer degrades to the
  local plan. Both peers verified live-loadable 2027-01-01. Self-check requires tool refs /
  allowed_peers / link_labels / links bindings to agree, with no unused allowed origin.
- `runtime.js` — validates the graph and runs delegation entirely client-side.
- `sly_data` allow-list is empty; memory never leaves the browser.
- Grounded site actions (§6): `website_recommend_game` and `website_plan_evening` are declared in `actions.agentTools`, listed in party_host's tools, and executed locally in the browser over the deterministic catalogue. Optional BYOK: a visitor may paste their own key and Barry (party_host, with his published instructions) runs on their model via the BYOK router, calling those tools; the key stays in their browser and goes only to the router they chose, and if that run fails the deterministic local plan stands. The main path needs no key at all.

## Try it in 60 seconds (judge script)
1. Open the live site, click the demo preset (or type your own group sentence) → plan appears instantly, no key.
2. Read the "why / honest misfit" panel and scroll the agent-to-agent messages.
3. Hit reroll — the replacement still honours no-drinking/shy-friendly. Copy the share link, open it in a private window — same plan, no personal data in the URL.
4. Rate the game "loved", reload, run again — the memory keeper brings it back. Then hit forget-me and watch it disappear. Scroll to the conformance self-check panel for the 10 live checks.

## Honest limits
- Catalogue is 18 hand-written games; scoring is deterministic, not learned.
- BYOK agent run depends on the visitor's router allowing browser CORS; failure degrades gracefully.
- Official Stage 1 checker (cognizant-ai-labs/agentic-web conformance/check_site.mjs) file criteria all PASS against a local copy served with GitHub Pages' CORS headers (2026-12-30); the page check could not run in our sandbox (Chrome startup policy), so it is simulated by a scripted-model test instead — not claimed as run.

## Links
- Live site: https://alaofei27-lang.github.io/party-rescue-agentic/
- Public repo: https://github.com/alaofei27-lang/party-rescue-agentic
- Video (<2 min, human narration): https://www.youtube.com/watch?v=GyrJGYxfr7Q
