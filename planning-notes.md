# Flying to Learn: Planning Notes & Decisions Log

**Purpose:** a handoff for the product brief (CB). It records decisions and context from the analysis session on 2026-11-11 that aren't in `flyingtolearn.md` or `prototype-brief.md`.
**Read with:** `flyingtolearn.md` (original vision), `prototype-brief.md` (prototype scope and co-pilot script), `README.md` (what's built).

---

## 1. Player profile (answers to vision doc §10)

| Question | Answer |
|---|---|
| Device | Parent's iPad (a few years old) is the main target. A laptop with keyboard is fine too. |
| Current skills | **Counts to 10. Recognizes letters.** |
| Loves | **Planes, animals, space, dinosaurs, natural disasters, eagles/birds** |
| Game experience | Limited. Likes **Candy Crush** (juicy, low-skill, high-feedback). Loves **Mario** on Switch but struggles with the precision. |
| Language | English only |
| Audio setting | **Sound on, in a shared room** |
| Reading program | Family just started *Teach Your Child to Read in 100 Easy Lessons*. The school has no program. |
| Audience | **Only for my son for now.** Might extend to family and friends later. |

**Implications:**
- Counting 1–10 alone is too easy. Go further: counting groups of objects up to 10, recognizing numerals, adding within 5, and sorting/classifying.
- He needs forgiving controls (Mario struggle) and rewarding feedback (Candy Crush).
- The sound must stay pleasant for everyone in the room: quiet music, no grating loops, and a volume control later.
- Design for one player profile now, but don't rule out multiple profiles later (Phase 2+).

## 2. Decisions made

| # | Decision | Rationale |
|---|---|---|
| D1 | **2D side-scroller, not free 3D flight.** The plane flies right on its own; he steers **up/down only**. | Matches the Mario he already knows, needs one direction of control, and is the fastest way to MVP. Low-poly 3D "free fly" is a possible Phase 3 extra. |
| D2 | **Keyboard first, plus pointer-follow** (mouse or finger height). Tilt controls later. | The parent asked for keyboard first. Pointer-follow costs almost nothing and keeps the iPad working. |
| D3 | **Phonics removed for now.** Focus on visual learning: **counting** and **sorting/grouping** (shape, color, category such as "things on a farm", odd one out). | Parent's choice. Revisit later and align with *100 Easy Lessons*. If phonics returns: the game should only use sounds he has already learned in the book, say them the way the book does ("mmm", not "muh"), and ideally use the parent's own recordings. |
| D4 | **Co-pilot voice: OpenAI TTS, voice `shimmer`** (`gpt-4o-mini-tts`), generated ahead of time into `audio/`. Browser speech is the fallback. | He picked shimmer himself. The full set of 55 lines cost about $0.10. There are no API calls during play, and the key stays only on the parent's machine (`.env.local`, git-ignored). |
| D5 | **Plane looks like a Blue Angels–style fighter jet** in navy and gold, without real insignia or lettering. The **eagle co-pilot was removed** from the cockpit, and the speech bubble now shows a 🧑‍✈️ pilot. | Parent's request, since he loves planes. Keeps to the "original art only" rule. |
| D6 | **The co-pilot gets a name chosen by him.** Not chosen yet. | Gives him ownership. Regenerating the named voice lines takes about a minute. |
| D7 | **Hosting: GitHub Pages** (static PWA) for the prototype and MVP. A small VPS ($5–6/mo, e.g. Hetzner or DigitalOcean) only when Phase 2 needs a backend. | The MVP saves progress on the device, so no server is needed. Live at https://matcrostrat.github.io/flyingtolearn/ |
| D8 | **World themes** from his interests: 🦅 Eagle Peaks (home region), 🦖 Dino Valley, 🌋 Volcano Island, 🌪️ Whirlwind Plains, 🚀 Space Lagoon. Natural disasters stay **friendly and silly, never scary**. | The MVP builds Eagle Peaks only. The others appear as "coming soon" on the map. |
| D9 | **Use Claude/Anthropic credit to help write content** (question variations, encouragement lines), reviewed by the parent before use. | Anthropic's API has no TTS; OpenAI covers voice. |

## 3. Timeline & scope

- **Prototype:** ✅ shipped 2026-11-11 (same day). He is playtesting it now.
- **MVP target: end of November 2026** (about 19 days from kickoff).
- **Parent's weekly time: not yet stated.** The estimate is 40–60 hours for the full original MVP. At 6–8 hours a week that doesn't fit by Nov 30, hence the trimmed scope below. **Ask for this number in the brief.**

**Trimmed MVP (proposed, to confirm in the brief):**
- **Keep:**
  - Eagle Peaks region
  - Counting and sorting tracks
  - 5 missions
  - Stars and a sticker book
  - Progress saved on the device
  - A simple grown-up gate
  - A gentle session timer ("land and refuel")
  - The OpenAI voice, with the co-pilot's name
- **Phase 2:**
  - Hangar and plane customization
  - Parent dashboard
  - Adaptive difficulty and spaced repetition (the MVP only records right and wrong answers per skill, so progress can be measured)
  - A backend and profiles

**Proposed weekly plan:** week of Nov 16: fix what confused him in playtesting, add the co-pilot name, add 2 more missions. Week of Nov 23: saved progress, sticker book, grown-up gate, timer, 5th mission. **Nov 30:** MVP.

## 4. Built so far (prototype)

- Side-scrolling flight that can't crash, levels itself, and bounces softly off the edges
- **Bird Count:** fly through the cloud with N birds, arranged in rows of up to 5 so they're easy to count. All birds in a column are the same size so size never gives the answer away. A miss gets a gentle retry. On a second miss the co-pilot counts along, then flies him through the right cloud.
- **Round Things:** catch only the round things. Anything else tumbles away with no penalty.
- Stars, a sticker reveal with confetti, and a sticker shelf for the current session (not saved yet)
- Plain HTML/JS, with no build step and no dependencies. 12 unit tests. Reviewed by three independent reviewers and the fixes applied.

## 5. Risks & notes carried forward

- **iPad audio:** sound must start from a tap. Unlocking and resuming after sleep is handled, but **not yet tested on the real iPad**.
- **Offline/PWA:** Safari may delete stored data if the game isn't installed to the home screen. When progress saving arrives, recommend adding it to the home screen.
- **AI-generated voice:** disclosed in the README per OpenAI's terms.
- **Public repo:** planning docs are public. Keep child-identifying details (name, school, photos) out of the repo.

## 6. Open questions for the brief

1. Parent's weekly hours between now and Nov 30?
2. Playtest results: did he understand the voice alone, could he steer to his target, what made him laugh, where did he get stuck or bored, did he ask to play again?
3. The co-pilot's name?
4. Does the trimmed MVP scope above look right?
5. The success measure for "measurable progress": what baseline do we record (e.g., counting groups up to 10, sorting by 3 attributes)?
