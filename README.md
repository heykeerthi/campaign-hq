# Campaign HQ

Every campaign's health, timeline, and metrics on one screen — and it tells
you the next move, not just the percentage.

Type in a campaign with one number it has to move. Campaign HQ tracks it
against plan, writes you a Monday brief across the whole portfolio, and
turns every KPI gap into a decision: *find 2.7× your current pace, or reset
the target* · *fix the conversion leak before buying more traffic* · *decide
by Jul 28 — after that the target's gone*.

No campaign enters without a real target. No campaign closes without a grade
and one lesson: keep, or kill.

**Why:** most campaign trackers have a data problem solved and a strategy
problem ignored. Every dashboard shows status. This one shows what to do
about it.

## What it does

- **Portfolio view** — every active campaign, health flag, and a weekly
  brief written from the numbers each Monday
- **Next moves** — a plain-English prescription per campaign, computed from
  pace, spend, and the weakest driver — not a generic tip
- **Past campaigns** — every wrapped campaign graded A–F with one lesson,
  exportable to CSV
- **By product** — the same campaigns viewed by product, with a GPA

Built with a strategist's discipline baked into the rules, not left to
memory: a campaign without a target is refused; a wrap without a lesson
won't close.

## Run it

```bash
npm install
npm start          # http://localhost:3000
```

Optional: set `ANTHROPIC_API_KEY` and the weekly brief is rewritten by
Claude into a sharper note. Works fully offline without it.

Built in a weekend with Claude Code.
