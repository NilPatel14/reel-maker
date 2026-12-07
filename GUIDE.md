# Writing a video script

A video is one file, `reels/<name>/reel.mjs`. It holds a list of **scenes**. Each scene has:
- **one spoken line** (`say`), and
- **one visual** (`type` plus that type's fields).

The build voices each line, times every word, and shows the words as captions in time with the voice. Any picture or video file the script names goes in the same folder as `reel.mjs`.

```js
export default {
	title: 'My video',
	look: 'glow',           // clean | glow | bold  (or {preset: 'glow', progress: false, ...})
	format: 'reel',         // reel 1080x1920 | square 1080x1080 | landscape 1920x1080
	day: 3,                 // series day shown in the header / day / follow scenes
	// voice: brand default = Hindi male (hi-IN-MadhurNeural)
	scenes: [
		{
			say: 'Har sale par *2% fees* {1} kyun dena?',      // captions (Roman Hinglish)
			speak: 'हर सेल पर दो_परसेंट फीस क्यों देना?',        // what the voice says (Devanagari)
			type: 'stat', value: 23600, prefix: '₹',
		},
	],
};
```

## The `say` line

| Write | Effect |
|---|---|
| `*word*` or `*two words*` | Highlighted in the captions (accent colour, or an orange pill in bold captions) |
| `{1}`, `{2}`… | A **cue**: the scene's next animation step fires when the next word is spoken (see each type) |
| `\|` | Forces a new caption card here |
| `[shown](spoken)` | Caption shows *shown*; the voice says *spoken*, e.g. `[₹10,00,000](ten lakh rupees)`, `[*ERPNext*](E R P Next)` |

Without cues, a type's steps are spread evenly over the spoken line.

### Hindi: `say` + `speak`

The Hindi voice reads Devanagari far better than Roman script, but viewers read Roman Hinglish captions faster. So a Hindi scene has two lines:
- `say`: the captions, in Roman Hinglish, with `*highlights*`, `{n}` cues and `|`.
- `speak`: the same words in Devanagari, for the voice.

Rules:
- Use **the same number of words** in both, so every caption word lights up exactly when it is spoken. The build warns when the counts differ.
- When one caption word is several spoken words, join them with `_`: `ERP` = `ई_आर_पी`, `100%` = `सौ_परसेंट`, `UPI` = `यू_पी_आई`.
- Write English words the way they are said: `फ्री टूल`, `ओपन सोर्स`, `डेटाबेस`. Write numbers as words: `अठारह`, `बीस_परसेंट`.
- Punctuation in `speak` (`,` `?` `।`) gives the voice its pauses and question tone.

Other scene keys:
- `hold: 1.5` adds seconds after the line.
- `seconds: 4` sets a minimum length, which matters for silent scenes.
- `voice: {...}` overrides the voice for one line.
- `voiceFile: 'x.m4a'` uses a recording for one line.

## Voice

| `voice.engine` | When to use it |
|---|---|
| `gemini` (default) | **Most natural Hindi/Hinglish.** Google Gemini TTS, online (the `speak` text is sent to Google). Needs a free key from aistudio.google.com/apikey saved in `reel-maker/.env` as `GEMINI_API_KEY=...`. The whole reel is voiced as **one take** (one request, continuous delivery), then cut into scenes and word-timed with Whisper. Options: `name` (`Puck`, `Fenrir`, `Sadachbia`, `Charon` male; `Kore`, `Laomedeia` female), `style` (how to perform it, in plain English), `model` (default `auto`: the newest Flash TTS model, which is on the free tier). Compare voices with `npm run voices`, which writes to `out/voice-samples/`. Any changed line re-voices the whole reel. Until a key is set, the free Microsoft voice is used instead, tuned by `fallback: {rate, pitch}`. |
| `edge` | Microsoft neural voices, free, **online** (each line's text is sent to Microsoft). Hindi: `hi-IN-MadhurNeural` (male, default), `hi-IN-SwaraNeural` (female). `rate` (`'+20%'`) and `pitch` (`'+25Hz'`) are tuned to energetic reel narration. Give every scene a `speak` line. |
| `kokoro` | Free, offline, very good **English**: `{engine: 'kokoro', name: 'af_heart', speed: 1.08, lang: 'en'}`. Voices: `af_heart`, `af_bella` (female); `am_michael`, `am_fenrir`, `am_puck` (male); `bf_emma`, `bm_george` (British). No `speak` lines needed. |
| `recorded` | **Your own voice.** Save one clip per scene as `reels/<name>/voice/01.m4a`, `02.m4a`… (wav/mp3/ogg/opus also work; WhatsApp voice notes are fine). Set `lang: 'hi'` for Hindi. Missing clips produce a recording sheet listing each line. Silence at the ends of a clip is trimmed and word timing comes from Whisper. |
| `none` | Silent. Captions only, timed by word count. |

Every voice goes through the same finishing chain:
- `fx: 'crisp'` adds clarity EQ and compression; it is the default for Edge, Kokoro and recordings.
- `fx: 'natural'` is gentle: no treble boost, softer s-sounds. It is the default for Gemini, which is already bright.
- `fx: 'none'` skips both.
- The speech is then levelled to reel loudness, about −15 LUFS like the reference reels, behind a limiter. `level: -14.5` is the speech RMS in dBFS; raise it for louder.

Narration is cached in `.cache/voice/`, so only changed lines are voiced again.

Kokoro misreads some English words. Fix them in `pronounce` in `brand.config.mjs` (for all videos) or in the reel (for one video). For example, `{GST: 'G S T'}` changes the voice only; the captions stay as written. In Hindi scenes, fix pronunciation in the `speak` line instead.

## Looks

| look | Style | Best for |
|---|---|---|
| `clean` | Light, animated circuit background, brand pill at the top, white caption card under it | Tech explainers, "awesome repo" series, B2B |
| `glow` | Dark with an accent glow, cards tilted in 3D, big UPPERCASE captions low on the screen, progress bar | Dev tools, hype, "X in 30 seconds" |
| `bold` | Moving colour-mesh background, white cards, bold captions | Product promos, offers, ads |

Override parts of a look like this: `look: {preset: 'glow', accent: '#22c55e', tilt: false}`. These keys can be overridden:
- **Layout:** `captions` (`card` / `bold` / `none`), `header` (`pill` / `handle` / `none`), `background` (`circuits` / `stars` / `mesh` / `plain`)
- **Effects:** `tilt`, `glow`, `progress`, `uppercase`
- **Colours:** `accent`, `accent2`, `theme` (`light` / `dark`)
- **Captions:** `maxWords`

To use your own background picture, set `brand: {background: 'bg.png'}`.

## Shared values

- **Tones**:
  - `accent`, `accent2`, `good` (green), `bad` (red), `warn` (amber), `dark`, `sub` (grey)
  - or any CSS colour
- **Icons**: `check x plus arrow bolt star shield user users bank globe server terminal code heart lock rupee chart box database sparkles message book fork eye clock gift phone qr cart settings mail link rocket flame warning cloud`. Any emoji also works as an icon (`'☕'`).
- **Chips**: `'Text'`, or `{text, icon, tone, outline: true}`
- **Numbers**:
  - Numbers count up.
  - `format: 'en-IN'` (default, gives 10,00,000), `'en-US'` (1,000,000) or `'plain'`.
  - `decimals: 1` for one decimal place.

## Scene types

Cues are listed as `{n}` → what happens.

### Statements and numbers

| type | Fields | Cues |
|---|---|---|
| `hook` (or `text`) | `title` (supports `*hl*`), `sub`, `icon`, `iconTone`, `tag`, `tagIcon`, `tagTone`, `size` | words pop in on their own |
| `stat` | `eyebrow`, `tag`, `label`, `value`, `prefix`, `suffix`, `format`, `decimals`, `tone`, `caption`, `sub: {label, value, prefix, suffix, tone}`, `note`, `noteTone`, `coins: false`, `coin` | {1} value counts · {2} second (red) number · {3} note |
| `ring` | `value` (e.g. `'0%'`) **or** `countdown: 30` (counts to 0 over the scene), `unit`, `label`, `sub`, `chips`, `tone`, `fill` (0–1), `card: false` | {n} chip n |
| `kpis` | `title`, `items: [{value, prefix, suffix, label, icon, tone, decimals}]` (2–4 items) | {n} item n |
| `chart` | `title`, `sub`, `bars: [{label, value, highlight}]`, `prefix`, `suffix`, `note` | {n} bar n · {bars+1} note |
| `compare` | `title`, `stack: true` (stacked rather than side by side), `left` / `right: {label, value, items[], tone, icon}`, `vs` | {1} right side |
| `replace` | `label`, `old: ['A', 'B']`, `new: {name, sub, tag}` | {1} old ones crossed out · {2} new card |

### Explainers

| type | Fields | Cues |
|---|---|---|
| `day` | `day` (defaults to the reel's `day`), `top`, `label`, `tone` | {1} number flips in |
| `profile` | `name`, `sub`, `avatar` (image) or `initials` or `icon`, `chips` | {n} chip n |
| `repo` | `name`, `owner`, `url`, `desc`, `icon` or `logo`, `image` (screenshot), `height`, `chips` | {1} screenshot · {2} chips |
| `browser` | `url`, then `image` (+`scroll` px, `height`) **or** `headline` (+`kicker`, `sub`); `badge`, `float: {label, icon}`, `chips` | {1} floating tile · {2} chips |
| `image` | `src`, `box: [x, y, w, h]` (fractions 0–1 of the image), `zoom: false`, `caption`, `width`, `height`, `fit`, `badge` | {1} highlight box + zoom |
| `clip` | `src` (mp4/webm), `frame: 'phone'`, `start` (s), `muted: false`, `volume`, `caption`, `badge` | – |
| `phone` | `image` (+`scroll`) **or** `screen: 'pay'` with `amount`, `title`, `order`, `apps`, `done`, `doneSub` | {1} payment done |
| `checklist` | `title`, `sub`, `icon`, `tone`, `numbered: true`, `items: ['…' or {title, sub, icon, tone}]` | {n} item n |
| `steps` | `title`, `steps: ['…' or {title, sub}]`, `timer: 30` (countdown ring), `timerUnit` | {n} step n ticks |
| `flow` | `nodes: [{label, icon, tone}]` (2–3), `via: {label, icon}` (middleman), `coin` (`''` for none), `big`, `bigTone`, `sub`, `badge` | {1} middleman crossed out · {2} big text |
| `event` | `status: {pending, done, sub, doneSub, amount}` **or** `image`; `event: 'order.paid'`, `ok`, `target: {label, icon}`, `badge` | {1} done |
| `terminal` | `lines: ['$ command', 'output']`, `title`, `badge`, `chips`, `typeSpeed` | {n} command n starts |
| `code` | `code` (multi-line string), `file`, `highlight: [line numbers]`, `caption`, `badge`, `instant: true` | {1} typing starts |
| `store` | `items: [{name, price, icon, image}]`, `sales: [indexes]`, `prefix`, `counterLabel`, `title` | {n} sale n |

### Marketing

| type | Fields | Cues |
|---|---|---|
| `logo` | `logo` (defaults to brand), `name`, `tagline` | – |
| `product` | `image` (transparent PNG) or `icon`/emoji, `name`, `tagline`, `features` (chips), `price`, `oldPrice`, `badge` | {n} feature n · {features+1} price |
| `offer` | `name`, `oldPrice`, `price` (numbers), `off: '20%\nOFF'`, `endsIn` (seconds; `false` hides it), `cta`, `note`, `title` | {1} price drops · {2} CTA |
| `testimonial` | `quote` (supports `*hl*`), `name`, `role`, `avatar`, `rating` | – |
| `cta` | `title`, `sub`, `button`, `done`, `contacts: [{icon, text}]`, `click: false`, `logo: false` | {1} button clicked |

### Engagement endings

| type | Fields | Cues |
|---|---|---|
| `follow` | `handle`, `logo`, `tag`, `chips`, `button`, `done`, `note` | {1} Follow clicked |
| `social` | `handle`, `name`, `avatar`, `posts`, `followers`, `following`, `bio: []`, `grid: [images]` | {1} Follow clicked |
| `comment` | `word` (e.g. `'REPO'`), `post: {tag, title, sub, icon}`, `linkText`, `bio` | {1} typing · {2} Post clicked |
| `star` | `repo: 'owner/name'`, `desc`, `stars` (number), `badge`, `note` | {1} Star clicked · {2} note |

To see every type once, run `node scripts/build.mjs _gallery --stills`, or watch `out/gallery.mp4`.

## A structure that holds attention (both reference reels follow it)

1. **Hook, 0–3 s:** a pain and a number ("Why pay 2% + GST on every payment?"). Use `hook` or `stat`.
2. **Series tag:** "Welcome to Awesome Repos, day 1". Use `day`. This builds a habit of watching.
3. **Reveal:** what it is and who made it. Use `repo` / `profile` / `replace` / `product`.
4. **3–5 benefit beats**, one idea per scene, with a visual that changes every 2–4 s. Use `flow`, `browser`, `event`, `kpis`, `compare`, `steps`, `phone`.
5. **How easy it is.** Use `terminal` / `code` / `steps` with a timer.
6. **Honest caveat:** "Keep in mind: UPI only". Use `checklist`. It builds trust.
7. **Comment keyword:** "Comment REPO and I'll DM it". Use `comment`. Comments push reach.
8. **Support and follow.** Use `star`, `follow` / `social` / `cta`.

Keep reels to 30–60 s and each `say` to 1–2 short sentences. Caption cards are split automatically: at `|`, sentence ends and commas, then evenly into 2–4 words, never inside a `*highlight*` and never starting a card with `ka/ki/ke/hai/…`. Add `|` where you want a cut.
