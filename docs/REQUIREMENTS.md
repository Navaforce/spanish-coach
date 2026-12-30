# Spanish Coach: Requirements

Living document. Add rows, never renumber. Change `Status` as work progresses.

- **Source**: `User` = you asked for it. `Added` = proposed from your goals and current language-learning practice.
- **Priority**: `P0` = first build (spoken MVP). `P1` = next. `P2` = later.
- **Status**: `Proposed` (needs your OK), `Approved`, `In progress`, `Built`, `Verified on iPhone`, `Dropped`.

## Context

- Learner: intermediate-low speaker, current rating 47.5, using Duolingo today.
- Use: Florida, Mexico, Central America. Divers and spearfishing trips, travel, daily life.
- Device: iPhone, Safari, installed to Home Screen (PWA). Hosted on GitHub Pages.
- Scope of build 1: spoken Spanish only. Written Spanish comes later.

## Technical facts that shape the requirements

1. GitHub Pages is static hosting. API keys cannot live in the page, so a thin proxy (for example a Cloudflare Worker) must hold keys and mint short-lived tokens. See X-02.
2. Safari's built-in speech recognition (Web Speech API) is inconsistent on iPhone, especially in Home Screen mode, and gives no raw audio for pronunciation scoring. Plan on a cloud speech pipeline instead. See X-03, X-06.
3. Real-time voice (speech-to-speech models) is billed per minute of audio. Cost guardrails are a requirement, not a nicety. See X-09.
4. Speech-to-text tends to "fix" learner errors silently, which would hide the mistakes the app must catch. See T-06.
5. iOS can evict browser storage, so progress data needs export and optional cloud backup. See X-07.

## 1. Live conversation (CONV)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| C-01 | Tap Start; the app speaks Spanish, I speak Spanish, it understands me and replies in real time, hands-free | User | P0 | Built, needs iPhone check | Core loop |
| C-02 | Latency from end of my speech to start of reply audio: under 1.2 s typical, under 2 s worst case | Added | P0 | Partly built | Worker replies in about 1 s; total with Safari recognition and voice still to measure on iPhone |
| C-03 | Barge-in: I can interrupt the app mid-sentence and it stops and listens | Added | P0 | Proposed | |
| C-04 | Manual turns only: tap Speak to start the mic, tap Done to end it. No auto-listen after replies and no silence timer | User | P0 | Built, needs iPhone check | Dec 24: auto-restarted mic outside a tap silently failed on iOS (said Listening but was not), so every turn now starts from a tap |
| C-05 | App speech adapts to my rating: vocabulary, grammar, speed. "Más despacio" and "otra vez" voice commands work | Added | P0 | Partly built | Rating and weak words go into every chat prompt; no spoken 'más despacio' command yet |
| C-06 | Rescue help: saying "no sé decir..." or tapping Help gives me the Spanish phrase to repeat | Added | P0 | Built, needs iPhone check | |
| C-07 | Mixed-language tolerance: an English word mid-sentence is understood, the Spanish word is supplied, and the conversation continues | Added | P0 | Built, needs iPhone check | |
| C-08 | App keeps me talking most of the time: short replies, follow-up questions | Added | P0 | Built, needs iPhone check | Target: I speak 60%+ of the time |
| C-09 | Pause button stops the conversation and can resume it later with context | User | P0 | Built, needs iPhone check | Pause triggers R-01 |
| C-10 | Edit before sending: after Done, the transcript appears in an editable box; fix it, tap Send, or tap Add to say more. Setup toggle turns it off | User | P0 | Built, needs iPhone check | Dec 25, build 0.9.0 |
| C-10 | Recasting: the app naturally rephrases my error correctly in its next reply, without stopping the flow | Added | P1 | Built, needs iPhone check | Full correction waits for the pause |
| C-11 | Choose a scenario or free chat before starting | Added | P1 | Proposed | See M-04 |
| C-12 | Handles AirPods, speaker, phone calls and app switching without breaking the session | Added | P1 | Proposed | |

## 2. Live transcript and translation (TRANS)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| T-01 | Everything the app says and I say is transcribed in Spanish in real time | User | P0 | Built, needs iPhone check | |
| T-02 | Tap any word for its English meaning in context, with base form and part of speech | User | P0 | Built, needs iPhone check | Context meaning, not dictionary order |
| T-03 | Tap a sentence for the full English translation | User | P0 | Built, needs iPhone check | |
| T-04 | Transcript shows what I actually said, not an auto-corrected version | Added | P0 | Built, needs iPhone check | Required for accurate corrections |
| T-05 | Tap any word or sentence to hear it again, normal or slow | Added | P0 | Built, needs iPhone check | |
| T-06 | One-tap "save word" from the word popover into my review deck | Added | P1 | Proposed | Feeds M-01 |
| T-07 | Low-confidence words in my speech are highlighted as possible pronunciation issues | Added | P1 | Proposed | Links to P-01. Safari's recognizer always reports confidence 1.00, so this needs a cloud service |
| T-08 | Toggle to hide the transcript (listening-only mode) to train my ear | Added | P1 | Proposed | |
| S-05 | Swear word of the day: a red banner under the tabs; tap to reveal the word, intensity, meaning, how and when natives use it, when not to, and an example sentence I can play, slow it, and tap words in. New word each day per dialect, no repeats (last 80 remembered) | User | P1 | Built, needs iPhone check | Dec 24, build 0.8.0; Worker route /swear. Avoids slurs aimed at groups of people |
| T-09 | Past transcripts saved, searchable, and re-readable with the same tap-to-translate | Added | P1 | Proposed | |

## 3. Review and corrections (REV)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| R-01 | After I pause, the app lists every mistake I made | User | P0 | Built, needs iPhone check | |
| R-02 | Each mistake shows: what I said, the correct version, and an English explanation of why | User | P0 | Built, needs iPhone check | |
| R-03 | Each mistake is tagged by type (tense, agreement, ser/estar, por/para, subjunctive, prepositions, word choice, false friend, register, pronunciation) | Added | P0 | Built, needs iPhone check | Feeds A-03 |
| R-04 | Every mistake updates my weak-concept and weak-word records | Added | P0 | Built, needs iPhone check | Feeds A-03, A-04 |
| R-05 | Mistakes ranked by importance; top 3 highlighted so I am not overwhelmed | Added | P1 | Proposed | |
| R-06 | Distinguish "wrong" from "correct but not what a native would say" | Added | P1 | Proposed | |
| R-07 | After each correction I say the corrected sentence aloud and the app checks it | Added | P1 | Proposed | Pushed output; strongest retention step |
| R-08 | Review also lists things I did well and new words I used | Added | P1 | Proposed | |
| R-09 | Corrections carry a confidence level; I can flag a correction as wrong | Added | P1 | Proposed | Guards against the AI being wrong |

## 4. Rating and progression (LVL)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| L-01 | Start at my current speaking rating of 47.5 | User | P0 | Built, needs iPhone check | |
| L-02 | Keep the Duolingo Spanish score scale as the rating. Record Duolingo's CEFR label for 47.5 as the anchor, and define what 0.1 represents from our own calibration | Added | P0 | Built, needs iPhone check | Q1 answered |
| L-03 | Rating is estimated from speaking evidence across grammar accuracy, vocabulary range, fluency, sentence complexity, comprehension and pronunciation | Added | P0 | Built, needs iPhone check | |
| L-04 | Rating moves in 0.1 steps, only when evidence is strong enough over several sessions, so it does not bounce | Added | P0 | Built, needs iPhone check | |
| L-05 | When I reach the next step, the avatar rating updates with a short celebration | User | P0 | Built, needs iPhone check | |
| L-06 | Difficulty auto-adjusts to keep me just above comfortable (about 85% understood) | Added | P0 | Partly built | Rating and focus steer the prompt; no automatic 85% target yet |
| L-07 | Timed calibration check at start and every few weeks | Added | P1 | Proposed | |
| L-08 | Rating-over-time chart and a log of why each step happened | Added | P1 | Built, needs iPhone check | e.g. "+0.1: preterite correct 8 of 9 times" |
| L-09 | Set a target rating and date; show pace and projection | Added | P1 | Proposed | |

## 5. Avatar and profile (AVT)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| A-01 | Avatar always shows my current rating | User | P0 | Built, needs iPhone check | |
| A-02 | Tap avatar to see my current rating | User | P0 | Built, needs iPhone check | |
| A-03 | Tap avatar to see concepts I struggle with, ranked, with counts and trend | User | P0 | Built, needs iPhone check | |
| A-04 | Tap avatar to see words I struggle with | User | P0 | Built, needs iPhone check | |
| A-05 | Struggling sounds list (phonemes) | Added | P1 | Proposed | Needs P-01 |
| A-06 | Strengths list | Added | P1 | Built, needs iPhone check | |
| A-07 | Stats: minutes spoken, words spoken, new words used, streak | Added | P1 | Built, needs iPhone check | |
| A-08 | Tap any trouble item to start a short practice session on it | Added | P1 | Built, needs iPhone check | |
| A-09 | Avatar look evolves with level tiers | Added | P2 | Proposed | |

## 6. Regional Spanish and slang (SLANG)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| S-01 | Dialect modes: Mexico, Florida (Cuban, Colombian, Venezuelan, Puerto Rican mix), Central America | User | P0 | Built, needs iPhone check | |
| S-02 | Slang introduced gradually at the right level, tagged by region and register (friendly, casual, rude, offensive) | User | P0 | Built, needs iPhone check | |
| S-03 | Warnings for words that are innocent in one country and rude in another | Added | P0 | Proposed | e.g. coger |
| S-04 | Teach tú/usted and ustedes; recognize voseo (Central America) but do not require me to produce it; skip vosotros | Added | P0 | Partly built | Prompt avoids vosotros and uses ustedes; voseo not taught yet |
| S-05 | Slang of the day: the app uses it naturally and explains on tap | Added | P1 | Proposed | |
| S-06 | App voices with Mexican, Caribbean and Central American accents so my ear gets used to each | Added | P1 | Proposed | |
| S-07 | Trip mode: tell the app where and when I am going and it shifts topics and dialect | Added | P1 | Proposed | |
| S-08 | Exposure to real-speech features: dropped s, fast speech, filler words (o sea, pues, ¿mande?, órale) | Added | P2 | Proposed | |

## 7. Accent and pronunciation (PRON)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| P-01 | Word and sound level pronunciation scoring on my speech | User | P1 | Proposed | "If possible". Audio capture needed from build 1 (X-05) |
| P-02 | Focus on sounds hard for English speakers: rolled rr, tap r, pure vowels, b/v, soft d, j, ñ, ll/y, word stress | Added | P1 | Proposed | |
| P-03 | Model audio, slow replay, then my attempt, side by side | Added | P1 | Proposed | |
| P-04 | Minimal pair drills (pero/perro, caro/carro, pata/bata) | Added | P1 | Proposed | |
| P-05 | Shadowing mode: repeat after native audio in real time | Added | P1 | Proposed | |
| P-06 | Accent target selectable (Mexican, Caribbean, neutral Latin American) | Added | P1 | Proposed | |
| P-07 | Rhythm and intonation feedback | Added | P2 | Proposed | |

## 8. Learning method (LRN)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| M-01 | Spaced repetition of my weak words and phrases (FSRS-style scheduling), spoken not just read | Added | P1 | Proposed | |
| M-02 | Weak words and concepts are deliberately re-used in later conversations | Added | P1 | Built, needs iPhone check | |
| M-03 | Teach phrases and chunks, not just single words | Added | P1 | Proposed | |
| M-04 | Role-play scenarios (Escenarios tab): type or say any place or situation (panadería, estación de autobús, restaurante) or tap an idea chip; the app plays the other person, shows the goal and 5 useful phrases, and ends with a completion note | User | P1 | Built, needs iPhone check | Dec 25, build 0.9.0; Worker route /scenario plus roleplay clause in /chat |
| M-05 | Interest packs: diving and spearfishing, boats and fishing, travel, food, work and tech | Added | P1 | Proposed | Built from your interests |
| M-06 | Daily 10 to 15 minute plan and a reminder | Added | P1 | Proposed | iOS web push works only for Home Screen apps |
| M-07 | Short listening clips at my level for comprehension practice | Added | P2 | Proposed | |
| M-08 | Two-minute warm-up: describe my day freely | Added | P2 | Proposed | |

## 9. Mobile and PWA (UX)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| U-01 | Mobile-first, one-hand use, large mic and pause buttons, portrait | Added | P0 | Built, needs iPhone check | |
| U-02 | Installable from Safari with Add to Home Screen (manifest, icons, standalone mode) | User | P0 | Verified on iPhone | Dec 23 |
| U-03 | Microphone permission works and persists in Home Screen mode on iPhone | Added | P0 | Verified on iPhone | Mic and recording work in Home Screen app (Dec 23). Re-prompt behavior across launches still to watch |
| U-04 | Screen stays awake during a conversation | Added | P0 | Built, needs iPhone check | Wake Lock |
| U-05 | Audio plays on speaker or AirPods even with the silent switch on. The audio player is unlocked inside the first tap, because iOS blocks audio started later | Added | P0 | Built, needs iPhone check | Playback block confirmed Dec 23; unlock fix in 0.0.2 plays back in Home Screen app. 0.4.0 sets navigator.audioSession to playback for speech and play-and-record for the mic, and warns if no sound starts in 2.5 s (unverified on device) |
| U-06 | Settings: dialect, speaking speed, correction style, transcript on/off, voice, silence threshold | Added | P1 | Partly built | Dialect and silence timer only |
| U-07 | App shell and past reviews work offline; conversation needs a connection | Added | P1 | Proposed | |
| U-08 | Usage meter: minutes and estimated cost this week | Added | P1 | Proposed | Links X-09 |
| U-09 | Dark mode, scalable text, VoiceOver labels | Added | P2 | Proposed | |
| U-10 | Unique Latin-style app icon (sun rays, speech bubble, serape stripe) | User | P1 | Built, needs iPhone check | Dec 24; delete the Home Screen app and re-add it to see the new icon |
| U-11 | Latin look: papel picado banner, serape stripe, warm palette, rounded fun type, red/pink/marigold accents | User | P1 | Built, needs iPhone check | Dec 24, build 0.5.0 |
| X-15 | Progress is backed up automatically to the Worker (Cloudflare KV) after every save and restored on a fresh install. Never overwrites a higher stored rating; keeps one previous copy | User | P0 | Built, needs iPhone check | Dec 24: deleting and re-adding the Home Screen app wiped local storage; no backup existed. Never ask the user to delete the app again |
| X-16 | Worker URL is built in; install token is entered once (Keychain autofill offered) or arrives via a one-time link ending #t=TOKEN, which is stripped after use. Token is never committed | User | P0 | Built, needs iPhone check | Public repo, so the token cannot be baked in |
| U-12 | Refresh button in the avatar menu pulls the latest app version without losing progress (backs up first, then reloads fresh files) | User | P0 | Built, needs iPhone check | Dec 24, build 0.5.2 |
| U-13 | App voice is a Spanish studio voice (Cloudflare Workers AI Deepgram Aura 2, Gemini speech as backup) played through Web Audio, one sentence at a time with sentences generated in parallel; phone voice is the fallback and a Setup option. Replays are cached | User | P0 | Built, needs iPhone check | Dec 24, build 0.6.1: Safari speechSynthesis stayed silent in the Home Screen app; Gemini TTS hit free quota (429) and the audio element failed after the first play. About 1 s to first sound. Slow replay also lowers pitch slightly |
| U-14 | When Gemini is busy or the network drops, nothing is lost: the Worker falls back through 5 models, the app retries once itself, and a Retry button resends my last answer (also retry for the correction check and the review) | User | P0 | Built, needs iPhone check | Dec 24, build 0.6.2: many high-demand errors, no way to resubmit |
| T-08 | Translate tab: type English or Spanish, get the translation both ways. If I typed Spanish it says whether it is correct, shows the corrected sentence and why, plus other ways to say it in my dialect, with Play, Slow and tap-a-word | User | P0 | Built, needs iPhone check | Dec 24, build 0.7.0; Worker route /translate_text. Typed mistakes are not added to the speaking rating or weak lists yet |
| T-10 | Ask tab: type a question in plain English about Spanish-English differences, word meanings, slang, register, regional variation, grammar choices. Gets a short English answer, a side-by-side of the options being compared, example sentences with Play, Slow and tap-a-word, and a tip. Follow-up questions keep the last 4 exchanges as context; Clear starts over | User | P0 | Built, needs iPhone check | Dec 30, build 0.10.0; Worker route /explain. Separate from the Conversation and Escenarios tabs: explanations only, no speaking practice, no rating changes |
| R-10 | Each of my bubbles gets a red ! when my sentence has a mistake (green check if clean). Tap it to see what I said, the complete corrected sentence, and why | User | P0 | Built, needs iPhone check | Dec 24; Worker route /check runs per sentence in parallel with the reply |

## 10. Platform, data and cost (X)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| X-01 | Front end served from GitHub Pages over HTTPS | User | P0 | Built, needs iPhone check | |
| X-02 | No API keys in the page. A thin proxy holds keys and issues short-lived tokens | Added | P0 | Built, needs iPhone check | |
| X-03 | Free-first pipeline: Safari speech recognition, Gemini free tier through the proxy, iPhone voice (Paulina). Paid real-time voice stays an upgrade path if latency or quality is not good enough | Added | P0 | Partly built | Free-first pipeline running: Safari recognition, Gemini 3.5 Flash-Lite via Worker, iPhone voice |
| X-04 | Do not rely on Safari's built-in speech recognition alone | Added | P0 | Proposed | On-device test Dec 23: it works in es-MX and transcribes well, but gives no usable confidence. Fine as a free fallback |
| X-05 | Capture my audio per turn on the phone for later pronunciation scoring and replay | Added | P0 | Proposed | |
| X-06 | Spend cap. Free-first: use a Google key with billing not enabled, so $0 is the ceiling. If we move to a paid voice service: hard $20 per month cap in the proxy with a warning at 80% | Added | P0 | Approved | $20 budget kept for the paid upgrade only |
| X-07 | Progress data stored locally, with JSON export and optional cloud backup | Added | P1 | Built, needs iPhone check | Supabase is already used in the workout tracker |
| X-08 | Voice data consent, retention setting and delete-all | Added | P1 | Proposed | |
| X-09 | Provider abstraction so speech, language and voice vendors can be swapped | Added | P1 | Proposed | |
| X-10 | Separate checking pass for corrections and rating changes to reduce AI errors | Added | P1 | Proposed | |
| X-11 | Scripted test conversations to measure latency, correction accuracy and rating stability | Added | P1 | Proposed | |
| X-12 | Safe app updates: version number, cache refresh, update prompt | Added | P1 | Proposed | |
| X-13 | Public repo on free GitHub Pages: no secrets and no personal data in it. Progress and audio stay on the phone (or in a private backend), never in the repo | Added | P0 | Built, needs iPhone check | Decided Dec 23 2026 |
| X-14 | The proxy runs on a free tier (for example Cloudflare Workers) and only accepts requests from the app's own site, with a shared install token so strangers cannot spend the $20 | Added | P0 | Built, needs iPhone check | Public site means the proxy URL is public |

## 11. Later (FUT)

| ID | Requirement | Source | Pri | Status | Notes |
|---|---|---|---|---|---|
| F-01 | Written Spanish: reading, typing, writing practice | User | P2 | Proposed | Planned follow-on |
| F-02 | Dedicated listening comprehension trainer | Added | P2 | Proposed | |

## Open questions

| # | Question | Answer |
|---|---|---|
| Q1 | What does 47.5 measure? | Duolingo Spanish proficiency score. We keep the 47.5 scale and 0.1 steps; Duolingo's score-to-CEFR label (shown on its score screen) is recorded as the anchor, and the first calibration check sets our own baseline. |
| Q2 | iPhone model and iOS version? | iPhone 16 Pro Max, latest iOS. Home Screen PWA, Wake Lock and web push are all available. |
| Q3 | Monthly budget for AI voice time? | $20 per month. Hard cap in X-06. |
| Q4 | Which dialect first? | Open |
| Q5 | Public repo (free Pages) or paid plan for a private one? | Free Pages, so the repo is public. No secrets or personal data in it (X-13). |
| Q6 | Next Spanish-speaking trip and date, if any? | |
| Q7 | Explanations always in English, or shift to simple Spanish as I advance? | |
| Q8 | Preferred app voice (male, female, accent)? | |

## Change log

| Date | Change |
|---|---|
| 2026-12-23 | Created. 11 user requirements captured, the rest proposed. |
| 2026-12-23 | iPhone device check in Safari: mic, recording (AAC), es-MX voice Paulina and browser recognition all work; audio playback must be unlocked in the tap (U-05); recognizer confidence unusable (T-07, X-04). |
| 2026-12-24 | Build 0.3.0: rating engine (measured errors per 10 words, sentence length, model dimension scores as a nudge; 0.1 steps; never lowers), avatar profile (rating, chart, trouble concepts, trouble words, strengths, stats), level-up screen, Play and Slow replay, Practice buttons that steer the next chat, weak-word steering, backup export and import, review only covers new lines. Statuses updated. Not yet built: pronunciation (P), spaced repetition (M-01), scenarios (M-04), barge-in (C-03), audio capture (X-05), spending meter (U-08), calibration check (L-07). |
| 2026-12-24 | Turn-taking is now a Done speaking button (C-04); silence timer is optional and off by default. |
| 2026-12-24 | Fixed early replies: own silence timer (default 2 s, adjustable) instead of Safari's end-of-speech (C-04). |
| 2026-12-24 | Decided free-first pipeline (X-03, X-06). Added worker/ (Cloudflare proxy for Gemini) and conversation page v0.1; device check moved to check.html. |
| 2026-12-23 | Home Screen install, mic, recording and playback verified on iPhone 16 Pro Max (U-02, U-03). |
| 2026-12-23 | Answered Q1, Q2, Q3, Q5. Approved L-02, X-06 ($20/month cap), X-13 (public repo). Added X-14 (proxy abuse protection). |
| 2026-12-24 | Build 0.4.0: single Start/Speak/Done button, no auto-listen, silence timer removed (C-04 changed); audio session switching and no-sound warning (U-05); build number shown under Close in the avatar menu. |
| 2026-12-24 | Build 0.5.0: per-sentence red ! correction on bubbles (R-10, Worker /check); speech starts synchronously in the tap and keeps a reference to the utterance (Safari drops it otherwise) and reports voice errors (U-05); mic uses audio session auto, retries twice if it does not open in 1.5 s; event log in Setup; new icon (U-10); Latin restyle (U-11). |
| 2026-12-24 | Build 0.5.1: cloud backup and restore (X-15), built-in Worker URL and token link (X-16). Previous local data was lost when the Home Screen app was deleted at my instruction; nothing had been backed up. |
| 2026-12-24 | Build 0.5.2: Refresh to latest version button in the avatar menu (U-12). |
| 2026-12-24 | Build 0.6.0: Worker /tts route (Gemini speech, 24 kHz PCM) and an audio-element player replace speechSynthesis as the default voice (U-13, U-05). |
| 2026-12-24 | Build 0.6.1: voice moved to Aura 2 Spanish via Workers AI + Web Audio with parallel per-sentence generation (faster, no Gemini quota); corrections ignore capitalization, punctuation and accent-only differences (R-10). |
| 2026-12-24 | Build 0.6.2: Gemini model fallback chain in the Worker, automatic client retry, Retry buttons (U-14). |
| 2026-12-24 | Build 0.7.0: Translate tab (T-08), tab bar under the header. |
| 2026-12-24 | Build 0.8.0: swear word of the day banner (S-05). |
| 2026-12-25 | Build 0.9.0: Escenarios role-play tab (M-04) and edit before sending (C-10). |
| 2026-12-26 | Build 0.9.1: Pause renamed Review; swear banner hides after first open and lives in the menu (S-05); region picker and Setup moved into the avatar menu; voice playback hardening (context wake retries, 9 s TTS timeout, end guard). |
| 2026-12-26 | Build 0.9.2: avatar menu sections collapse by default with a caret; Refresh and Close buttons shrunk to Export size. |
| 2026-12-26 | Build 0.9.3: fix swear banner not hiding (CSS display overrode hidden); same guard for editor and Add button. |
| 2026-12-30 | Build 0.10.0: Ask tab for natural-language questions about Spanish and English (T-10), Worker route /explain; tab labels shrunk to fit four tabs. |
