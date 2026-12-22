---
title: "Why I Built a Free Accent Trainer for 4 Languages"
description: I speak four languages and grew up in France. My goal was never to lose my accent, but to be understood. So I built a free accent trainer that stays private.
pubDate: 2026-12-22T10:45:00.000+01:00
tags:
  - languages
  - pronunciation
  - side projects
  - vibe coding
draft: false
---

> **Short answer:** I speak four languages, my children are growing up bilingual, and I grew up in France, so my accent has always come with me. My goal was never to sound like I was born somewhere else. It was to make sure native speakers understand me the first time. So I built a free [accent trainer](https://anthonysko.com/projects/accent-trainer/) for French, German, American English and Spanish: you read a sentence aloud, it tells you which words a native-trained ear understood, and how to fix the ones it didn't. Nothing you say is saved by this site.

This is my second side project after the [piano sight-reading trainer](https://anthonysko.com/blog/why-i-built-a-free-piano-sight-reading-trainer/). Same idea: a problem I had myself, turned into a small app anyone can use in a browser, for free. Here's why it exists, how it works, and what happens to your voice when you use it.

## Why does an accent matter if people already understand your grammar?

I grew up in France. French is the language I think in, and it shaped the way my mouth moves. When I learned German, English and Spanish, the grammar and vocabulary came with work and time. The sounds were a different story.

Here's the thing nobody tells you early enough: you can build a perfect sentence and still not be understood. Say "ship" with the vowel of "sheep" and you've changed the word. In German, round your lips too little on "schön" and you've said "schon". In Spanish, tap the r in "perro" instead of rolling it and you're no longer talking about a dog, you're saying "but". The listener isn't being difficult. They're hearing exactly what you said.

That's the moment I care about. Not "do I sound native?", but "did the other person get it on the first try, without having to ask me to repeat?"

## Why I don't try to lose my accent

I want to be clear about this, because a lot of accent courses sell the opposite. I'm not trying to erase where I come from. An accent is part of who you are, and plenty of people with strong accents are perfectly easy to understand.

What I wanted to fix were the specific sounds that change meaning or make a native speaker hesitate: the vowel pairs, the stress on the wrong syllable, the consonant that turns into a different one. Those are the gap between "I can tell you're French" (fine) and "sorry, what did you say?" (not fine).

It took me a while to see the difference. For years I practised by imitating, without any honest feedback. Friends and colleagues are polite: they understand you from context and nod along. You only notice the problem when context isn't there, on the phone, in a noisy room, or with someone who isn't used to foreign speakers.

<!-- ANTHONY: add a real moment here, e.g. a word you were not understood on, in which language, and how you noticed -->

## What changed when my children became bilingual

My children are growing up bilingual, and watching them made the point for me. They don't think about sounds; they just produce them, because they heard them from the start. I had to learn the same sounds as an adult, consciously, one by one.

<!-- ANTHONY: optional, which languages your children speak and one short real example of them correcting your pronunciation -->

It also changed what I wanted from practice. Children get thousands of hours of native input and instant correction. Adults get a textbook and a few minutes a week. I wanted something closer to the first: lots of short repetitions, focused on the sounds that matter, with feedback right after each try.

## What does the accent trainer do?

You can [open it here](https://anthonysko.com/projects/accent-trainer/). It's free, there's no sign-up, and it runs in your browser.

1. **Pick a language.** French (as spoken in Paris), German (standard Hochdeutsch), American English (General American) or Spanish (as spoken in Spain). I chose the standard accent in each language, the one most learners and most native listeners treat as neutral.
2. **Read the sentence on screen aloud.** There are about 40 sentences per language, written by hand. Each one drills one or two of the points that matter most for that accent: the French R and nasal vowels, the German "ich" and "ach" sounds and ü/ö, the American th and flapped T, the Spanish rolled R and the Castilian "th" in "cerveza".
3. **Get a score out of 100.** Every word the recogniser understood turns green, every word it didn't turns red.
4. **Read why a word is red.** Each red word gets a card: what the recogniser heard instead, how the word is pronounced (in phonetic spelling), what usually goes wrong, and how to make the sound.
5. **Compare yourself with a native voice.** The trainer records your reading so you can play it back right after the native model, and hear the difference yourself.
6. **Try again** until you're happy, or move to the next sentence.

Some sentences contain traps on purpose: pairs like *poisson / poison* in French, *Kirche / Kirsche* in German, *ship / sheep* in English and *pero / perro* in Spanish. If one sound is wrong, the word becomes a different word, and the score shows it.

There's also a **Practise my weakest** button. The trainer keeps track of which sounds you miss most often and gives you more sentences on that sound.

## What does the score actually measure?

I want to be honest about this, because it's the most important limit of the tool.

The score comes from your browser's speech recognition, set to the target language. That recogniser was trained on native speakers. So a green word means "a system trained on native speakers understood this word". That's exactly the question I care about, but it isn't the same as "this sounded native".

Two consequences:

- **100 doesn't mean a perfect accent.** It means every word was understood. You can still hear the difference when you press Compare, and that's what the playback is for.
- **The recogniser is sometimes generous.** Like a polite friend, it guesses from context. The trap sentences are there to make it stricter.

My take: use the score as a first filter, and your own ears, with the native voice right next to yours, as the final judge.

## Is my voice recorded or stored?

No account, no database, no upload to this site. Here's exactly what happens:

- **Your progress stays on your device.** Your best scores and weakest sounds are saved in your own browser's storage. I never see them, and you can wipe them with one button.
- **Your recording stays in the page.** The playback recording lives only in the page's memory while you practise. It's thrown away when you try again or go to the next sentence. It's never saved or sent anywhere by this site.
- **The speech recognition is done by your browser.** This is the one part I don't control, so I'll spell it out. To turn your voice into text, Chrome and Edge send the audio to Google's or Microsoft's speech service, the same one that powers voice typing. Safari may use Apple's service. The text comes back to the page, and that's what gets scored. My site never receives your audio.

The only thing this site collects is anonymous visit analytics, as on every page here.

## How I built it

Like the piano trainer, I vibe coded it with Claude Code: I described what I wanted, tried each version and steered it with feedback, following the same [spec-driven development](https://anthonysko.com/blog/spec-driven-development-with-claude-code/) approach I use for everything else.

The first decision was the hardest. There are paid services that score pronunciation sound by sound, but they need a server, cost money per minute of audio, and send recordings to a third party. Browser speech recognition is free and needs no server, at the price of measuring "understood" rather than "native". For a free tool that respects privacy, that trade-off was right. It also happens to match my own goal.

Then came the details that only show up when you use it: phones that can't record and recognise at the same time (the trainer notices and offers a separate "Record myself" button), recognisers that write numbers as digits (so the sentences avoid them), and words like "l'université" that recognisers split in two.

## How should you practise with it?

1. **Listen first.** Press Listen, or Slowly, and tap the underlined words: they carry the sound the sentence trains.
2. **Read at a natural speed.** Not slower than you'd speak. A sound that only works when you're careful isn't fixed yet.
3. **Fix one red word at a time.** Read its card, press Compare, say the word alone a few times, then read the whole sentence again.
4. **Come back to your weak sounds.** A few minutes a day on the sound you miss most beats an hour once a week.

## What's next?

If you try it, I'd like to know how it goes: which language, which sounds gave you trouble, and what you'd want it to do next. You can [get in touch here](https://anthonysko.com/#contact).

And if you're curious about building your own tools this way, [Claude Code for data analysis: a beginner setup](https://anthonysko.com/blog/claude-code-for-data-analysis-a-beginner-setup/) is a good place to start.
