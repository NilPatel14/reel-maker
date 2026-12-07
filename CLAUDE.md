# reel-maker: how to make a video here

This project turns a script into a narrated, animated video for Instagram Reels, Shorts, feed posts or YouTube. `GUIDE.md` is the full script reference. Read it before writing a reel.

## Workflow for "make a video about X"

1. **Get the facts right first.**
   - Read the repo README, the product page or the user's notes.
   - Every number, price, licence and claim in the script must be verified.
   - If you can't verify something, leave it out or ask.
   - Never invent testimonials, customer counts or ratings for a real business. Use real ones the user provides, or label the reel as a sample.
2. **Pick the look and format.**
   - Looks: `clean` (tech/B2B), `glow` (dev hype), `bold` (promos/ads).
   - Formats: `reel` by default; `square` for feed/ads; `landscape` for YouTube.
3. **Write the script.**
   - Start it with `npm run new -- <name> --look=...`. The template is Hindi (`say` + `speak`).
   - Use the attention structure at the end of GUIDE.md: hook → series tag → reveal → benefit beats → how-to → honest caveat → comment keyword → follow.
   - Aim for 30–60 s and 7–12 scenes, with one idea per scene and 1–2 short sentences per `say`.
   - Put `*highlights*` on the key word of each line.
   - Add `{n}` cues where the visual should react to a spoken word.
4. **Run the stills:** `node scripts/build.mjs <name> --stills`.
   - Read every PNG in `out/stills/<name>/`. Each shows the final state of its scene (the caption there may be fading out; that is normal).
   - Look for text that wraps badly, overlaps, has poor contrast or isn't filled in.
   - Fix the script, or the component if the problem is general, and run the stills again.
5. **Render:** `node scripts/build.mjs <name>` writes `out/<name>.mp4`.
   - To check the motion, pull frames every 2 s into a contact sheet. Remotion's bundled ffmpeg can't tile, so use a full ffmpeg build.
6. **Report:** give the user the path, the length, and anything they must replace (handle, logo, sample figures).

## Voice

- The default is Hindi: `gemini` engine, voice `Puck`, with the key in `.env`. Without a key, the build falls back to `edge` Madhur.
- Gemini's free tier allows only a few requests a day (it was about 10 when tested on 2026-12-07). One reel = one request. Don't spend requests on experiments you don't need.
- Write every Hindi scene twice, as in GUIDE.md ("Hindi: say + speak"):
  - `say`: Roman Hinglish captions.
  - `speak`: Devanagari, with the same word count. Use `_` to join several spoken words into one caption word.
- The build warns on a word-count mismatch, and also when the voice service splits a line differently. Fix every warning.
- Check pronunciation by transcribing the final audio with Whisper large-v3-turbo (`language="hi"`). Transcribe each line's WAV in `public/reels/<id>/voice/`: the full mix with sound effects can confuse Whisper.
- English: `{engine: 'kokoro', name: 'af_heart', lang: 'en'}`. Fix misreadings with `pronounce` or `[shown](spoken)`.
- Your own voice: `{engine: 'recorded'}`.
- The user said Edge Hindi still sounds like "AI reading" and chose **Gemini TTS** (2026-12-07).
  - Setup: `voice: {engine: 'gemini', name, style}` and `GEMINI_API_KEY` in `.env`.
  - `scripts/gemini_voice.py` voices the whole reel in one request, cuts it at the pauses, and times words with Whisper. `scripts/align.py` matches by sound, so Devanagari and Latin spellings still pair up.
  - Mock run without the API: `REEL_GEMINI_MOCK=take.wav`. Measured timing error: median 35 ms, 98% of words within 200 ms.
  - Prompt: `build_prompt` puts the style under "DIRECTOR'S NOTES" and the script under "TRANSCRIPT". A plain "Speak like…:" prefix was read aloud by gemini-3.8-flash-tts.
  - The aligner also cuts any read-out text before the script. After a render, check the scene clips with Whisper.

## Code notes

- Scene components get `{show, scene, brand, cue}`.
  - `cue(n, frac)` gives the frame of `{n}` in the script, or `frac` of the spoken part when there is no cue.
  - Animate only with `useCurrentFrame` / `useIn` / `lerp`; no CSS transitions.
  - Never put a hook (`useIn`, …) inside a branch that depends on the frame. Use `cond ? <X p={useIn(..)}/>` only when `cond` comes from the script. Otherwise React error #310 stops the render.
- The stage canvas is 1080 wide and ~1040 tall. Keep cards about 820–940 px wide.
- Text placed straight on the background must use `t.onBg` / `t.onBgSub` / `t.onBgAccent`; the `bold` look's mesh background needs white text.
- After changing components, run `npx tsc -p .` and render the `_gallery` stills to catch regressions in every type.
- Captions (`src/Reel.tsx`) must never blink:
  - A card replaces the previous one exactly at its first spoken word.
  - Words only get brighter while a card is shown.
  - Cards fade only around real pauses.
  - To check, crop the caption band and count text-edge pixels per frame. A frame with no text while a card is due is a bug.
- Don't copy another creator's script, branding or exact layout. Match the format, not the content.
