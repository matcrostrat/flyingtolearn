---
title: "Addendum: Flying to Learn product brief"
created: 2026-11-11
updated: 2026-11-11
status: final
---

# Addendum: Flying to Learn

Detail that belongs downstream (PRD, architecture, UX) or that earned a place but doesn't fit in the brief.

## Art pipeline: original eagle co-pilot (D10, D11)

- **Tool:** OpenAI image generation (`gpt-image-1` or its current equivalent), run from a local script in the same style as `scripts/gen-voice.mjs`. The key stays in `.env.local`, and outputs are committed to the repo as static PNGs.
- **Originality guardrails for prompts:** describe the character's own traits (a fluffy baby eagle, big kind eyes, small aviator goggles, a navy-and-gold scarf to match the jet). Never name studios, franchises, artists or existing characters, and avoid "in the style of …" prompts.
- **Consistency:** produce one approved reference image, then generate the poses (idle, cheer, thinking/counting, wave, wing high-five) from that reference so the character stays recognisable.
- **Format:** transparent background, sized for 2x on iPad, small file sizes for offline/PWA caching.
- **Ownership idea:** as with the voice audition (D4), generate 3 or 4 eagle candidates and let him pick, then name it (D6).
- **Review:** the parent approves every asset before it is committed. Nothing scary, no real insignia.

## Letter sounds pipeline (D12)

- **Source of truth:** the sounds taught so far in *100 Easy Lessons* (currently through Lesson 6). The parent updates a single list as lessons progress, and the game uses only sounds on that list.
- **Pronunciation:** continuous sounds are held ("mmmm", "sssss"), with no added "uh". Generate several takes per sound (vary the prompt, e.g. spell it "mmmmm", and give voice instructions like "hold the sound, no vowel after it"). The parent auditions and approves each one.
- **Fallback:** if TTS can't get a sound right, record the parent's voice for that clip. The audio loader already prefers `audio/<id>.mp3`, so a recording can simply replace the file.
- **Visual letterforms:** the book uses special print (e.g. macrons over long vowels, joined letters). Match how letters look in the book so the game reinforces it instead of confusing it. Confirm this with the parent per sound.
- **Mission shape (fits the existing pattern):** "Which letter makes the *mmm* sound? Fly to it!" Clouds carry letters instead of birds, using the same 1st-miss/2nd-miss flow (the co-pilot says the sound again and guides him through).

## Release approach (D14)

- The live URL (GitHub Pages) must stay playable at all times. He is using it daily.
- Ship one feature at a time and play-check it before it reaches the live game. Options for architecture: a `/next/` preview path or branch preview the parent checks first, or feature flags, with merges to `main` only once the parent has verified.
- Saved progress must stay **backward compatible** once it ships (version the stored data), so his stickers are never wiped.
- Each release gets a short note on what changed, so the parent knows what to watch for in the next playtest.

### MVP sounds and TTS approach (D15)

| Sound | Book sound | TTS difficulty | Generation approach |
|---|---|---|---|
| **m** | "mmmm" (held) | Low: easy to sustain | Text like "mmmmmm", with instructions to "hum it, lips closed, no vowel after" |
| **s** | "ssss" (held) | Low | Text like "sssssss", with instructions for "a long hiss, no vowel after" |
| **a** | "aaa" as in *and* (short a) | **High**: TTS tends to say "ay" | Try spellings like "aaaa", "aah… (as in apple)", and the instruction "the short a sound at the start of 'and', not the letter name" |
| **e** | likely **ē**, "eee" as in *eat* | Medium | Text like "eeeee", with instructions to "hold the long ee sound" |

- Generate about 4 takes per sound, varying the text and instructions, with an audition mode like `npm run voice:audition`. Matt picks by ear.
- For each sound, also generate a lead-in line ("Which letter makes the … sound?") and a praise line ("Yes! That's the *mmm* sound!"), so the held sound is the only tricky clip.
