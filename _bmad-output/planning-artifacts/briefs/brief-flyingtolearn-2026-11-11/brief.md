---
title: "Product Brief: Flying to Learn"
status: final
created: 2026-11-11
updated: 2026-11-11
---

# Product Brief: Flying to Learn

## Executive Summary

Flying to Learn is a browser game made for one five-year-old. He flies a navy-and-gold jet through a bright cartoon sky with a baby eagle co-pilot, and the learning happens inside the flying. He steers through the cloud with three birds, catches only the round things, and swoops to the letter that makes the *mmm* sound. It's a toy first and a lesson second. The plane can't crash, nothing buzzes "wrong!", and every instruction is spoken, so a child who can't read yet can play alone.

The prototype shipped on 2026-11-11 and passed every check set for it. He plays it without help, asks to play again unprompted, and especially loves the co-pilot's voice and the stickers. The core loop works. The MVP keeps that loop and turns it into a small, complete game with saved progress: more missions, letter sounds that match the reading book he's working through at home, and an original eagle co-pilot he names himself. The target is **2026-11-30**.

## Why This Exists

The learning apps available to a five-year-old tend to fail in one of two ways. Either they're quizzes dressed up as games, or they're designed for engagement, with streaks, ads, purchases and "come back or lose your stuff" pressure. This child also has specific needs. He can't read yet. He struggles with games that demand precision, like Mario, and he loves games with lots of feedback, like Candy Crush. No off-the-shelf app is built around his interests (planes, eagles, dinosaurs, space, natural disasters) or matched to the reading program he is actually using.

## Who It's For

- **The player:** a five-year-old who counts to 10 and recognizes letters. He is on Lesson 6 of *Teach Your Child to Read in 100 Easy Lessons*. He plays in 5–15 minute sessions on the family iPad (a few years old), with the sound on in a shared room. He needs forgiving controls, constant encouragement and no failure screens.
- **The parent (builder and admin):** Matt, a technical parent who builds and runs the game. He chooses the content, reviews every AI-generated line, sound and image, and needs to see whether the game is actually teaching.

The game is for this one child for now. Sharing with family and friends later is possible, so nothing in the design should rule out more player profiles.

## The Experience

- **Flight is the toy.** It's a 2D side-scroller: the jet flies right on its own and he steers up and down with arrow keys or by pointing or dragging. It levels itself, bounces softly at the edges and has no game over.
- **Learning is something you fly through.** Missions last 1–3 minutes, with a learning moment every 20–40 seconds of flight. No quiz screen ever stops the game.
- **Mistakes are gentle.** After the first miss, the co-pilot encourages him and asks again. After the second miss, they count (or sound it out) together, the co-pilot guides him through the right answer, and he still earns a star.
- **The co-pilot carries the game.** A baby eagle in original art, with a name he chooses, speaks every instruction in the warm voice he picked himself (OpenAI `shimmer`).
- **Rewards he cares about.** Stars, a sticker reveal with confetti, and a sticker book that keeps his collection between sessions.

## What Makes This Different

This isn't trying to compete in a market, so the advantage is fit rather than a moat:
- It's built around one child's interests, abilities and reading book, and it can change the same week he changes.
- Every AI-generated asset (voice, art, written content) is created at authoring time and reviewed by a parent. No AI talks to the child live.
- It has no ads, purchases, external links, streaks or dark patterns, and never will.

## MVP Scope (target 2026-11-30)

The scope is the original vision MVP, adjusted by decisions D1–D15 in the decision log. Capacity is 20+ hours a week, against an estimated 40–60 hours of work.

**In:**
- **Eagle Peaks**, a single region. The other regions appear on the map as "coming soon".
- **Three learning tracks:**
  - **Counting:** groups up to 10, numerals 1–10, adding within 5.
  - **Sorting:** by shape, color and category, plus odd one out.
  - **Letter sounds:** only sounds already taught in *100 Easy Lessons*, said the way the book says them. Through Lesson 6 that's **m, s, a, e**.
- **6 missions:** Bird Count, Round Things, Color Catch, Odd One Out, Adding Clouds and Sound Clouds.
- **The original eagle co-pilot**, generated with OpenAI images and approved by the parent, with a name he chooses and voice lines that use that name.
- **Stars and a saved sticker book.** Progress is stored on the device for one player profile.
- **Right and wrong answers recorded per skill**, so progress can be measured. Nothing adapts yet.
- **A simple grown-up gate and a gentle "land and refuel" session timer.**

**Out (Phase 2 and later):**
- The hangar and plane customization
- A parent dashboard
- Adaptive difficulty and spaced repetition
- A backend and multiple profiles
- More regions
- A content-authoring tool
- Speech input
- Free 3D flight

## How We Ship

The prototype becomes the MVP: we keep extending it rather than rebuilding (D14). He plays the live game every day, so the rule is that **nothing ships that breaks what he's playing**. Each feature is released on its own once it's built. Matt checks it first, then it goes to the live site for his next play session. Once saved progress ships, it must survive every later update, so his stickers are never wiped.

## Success Criteria

- **Joy:** he keeps asking to play (already true, so protect it), and sessions end happily.
- **Independence:** he starts and finishes every new mission without help.
- **Learning:** the per-skill answer records show progress over roughly three weeks after launch. The baseline comes from his first MVP sessions. The targets are about 80% right on the first try for (a) counting groups up to 10, (b) sorting by shape, color and category, and (c) recognizing every sound taught so far in the book.
- **Performance:** it runs smoothly on the family iPad, including audio after the device has been asleep.

## Non-Negotiables

- The game is fully playable without reading.
- No ads, purchases, external links or dark patterns.
- No live AI interacting with the child.
- Minimal data: a nickname and progress only. Treat it as if COPPA applies.
- No information that identifies the child goes in the public repo.
- All art and characters are original. Nothing is scary, including natural disasters, which stay silly.

## Risks & Open Questions

- **TTS letter sounds:** OpenAI TTS is the plan for all four sounds (D15). Text-to-speech often adds "uh" to sounds or says the letter's name instead of its sound, and short **a** is the most likely to come out as "ay". We generate several takes per sound, and Matt approves each one by ear before release. His own recording is only an emergency fallback.
- **Book alignment:** the game's letters need to look the way the book prints them, and the sound list has to keep up as he moves through the lessons. We still need to confirm which **e** the book teaches (see the addendum).
- **Eagle consistency:** a generated character has to look like the same eagle in every pose, so we need one approved reference image first.
- **iPad realities:** audio after sleep hasn't been tested on the real device. Safari may clear saved progress unless the game is added to the home screen.
- **Further feature ideas:** Matt is holding these until the MVP is underway. Some may already be covered here, and the rest go into Phase 2 planning.

## Vision

If the MVP works, Flying to Learn grows into a small world shaped by what he loves: Dino Valley, Volcano Island, Whirlwind Plains and Space Lagoon, each with new skills. A hangar would turn effort into plane colors and hats for the eagle. Adaptive practice would quietly keep him succeeding about 80% of the time. Letter sounds would advance with the book, lesson by lesson. Later it could take on a sibling or a cousin as a second pilot. It should always remain a toy he loves that happens to teach.
