# Shift Gap

**[Open the app](https://shift-gap.amplify.app)**

A small team's rota has holes nobody sees until the day. Shift Gap shows the hours you're short of people, then tells you who to ask, one person at a time, without adding paid hours.

## What it does
1. **Finds the holes.** Paste the week from a spreadsheet and say how many people you need, by day and time. Shifts past midnight work.
2. **Picks one person to ask.** It tries every shift at every 15-minute start within your limit and picks the single move that closes the most missing time. The shift keeps its length, so paid hours don't change.
3. **Takes no for an answer.** If they can't, press **Said no**. It leaves that shift alone and finds the next best person.
4. **Says when moving isn't enough.** What's left is listed as extra cover you need.
5. **Hands back the rota** as a CSV.

Nobody gets double booked, and a move never leaves less than 11 hours off between working days. You can change both limits.

## The example
Seven people cover a front desk that opens 08:00 to 20:00 on weekdays and 09:00 to 17:00 on Saturday. The week is 14 hours short. Four yeses bring it down to 3, with the same 167 paid hours. The last 3 hours, Saturday 14:00 to 17:00, need extra cover.

## Privacy
Everything runs in the tab. The page's security policy blocks every outside connection, there's no storage, and closing the tab clears the rota.

## Run it
```sh
npm test                      # Node 20 or newer, nothing to install
python3 -m http.server 8080   # then open http://localhost:8080
```

## How it's checked
- Coverage matches a second, separate minute-by-minute count on 300 random weeks.
- On 150 random weeks, each suggested move closes exactly what it says, and no allowed 15-minute move does better.
- Across whole plans, paid hours never change and nobody is double booked.

After the first move, the app keeps picking the best next one. That's easy to follow, but a different set of moves could sometimes close more.

## What it doesn't know
Contracts, skills, holidays and local working-time law. The person making the rota decides, and so does the person being asked. The names in the example are made up.

## Built with
Plain JavaScript on AWS Amplify's free Basic plan. The first release was designed, packaged and deployed with the Amplify skill from the AWS Agent Toolkit. The record kept with that release is in [docs/skill-proof.txt](docs/skill-proof.txt). AI tools (ChatGPT and Claude) helped with design, code and testing. Typeface: Bricolage Grotesque, SIL Open Font License, in `fonts/`. Code: MIT.
