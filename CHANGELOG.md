# Changelog

Newest first. Heading format is exactly `## r<N>: <title>`.

## r2: Time to land (in progress)

**What changed:** A Grown-up Area now exists, behind a small check the Pilot can't pass.

- Grown-up Gate and Area: a faint ⚙️ in the top-right corner of the start screen opens a check ("Tap the number seventeen" with four numerals). A wrong tap or ✕ just closes it, silently. The right one opens the Grown-up Area, with settings and a footer showing the release, channel, storage status, install status and Sticker / Skill Record counts. Nothing is spoken and the Pilot sees no change.
- Session Timer: the Grown-up Area now has a Session Timer (Off, 10, 15, 20, 30 minutes; saved). It counts only time the game is on screen, starts fresh at each Play, and a change applies from the next Session. Nothing happens yet when it runs out (landing comes next) and the Pilot sees no change.
- Landing: when the Session Timer runs out, the current Mission finishes and its Sticker is shown, then the Co-pilot says it's time to land and refuel, the jet lands, and the Sticker Book opens with this Session's Stickers highlighted. Play then stays locked (also after closing and reopening): ▶ shows the Sticker Book with a friendly line. Passing the Grown-up Gate unlocks it; the next Play starts a new Session.

**What to watch for:** Does he accept the landing happily? Does the locked game stay locked after closing and reopening the home-screen app? Can the Grown-up find the ⚙️ entry (top-right of the start screen)? Is the footer's release / storage / install info right on the iPad? Is the current timer choice obvious at a glance?

## r1: Stickers that are kept forever

**What changed:** Every push is now tested and deployed through a Preview (`/next/`) before it can reach the Live Game. The Pilot now has a Sticker Book (below).

- Saved data store: the game now loads a versioned save at start, keeps it safe if it is unreadable or from a newer version, backs it up before any upgrade or repair, and asks the browser to keep it. Nothing is visible yet; the Pilot sees no change.
- Sticker Book: Stickers are now saved and kept; about 30 to collect, new ones first; open the book from the start screen or the Mission Picker (📒 or B); from the picker it returns to the picker. The start screen now starts only from ▶, a tap on empty space, Enter or Space.
- Skill Records: every Bird Count Round and every Round Things catch is now quietly saved (Skill, day, first try / after a retry / with help) as a baseline for the progress table later. Nothing changes in play.
- Home screen and offline: the game can be added to the iPad home screen (opens full-screen with a navy-and-gold jet icon), and after one online load it plays fully offline, voice included. Updates are fetched in the background and only take over the next time the game starts, never during a flight.

**What to watch for:** Install to the home screen before playing: the home-screen app and a Safari tab keep separate saves, so Stickers earned in a Safari tab won't show in the home-screen app. After an update, close and reopen the app to get it: iOS keeps a home-screen app suspended in memory, and that only counts as "starting" once it is fully closed (swipe it away) or reloaded. The icon is placeholder art. Does he find and open the Sticker Book by himself? Does he still start Play easily now that random keys don't start it? Nothing visible for Skill Records: on the Preview, check in the browser's dev tools that `skills` in the save grows by 6 per Mission with today's date.
