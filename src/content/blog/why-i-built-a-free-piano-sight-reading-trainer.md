---
title: "Why I Built a Free Piano Sight-Reading Trainer"
description: I started piano in August 2026. Reading notes was fine; getting my hands to follow was not. So I vibe coded a free trainer that listens via MIDI or microphone.
pubDate: 2026-12-19T10:00:00.000+01:00
tags:
  - piano
  - side projects
  - vibe coding
  - claude code
draft: false
---

> **Short answer:** I started learning piano in August 2026. I could read the notes, but my hands were slow to follow my eyes, so I built a free [piano sight-reading trainer](https://anthonysko.com/projects/piano-reader/). It shows real music on the treble and bass clef, listens to what you play through a MIDI cable or your phone's microphone, and only moves on when the note is right. It's the first of a few side projects I want to turn into apps people can actually use.

Most of what I write here is about data: SQL, Power BI, AI for analysts, the metrics that run a business. That's my work, and it isn't going anywhere. But I also have side passions, and I've decided to build some of them in the open too. This post is about the first one, why it exists, and how it came together.

## Why did I start learning piano?

I started playing piano in August 2026. Like many adult beginners, I didn't start from zero: I could already read notes on a staff. Give me a page and some time, and I could tell you that the note on the second line of the treble clef is a G.

That turned out to be the easy part.

## What's hard about sight-reading when you can already read notes?

Knowing which note it is and having your hand land on the right key are two different skills. The first lives in your head. The second has to live in your fingers.

When I read a line of music, my brain would name the note, then go looking for it on the keyboard, then tell my hand to move. Three steps, every note. It works, but it's slow, and it falls apart as soon as both hands have something to do at the same time: a melody on the treble clef for the right hand, a bass line on the F clef for the left.

What I needed was repetition: lots of notes, read and played, with immediate feedback when I got one wrong. The point is to shorten that chain until the eye sees the note and the hand is already there. That's muscle memory, and there's no shortcut to it except practice.

## Why not just use an existing app?

I wanted a tool with three specific properties:

1. **It listens to my real piano.** Tapping a screen doesn't train the hand on a real keyboard. I wanted to connect the piano with a MIDI cable, or, when that's not practical, let a phone's microphone hear what I play.
2. **It shows real music, not just single notes.** Flashcards with one note at a time help you learn names. They don't feel like reading a piece, where your eyes have to keep moving to the right while your hands catch up.
3. **It corrects me on the spot.** If I play the wrong key, I want to know right away which key I pressed and where the right one is, not at the end of the exercise.

So I built one.

## How I vibe coded it

"Vibe coding" means building software by describing what you want to an AI model in plain language, trying the result, and steering it with feedback, rather than writing every line yourself. I built this trainer that way, in conversation with Claude Code, the same tool I describe in [spec-driven development with Claude Code](https://anthonysko.com/blog/spec-driven-development-with-claude-code/).

It went through a handful of versions, each one driven by what I noticed while practising:

- **Version 1: single notes.** A note appears on the G clef or the F clef, you play it, it checks you. Useful, but too far from real music.
- **Version 2: real phrases.** I asked for more notes, like a real song, with a proper chord progression underneath. The trainer now writes short phrases of 2 or 4 bars: a right-hand melody on the treble clef and a left-hand accompaniment on the bass clef, both following progressions such as I–V–vi–IV. A cursor moves along the music as you play.
- **Version 3: a full keyboard.** The on-screen keyboard first showed only two octaves. I wanted it to look like my actual piano, so it now shows all 88 keys, with the range you're practising highlighted.

The surprises weren't in the code. They came from the platforms. The biggest one: **iPhone browsers can't read MIDI at all.** Apple doesn't support the Web MIDI standard in Safari or in any other iPhone browser. On a computer or an Android phone, the trainer reads a MIDI cable directly in Chrome or Edge. On an iPhone, the microphone is the way in. That's why both options exist.

Getting from an idea to something I could try took minutes. Getting it right took several rounds: practising with each version, noticing what didn't feel like real reading, and asking for the change. The AI wrote the code; deciding what the tool should be was still my job.

## What does the trainer do?

You can [open it here](https://anthonysko.com/projects/piano-reader/). It's free, there's no sign-up, and it runs in your browser.

- **Sight-reading mode:** phrases on one or both clefs, in C, G or F major, with the left hand playing roots, root and fifth, broken chords or block chords.
- **Single-note mode:** one note at a time, weighted towards the notes you miss or hesitate on, so your weak spots come back more often.
- **Instant correction:** a wrong note is named, and the right key lights up on the keyboard. The music waits for you, so accuracy comes first and speed follows.
- **60-second challenge:** how many notes can you get right first time in a minute?

**Three ways to play:** a MIDI cable (exact, including chords and both hands), the microphone (one note at a time, works on iPhone), or tapping the keys on screen.

Your settings and progress stay on your own device, and the microphone sound is analysed in your browser, never recorded or sent anywhere.

## How should you practise with it?

This is the routine the trainer is designed around:

1. **One hand at a time.** Right hand on the treble clef first, then left hand on the bass clef, with simple rhythms.
2. **Repeat, then read.** Play the same phrase two or three times to build the movement, then ask for a new phrase to practise reading music you've never seen.
3. **Both hands together.** Notes that sound together can be pressed in any order, so you can focus on reading rather than timing.
4. **Make it harder slowly.** Add broken chords, other keys and notes above and below the staff once most notes land right first time.

What it doesn't do: it checks which notes you play, not rhythm, tempo or dynamics. It's a reading-and-finding trainer, not a teacher.

## What's next?

This is the first of a few side projects I plan to build and share: small applications that solve a real problem for me and might solve it for you too. Like the [free tools for marketers, product managers and finance teams](https://anthonysko.com/#work) on this site, they'll be free and run in your browser.

If you try the trainer, I'd like to hear how it goes: what helped, what felt wrong, and what you'd want it to do next. You can [get in touch here](https://anthonysko.com/#contact). And if you're curious about building your own tools this way, [Claude Code for data analysis: a beginner setup](https://anthonysko.com/blog/claude-code-for-data-analysis-a-beginner-setup/) is a good place to start.
