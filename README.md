# Shift Gap | Coverage Audit

**[Live production app](https://shift-gap.amplify.app)**

A static, evidence-first workplace-efficiency tool for one-person staffing coverage from 09:00 to 17:00 in a single local time zone. Paste anonymous start,end pairs (one per line). The app identifies uncovered intervals and overlapping booked time and suggests where coverage is missing. It sends no roster data anywhere and uses no external libraries.

## Try the realistic synthetic case
1. Click Example: 09:00–14:00 and 12:00–15:00. Eight hours booked, six hours covered, two hours uncovered (15:00–17:00).
2. Change the second shift to 14:00–17:00 and select Audit shifts. Eight hours covered, zero uncovered.
3. Enter an invalid overnight row. The input is rejected and stale results are cleared. Reset with Example.

This illustrates a coverage calculation, not a staffing recommendation. Split breaks manually. It excludes overnight shifts, multiple-person requirements, employee identities, and actual attendance verification.

## Reproduce locally
Node 20+; no dependencies or AWS credentials needed.

```sh
npm test
npm run build
```

Open dist/index.html or serve dist with any static web server. Optional browser QA: Python Playwright with Chromium, set CHROMIUM to your installed browser path, then python qa.py.

## Release evidence
- Four baseline, seven invalid-input and 256 exhaustive coverage patterns passed.
- Actual live Amplify preview and production tested: 120-minute gap, fully covered correction, keyboard and invalid-input recovery; zero project console errors.
- All three production assets compared byte-for-byte to this release. Mobile layouts tested with identical release bytes at 360px.
- Built with AI assistance from ChatGPT, using the AWS Agent Toolkit Amplify skill v3 for architecture and packaging. Deployed the prebuilt static assets to AWS Amplify Gen 3 Basic (USD 0/month, overages disabled); no backend, external data, or paid plan.

Built for the AWS Amplify Your Ideas Competition.