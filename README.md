# Shift Gap | Coverage Audit

**[Live production app](https://shift-gap.amplify.app)**

A static, evidence-first workplace-efficiency tool for configurable 1–5-person staffing coverage from 09:00 to 17:00 in a single local time zone. Paste anonymous start,end pairs (one per line). The app computes target staff-minutes, deficit and above-target time; save a baseline, revise the anonymous schedule and compare under the same target. It sends no roster data anywhere and uses no external libraries.

## Try the realistic synthetic case
1. Click Example: 09:00–14:00 and 12:00–15:00. Eight hours booked, six hours covered, two hours uncovered (15:00–17:00).
2. Change the second shift to 14:00–17:00 and select Audit shifts. Eight hours covered, zero uncovered.
3. Enter an invalid overnight row. The input is rejected and stale results are cleared. Reset with Example.

This illustrates a coverage calculation, not a staffing recommendation. Split breaks manually. It excludes overnight shifts, employee identities, contractual staffing rules, and actual attendance verification. The proposed change requires human agreement. Baselines remain in the tab only.

For a two-person target, add a third 09:00–17:00 shift to the first example. Save baseline, then change the 12:00–15:00 shift to 14:00–17:00: the requested 960 staff-minutes and booked 960 stay constant; deficit falls from 120 to zero. This is a synthetic demonstration.

## Reproduce locally
Node 20+; no dependencies or AWS credentials needed.

```sh
npm test
npm run build
```

Open dist/index.html or serve dist with any static web server. Optional browser QA: Python Playwright with Chromium, set CHROMIUM to your installed browser path, then python qa.py.

## Release evidence
- Prior baseline: four cases, seven invalid inputs, 256 exhaustive coverage patterns. Candidate: six invalid targets, target mismatch, equal-hours 120→0 deficit, 2,048 seeded rosters × 480 minutes checked against an independent minute-by-minute oracle plus conservation and legacy parity.
- Prior production version: actual live Amplify preview and production tested: 120-minute gap, fully covered correction, keyboard and invalid-input recovery; zero project console errors.
- Prior production assets compared byte-for-byte to the original verified release. This candidate is not deployed: AWS Console HTTP 403 in Dot cloud, so no new live or official submission claim. Mobile layouts tested with identical release bytes at 360px.
- Built with AI assistance from ChatGPT, using the AWS Agent Toolkit Amplify skill v3 for architecture and packaging. Deployed the prebuilt static assets to AWS Amplify Gen 3 Basic (USD 0/month, overages disabled); no backend, external data, or paid plan.

Built for the AWS Amplify Your Ideas Competition.