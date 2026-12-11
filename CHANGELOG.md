# Changelog

Newest first. Heading format is exactly `## r<N>: <title>`.

## r1: Stickers that are kept forever (in progress)

**What changed:** Every push is now tested and deployed through a Preview (`/next/`) before it can reach the Live Game. The Pilot now has a Sticker Book (below).

- Saved data store: the game now loads a versioned save at start, keeps it safe if it is unreadable or from a newer version, backs it up before any upgrade or repair, and asks the browser to keep it. Nothing is visible yet; the Pilot sees no change.
- Sticker Book: Stickers are now saved and kept; about 30 to collect, new ones first; open the book from the start screen (📒 or B). The start screen now starts only from ▶, a tap on empty space, Enter or Space.
- Skill Records: every Bird Count Round and every Round Things catch is now quietly saved (Skill, day, first try / after a retry / with help) as a baseline for the progress table later. Nothing changes in play.

**What to watch for:** Does he find and open the Sticker Book by himself? Does he still start Play easily now that random keys don't start it? Nothing visible for Skill Records: on the Preview, check in the browser's dev tools that `skills` in the save grows by 6 per Mission with today's date.

Nothing else yet. This entry grows as the r1 stories land.
