---
title: "PRD: Flying to Learn"
status: final
created: 2026-11-11
updated: 2026-11-12
inputs:
  - _bmad-output/planning-artifacts/briefs/brief-flyingtolearn-2026-11-11/brief.md
  - _bmad-output/planning-artifacts/briefs/brief-flyingtolearn-2026-11-11/addendum.md
  - _bmad-output/planning-artifacts/briefs/brief-flyingtolearn-2026-11-11/.decision-log.md
  - existing prototype (js/, test/)
---

# PRD: Flying to Learn

## 0. Document Purpose

This PRD defines the **MVP of Flying to Learn**, due **2026-11-30**, for one builder (Matt) and the BMad agents who will turn it into epics and stories. It builds on the finalized product brief and on decisions D1–D15 in the brief's decision log, and it doesn't repeat them. The product already exists as a working prototype that the Pilot plays every day. Every requirement here therefore **extends** that prototype, and §4.7 (Safe Releases) applies to all the others. Terms are defined in §3 and used exactly as defined. Inferred items are tagged and indexed in §10. Technical approaches go in `addendum.md`.

## 1. Vision

Flying to Learn is the Pilot's "angel jet game": a gentle side-scrolling flight game where counting, sorting and letter sounds are things you fly through. The jet can't crash, nothing says "wrong", and an eagle Co-pilot speaks every instruction, so a five-year-old who can't read plays it alone.

The prototype proved the core loop. He plays without help, asks to play until a Grown-up stops him, and gets most excited about the Stickers. The MVP makes it a complete small game in four ways:
- **Six Missions** across three Tracks
- **A saved Sticker Book**
- **An original eagle Co-pilot** that he names
- **A Session Timer**, so stopping is the game's job and not a parent's fight

All of this ships one piece at a time, without breaking the game he's playing.

## 2. Target User

### 2.1 Jobs To Be Done
- **Pilot:** "Let me fly my angel jet, find the right answers, and get stickers." He wants to feel clever and in control, and he never wants to feel he failed.
- **Grown-up:** "Let him play something good for him, and have it end without a fight." Also: "Show me it's actually teaching him."
- **Builder (Matt):** "Let me add features each week without ever breaking the game he loves."

### 2.2 Key User Journeys

- **UJ-1. A normal play session.** A Grown-up opens the game on the iPad from the home-screen icon. If they want, they open the Grown-up Area through the Grown-up Gate and set the Session Timer, then hand him the iPad. He says "I want to play the angel jet game" and taps the giant Play button himself. He picks a Mission from big picture cards and flies its Rounds. At the end of the Mission he gets a Sticker reveal, and the Sticker goes into his Sticker Book. He picks another Mission and keeps going.

- **UJ-2. Time to land.** Partway through his third Mission, the Session Timer runs out. The game doesn't cut him off. He finishes the current Mission and gets his Sticker. Then the Co-pilot says, "Our plane needs to land and refuel. Great flying today, pilot!" The jet lands, and the game shows his Sticker Book with today's new Stickers. Play stays locked until a Grown-up passes the Grown-up Gate. **Edge case:** if he closes and reopens the game, it is still locked.

- **UJ-3. A new feature arrives.** Matt finishes a feature and opens the Preview on his own device. He plays it through, then promotes it to the Live Game. The next time the Pilot opens the game, the new feature is there, and all his Stickers are still in the Sticker Book. **Edge case:** if a Release is published while he's mid-flight, his current Session carries on unchanged, and the update applies the next time the game starts.

## 3. Glossary

- **Pilot:** the child player. There is one Pilot profile in the MVP.
- **Grown-up:** a parent using the Grown-up Area.
- **Co-pilot:** the original cartoon bald-eagle character who speaks all instructions. The Pilot gives it its name (see Co-pilot Name).
- **Co-pilot Name:** the name the Pilot gives the Co-pilot. It is spoken in the Co-pilot's voice lines.
- **Region:** a themed area of the world. The MVP has one playable Region (**Eagle Peaks**). The others are shown as "coming soon".
- **Mission Picker:** the screen where the Pilot chooses a Mission.
- **Mission:** a 1–3 minute activity made of Rounds, ending in a Sticker. Each Mission belongs to one Track.
- **Track:** a learning area. There are three: **Counting**, **Sorting** and **Letter Sounds**.
- **Skill:** a specific thing a Track teaches, for example "count groups up to 10" or "the *m* sound". It's the unit Skill Records are kept for.
- **Round:** one learning moment inside a Mission: a prompt, a choice, then a resolution. There are 6 Rounds per Mission.
- **Miss:** choosing a wrong answer in a Round.
- **Guided Answer:** what happens after a second Miss. The Co-pilot works through the answer with the Pilot (counting or sounding it out) and flies him through the correct choice.
- **Star:** awarded for each completed Round, including Rounds that end in a Guided Answer.
- **Sticker:** awarded for each completed Mission.
- **Sticker Book:** the Pilot's saved collection of Stickers.
- **Session:** the time from pressing Play to landing or closing the game.
- **Session Timer:** a Session length set by a Grown-up. When it runs out, the game lands.
- **Grown-up Gate:** a check that the Pilot can't pass, protecting the Grown-up Area and the unlock after landing.
- **Grown-up Area:** settings and progress information for the Grown-up.
- **Skill Record:** a saved record of each Round's result for a Skill: first-try correct, needed a retry, or needed a Guided Answer.
- **Release:** a published change to the game.
- **Preview:** a copy of the next Release that Matt can play without affecting the Live Game.
- **Live Game:** the version at the public URL that the Pilot plays.

## 4. Features

### 4.1 Flight & Core Loop *(exists; protect it)*
**Description:** The prototype's flight already works: the jet flies right on its own, he steers up and down with the keyboard or by pointing, it levels itself and bounces softly at the edges, and there's no failure state. So does the Round flow: first Miss → retry, second Miss → Guided Answer. The MVP keeps these exactly as they are and reuses them for every new Mission. Realizes UJ-1.

#### FR-1: Shared Round flow
Every Mission uses the same Round flow: prompt, choice, resolution. That includes the first-Miss retry, the second-Miss Guided Answer, the Star for every completed Round, and no penalty or negative sound.
- Each new Mission is covered by the same kind of logic tests as Bird Count and Round Things.
- No Mission has a failure state, timer pressure, or "wrong" sound.

### 4.2 Missions & Tracks
**Description:** Eagle Peaks offers six Missions. All six are available from the start, with no unlocking. The Mission Picker shows big picture cards and works by tap, by arrow keys with Enter, or by pressing 1–6. Realizes UJ-1.

#### FR-2: Mission Picker for six Missions
The Pilot can choose any of the six Missions without reading. Each card has a picture and the Co-pilot says its name when the card is focused or tapped.
- All six cards are reachable by touch and by keyboard.
- The other Regions appear as "coming soon" and can't be selected. Tapping one plays a friendly line.

#### FR-3: Counting Missions
- **Bird Count** *(exists)*: fly through the cloud with N birds, where N is 1–10.
- **Adding Clouds** *(new)*: "Two birds… plus one more! How many?" The addition is shown with visible birds, adding within 5. The answer clouds show **numerals** 1–10, so this Mission also covers numeral recognition.
- Neither Mission ever gives the answer away through size or position. The existing column-size rule applies.

#### FR-4: Sorting Missions
- **Round Things** *(exists)*: catch only the round things.
- **Color Catch** *(new)*: catch only things of the named color, one target color per Mission.
- **Odd One Out** *(new)*: three or four things fly by in a group, and he flies through the one that doesn't belong. Groups cover shape, color and category (farm, ocean, sky, animals that fly).
- Things that don't match always drift away with no penalty.

#### FR-5: Sound Clouds (Letter Sounds)
"Which letter makes the *mmm* sound? Fly to it!" The clouds carry letters. The MVP uses only **m, s, a and ē**: the sounds taught through Lesson 6 of *100 Easy Lessons*.
- Each sound is said the way the book says it: held, with no added "uh" ("mmmm", "ssss", "aaa" as in *and*, and **ē** "eeee" as in *eat*). Every sound clip is approved by Matt before release.
- Letters look the way the book prints them. The **e** shows a macron (**ē**).
- The list of sounds in use is a single editable list, so adding a sound later doesn't require code changes.
- On a second Miss, the Guided Answer says the sound again slowly and flies him to the correct letter.

### 4.3 Co-pilot
**Description:** The emoji Co-pilot becomes an original cartoon **bald eagle** that the Pilot chooses from 3 or 4 generated candidates and then names. It must look at home in the game, matching the bright, simple, emoji-like art, and it must clearly be a bald eagle: white head, brown body, yellow beak. It's drawn young and cute but with the adult white head, because real juvenile bald eagles are all brown and wouldn't read as bald eagles. Realizes UJ-1.

#### FR-6: Eagle Co-pilot art
The Co-pilot appears in original, Grown-up-approved art in at least three poses: talking, cheering, and thinking/counting. It shows during prompts and reactions.
- No emoji eagle remains in the game.
- Every pose is clearly the same character, drawn from one approved reference image.
- Placed next to the jet, clouds and emoji objects, the eagle looks like it belongs in the same game.

#### FR-7: Co-pilot Name
The Co-pilot Name is spoken in the greeting and in the landing line.
- The voice lines that use the name are generated ahead of time. Changing the name only requires regenerating those lines, not changing code.

### 4.4 Rewards & Sticker Book
**Description:** Stickers are what he cares about most, so they must persist and feel special. Realizes UJ-1 and UJ-2.

#### FR-8: Saved Sticker Book
Every Sticker he earns is kept in the Sticker Book between Sessions and across Releases.
- Closing the game, restarting the iPad, or a new Release never removes Stickers.
- He can open the Sticker Book from the start screen without reading.

#### FR-9: Sticker variety
Each Mission completion awards a Sticker he doesn't have yet, until he has them all. After that, duplicates show as a count (×2).
- The Sticker set is large enough for about three weeks of play without running out. (about 30 Stickers)

### 4.5 Grown-up Area
**Description:** A small, gated area for the Grown-up. Realizes UJ-1 and UJ-2.

#### FR-10: Grown-up Gate
Opening the Grown-up Area, or unlocking after landing, requires passing the Grown-up Gate. A five-year-old who can't read can't pass it. (a written instruction such as "Tap the number seventeen" with a choice of numerals. It uses exactly the reading skill he doesn't have yet. Revisit as he learns to read.)
- The entry point is small and out of the way, but a Grown-up can find it.
- Failing the Gate causes no lockout and plays no sound. It simply closes.

#### FR-11: Session Timer
A Grown-up can set the Session Timer to Off, 10, 15, 20 or 30 minutes. (choices) The setting stays saved.
- When the time runs out, the current Mission finishes and its Sticker is awarded. Then the landing line plays, the jet lands, and the Sticker Book shows the Stickers earned this Session.
- After landing, Play stays locked, even if the game is reopened, until a Grown-up passes the Grown-up Gate.
- No countdown or warning is shown to the Pilot. (avoids clock-watching and anxiety)

#### FR-12: Progress summary
In the Grown-up Area, a Grown-up can see first-try accuracy for each Skill over the last 7 days and since starting, along with the number of Rounds played. (this simple table is in the MVP so SM-3 can be measured. The full dashboard is Phase 2.)

### 4.6 Skill Records
#### FR-13: Record every Round
Every Round saves a Skill Record: the Skill, the date, and whether the answer was first-try correct, needed a retry, or needed a Guided Answer.
- Records persist like the Sticker Book (FR-8).
- Records never change gameplay in the MVP. Nothing adapts yet.

### 4.7 Safe Releases *(applies to every other feature)*
**Description:** The Pilot plays every day, and the Grown-up's top requirement is that new features never break the game. Realizes UJ-3.

#### FR-14: Preview before live
Matt can play each Release in a Preview that doesn't affect the Live Game. A Release reaches the Live Game only after Matt has checked it.

#### FR-15: One feature per Release
Features ship one at a time. Each Release comes with a short note on what changed, so the next playtest knows what to watch for.

#### FR-16: Saved data survives upgrades
Saved data (the Sticker Book, Skill Records, settings and the Co-pilot Name) carries over to every future Release. If a Release can't read the saved data, it keeps the data untouched rather than resetting it.

#### FR-17: No mid-Session updates
A Release never interrupts a Session in progress. It applies the next time the game starts.

#### FR-18: Regression gate
A Release can't be published unless all automated tests pass. That includes the existing prototype tests, which keep passing unchanged.

## 5. Cross-Cutting Requirements & Guardrails

- **No reading required:** every instruction, card and reward is spoken and shown as a picture. The only exception is the Grown-up Gate.
- **Device:** it runs smoothly on the family iPad (a few years old) in Safari and on a laptop. It's installable to the home screen and playable offline after the first load. Installing to the home screen is the recommended setup, to protect saved data.
- **Audio:** sound starts from the first tap, recovers after the iPad sleeps, and stays pleasant in a shared room: quiet music and no grating loops.
- **Privacy:** the only data kept is the Co-pilot Name, progress and settings, all on the device. There are no accounts and no data leaves the device. Nothing that identifies the child goes in the public repo.
- **Safety:** no ads, purchases, external links, streaks or dark patterns. No live AI interaction with the Pilot. All voice, art and text are generated at authoring time and approved by a Grown-up.
- **Feel:** forgiving and juicy. Hit zones are generous with a gentle pull toward choices, and every success gets a sparkle, a sound and praise (the Candy Crush feedback he loves, without the Mario precision he struggles with).
- **Voice:** every line uses the OpenAI `shimmer` voice he chose, generated ahead of time. There are no API calls during play.
- **Tone and art:** calm, kind and silly. Nothing scary. The jet stays navy and gold with no real insignia or lettering. All art and characters are original.

## 6. Non-Goals

- Not a general-audience or commercial app: no store listing, accounts or sharing in the MVP.
- No hangar or customization, parent dashboard, adaptive difficulty, spaced repetition, backend, multiple profiles, extra Regions, content-authoring tool, speech input, or 3D flight (all Phase 2 or later).
- No letter sounds beyond those he has learned in the book.
- No new features beyond this list until Matt has watched him play more. Those ideas are deliberately on hold.

## 7. MVP Scope

**In:** FR-1 to FR-18 (Eagle Peaks; 6 Missions across Counting, Sorting and Letter Sounds; eagle Co-pilot with name; saved Sticker Book; Grown-up Gate; Session Timer; progress summary; Skill Records; Safe Releases).
**Out:** everything in §6.

**Suggested release order** (each item is a separate Release under FR-15):
1. Saved Sticker Book and safe-release basics (FR-8, FR-14, FR-16 to FR-18)
2. Grown-up Gate and Session Timer (FR-10, FR-11)
3. Eagle Co-pilot and its name (FR-6, FR-7)
4. Color Catch
5. Adding Clouds
6. Odd One Out
7. Sound Clouds
8. Skill Records and progress summary (FR-12, FR-13)

Item 1 comes first because nothing should start accumulating Stickers until saving is safe. Item 2 comes second because it's the Grown-up's stated need.

## 8. Success Metrics

**Primary**
- **SM-1 Joy:** he keeps asking to play, and Sessions end without tears, judged by the Grown-up across a week of play. Validates FR-1 to FR-11.
- **SM-2 Independence:** he starts and finishes each new Mission without help the first time he plays it. Validates FR-2 to FR-5.
- **SM-3 Learning:** about 80% first-try accuracy in each Skill within about three weeks of its Mission shipping, using the first Sessions as the baseline. Validates FR-3 to FR-5, FR-12 and FR-13.

**Secondary**
- **SM-4 Safe releases:** zero Releases that break the Live Game or lose saved data. Validates FR-14 to FR-18.
- **SM-5 Gentle stopping:** when the Session Timer is on, the Grown-up doesn't have to step in to end the Session. Validates FR-11.

**Counter-metrics (do not optimize)**
- **SM-C1 Play time:** more minutes is not the goal. The Session Timer exists to cap it. Counterbalances SM-1.
- **SM-C2 Accuracy by easiness:** don't reach 80% by making content trivial. Counting still goes up to 10, and adding still goes up to 5. Counterbalances SM-3.
- **SM-C3 Sticker count:** Stickers reward effort. Don't add more Sticker triggers to drive engagement. Counterbalances SM-1.

## 9. Open Questions

1. The Co-pilot Name, and which eagle candidate he chooses. (Pilot; needed before FR-6 and FR-7 ship. It doesn't block earlier Releases.)
2. Matt's held-back feature ideas, to revisit after more playtesting. They feed Phase 2 planning, not the MVP.

## 10. Assumptions Index

Matt confirmed all draft assumptions on 2026-11-12 (P1–P6, plus FR-9's Sticker approach and FR-11's timer choices). None remain open.
