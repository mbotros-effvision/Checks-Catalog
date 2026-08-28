---
description: Summarize git commits between two dates, one sentence per day
argument-hint: <start-date> <end-date>
allowed-tools: Bash(git log:*)
---

Summarize commits between **$1** and **$2** (inclusive), grouped by day.

1. Run `git log --since="$1" --until="$2 23:59:59" --pretty=format:"%h %ad %s" --date=short` to fetch commits.
2. Group commits by date.
3. For each day with commits, output one concise sentence summarizing what was implemented that day.

Format:
```
**<Month> <Day>** — <one-sentence summary>
```

Skip days with no commits. Be concise — combine related changes, drop trivial noise, focus on the substance of what shipped.
