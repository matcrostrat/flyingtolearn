# Changelog

Newest first. Heading format is exactly `## r<N>: <title>`.

## r1: Stickers that are kept forever

**What changed:** Every push is now tested and deployed through a Preview (`/next/`) before it can reach the Live Game. The Pilot now has a Sticker Book (below).

- Saved data store: the game now loads a versioned save at start, keeps it safe if it is unreadable or from a newer version, backs it up before any upgrade or repair, and asks the browser to keep it. Nothing is visible yet; the Pilot sees no change.
- Sticker Book: Stickers are now saved and kept; about 30 to collect, new ones first; open the book from the start screen or the Mission Picker (📒 or B); from the picker it returns to the picker. The start screen now starts only from ▶, a tap on empty space, Enter or Space.
- Skill Records: every Bird Count Round and every Round Things catch is now quietly saved (Skill, day, first try / after a retry / with help) as a baseline for the progress table later. Nothing changes in play.
- Home screen and offline: the game can be added to the iPad home screen (opens full-screen with a navy-and-gold jet icon), and after one online load it plays fully offline, voice included. Updates are fetched in the background and only take over the next time the game starts, never during a flight.

**What to watch for:** Install to the home screen before playing: the home-screen app and a Safari tab keep separate saves, so Stickers earned in a Safari tab won't show in the home-screen app. After an update, close and reopen the app to get it: iOS keeps a home-screen app suspended in memory, and that only counts as "starting" once it is fully closed (swipe it away) or reloaded. The icon is placeholder art. Does he find and open the Sticker Book by himself? Does he still start Play easily now that random keys don't start it? Nothing visible for Skill Records: on the Preview, check in the browser's dev tools that `skills` in the save grows by 6 per Mission with today's date.
