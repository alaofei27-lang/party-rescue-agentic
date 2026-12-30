# Deploy checklist — Open Agentic (GitHub Pages)
<!-- Needs du's own GitHub/GitLab account. Team never registers accounts for him. -->

## Steps (du, ~10 min, Muse accompanies)
1. Create a **public** repo (e.g. `party-rescue`) on du's GitHub.
2. Push this folder's contents to the repo root (`.nojekyll` included — keep it).
3. Repo Settings → Pages → Deploy from branch `main`, folder `/ (root)`.
4. Wait for the Pages URL: `https://<user>.github.io/party-rescue/`

## Verify before submitting (team runs these on the real URL)
- [ ] First: `node scripts/preflight.js https://<user>.github.io/party-rescue/`
      — checks every file 200 under the subpath, Content-Type, CORS header,
      manifest/network/links agreement on `front_man`, and no
      secrets/localhost/local-path leaks. Fix every FAIL, then continue below.
- [ ] Incognito open the Pages URL — page loads, demo preset produces a plan with no key.
- [ ] Direct-open each file under the subpath (all must be 200, not 404):
      `agent-manifest.json`, `party_rescue.network.json`, `links.json`, `runtime.js`
      (Relative asset paths are test-enforced: `node --test test/conformance.test.js`.)
- [ ] CORS: `curl -sI -H "Origin: https://example.com" <pages-url>agent-manifest.json`
      → expect `access-control-allow-origin: *` (GitHub Pages sends this by default).
- [x] Run the organizers' Stage 1 checker file criteria (all PASS locally with Pages CORS headers, 2026-12-30; M4 byok_router + N10 grounded actions fixed). Page check still to run where Chrome starts; simulated by scripted-model test meanwhile.
- [ ] BYOK failure path: paste a bogus key → local plan still stands, error note shows.
- [ ] Video: YouTube set to **Public**, plays in incognito, < 2:00, human narration.
- [ ] Fill the three PENDING links in SUBMISSION.md with the verified URLs, then submit on Devpost
      well before Beijing 2027-01-12 00:00 (don't submit in the last hour).

## Known traps
- Project Pages live under a subpath — absolute `/asset` paths 404 there. Already guarded by test.
- Renaming the repo changes the URL; re-run the checker after any rename.
- The same public repo can also host the Cloud9/Twilio repos as siblings — one account, three repos.
