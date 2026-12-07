// Builds a video from reels/<name>/reel.mjs.
//
//   node scripts/build.mjs <name>                 voice + timeline + render out/<name>.mp4
//   node scripts/build.mjs <name> --stills        one PNG per scene in out/stills/<name>/ (fast layout check)
//   node scripts/build.mjs <name> --stills=2,5    only scenes 2 and 5
//   node scripts/build.mjs <name> --draft         half-size quick render
//   node scripts/build.mjs <name> --format=square (or landscape / reel) render another shape
//   node scripts/build.mjs <name> --studio        open the Remotion preview in the browser
//   node scripts/build.mjs <name> --no-render     only voice + timeline
//
// Voice is cached in .cache/voice/ by text + voice, so only changed lines are voiced again.

import {spawn, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync} from 'node:fs';
import {basename, dirname, extname, isAbsolute, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PYTHON = process.env.REEL_PYTHON || '/home/sanskar/story-video/.venv/bin/python';
const FPS = 30;
const FORMATS = {reel: [1080, 1920], square: [1080, 1080], landscape: [1920, 1080]};
const LOOKS = {
	clean: {captions: 'card', header: 'pill', background: 'circuits', tilt: false, glow: false, progress: false, uppercase: false, theme: 'light', accent: '#2563eb', accent2: '#4f46e5', maxWords: 4},
	glow: {captions: 'bold', header: 'handle', background: 'stars', tilt: true, glow: true, progress: true, uppercase: true, theme: 'dark', accent: '#ff8a00', accent2: '#f97316', maxWords: 3},
	bold: {captions: 'bold', header: 'handle', background: 'mesh', tilt: false, glow: false, progress: true, uppercase: true, theme: 'light', accent: '#4f46e5', accent2: '#7c3aed', maxWords: 3},
};
const MEDIA = /\.(png|jpe?g|webp|gif|svg|mp4|webm|mov|mp3|wav|m4a|ogg|opus|aac)$/i;
const AUDIO_IN = ['.wav', '.mp3', '.m4a', '.ogg', '.opus', '.aac', '.webm', '.flac'];
const CONTROL = new Set(['say', 'speak', 'hold', 'seconds', 'voice', 'voiceFile', 'show', 'id']);

const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const flagValue = (name) => (flag(name) || '').split('=').slice(1).join('=');
const target = args.find((a) => !a.startsWith('--'));
const fail = (msg) => {
	console.error(`\n✖ ${msg}`);
	process.exit(1);
};
if (!target) fail('Usage: node scripts/build.mjs <reel name or folder> [--stills] [--draft] [--studio] [--format=square]');

const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'reel';
const sha = (s) => createHash('sha1').update(s).digest('hex').slice(0, 16);
const frames = (s) => Math.round(s * FPS);

// ---------- 1. load config + script ----------
const reelDir = existsSync(resolve(process.env.INIT_CWD || process.cwd(), target, 'reel.mjs')) ? resolve(process.env.INIT_CWD || process.cwd(), target) : join(ROOT, 'reels', target);
const reelFile = join(reelDir, 'reel.mjs');
if (!existsSync(reelFile)) fail(`No script at ${reelFile}. Make one with: npm run new -- ${target}`);
const base = (await import(pathToFileURL(join(ROOT, 'brand.config.mjs')).href)).default;
const script = (await import(`${pathToFileURL(reelFile).href}?t=${Date.now()}`)).default;

const lookIn = script.look ?? base.look ?? 'clean';
const lookName = typeof lookIn === 'string' ? lookIn : lookIn.preset || 'clean';
if (!LOOKS[lookName]) fail(`Unknown look "${lookName}". Use one of: ${Object.keys(LOOKS).join(', ')}`);
const lookAll = {...LOOKS[lookName], ...(typeof lookIn === 'object' ? lookIn : {})};
const look = {name: lookName, captions: lookAll.captions, header: lookAll.header, background: lookAll.background, tilt: !!lookAll.tilt, glow: !!lookAll.glow, progress: !!lookAll.progress, uppercase: !!lookAll.uppercase};

const format = flagValue('format') || script.format || base.format || 'reel';
if (!FORMATS[format]) fail(`Unknown format "${format}". Use reel, square or landscape.`);
const [width, height] = FORMATS[format];
const slug = slugify(basename(reelDir));
const id = format === (script.format || base.format || 'reel') ? slug : `${slug}-${format}`;

const brand = {
	accent: lookAll.accent,
	accent2: lookAll.accent2,
	theme: lookAll.theme,
	...base.brand,
	...(script.brand || {}),
	day: script.day ?? script.brand?.day ?? base.brand?.day ?? null,
	sfx: script.sfx ?? base.sfx ?? true,
};
if (script.accent) brand.accent = script.accent;
if (script.theme) brand.theme = script.theme;
// Secrets such as GEMINI_API_KEY can live in reel-maker/.env (git-ignored).
if (existsSync(join(ROOT, '.env'))) {
	for (const line of readFileSync(join(ROOT, '.env'), 'utf8').split('\n')) {
		const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
		if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
	}
}
const GEMINI_STYLE =
	'Speak this Hindi script like an energetic Indian Instagram creator talking straight to the camera: fast, punchy, confident and conversational, with natural pauses and emphasis. Do not sound like a newsreader.';
let warnedGemini = false;
const fixVoice = (v) => {
	if (v.engine === 'gemini' && !process.env.GEMINI_API_KEY && !process.env.REEL_GEMINI_MOCK) {
		// No key yet: use the free Microsoft voice (tuned by voice.fallback), re-voiced with Gemini once a key is added.
		if (!warnedGemini) console.warn('  ! No GEMINI_API_KEY in reel-maker/.env yet - using the free Microsoft voice for now.');
		warnedGemini = true;
		v = {...v, engine: 'edge', name: 'hi-IN-MadhurNeural', rate: '+20%', pitch: '+25Hz', ...(v.fallback || {})};
	}
	if (v.engine === 'gemini') {
		if (!v.name || /Neural$|^[a-z]{2}_/.test(v.name)) v = {...v, name: 'Puck'};
		v = {model: 'auto', style: GEMINI_STYLE, ...v}; // auto = newest Flash TTS model the key can use
	}
	// A reel that switches engine without naming a voice gets that engine's default voice.
	if (v.engine === 'kokoro' && (!v.name || /Neural$/.test(v.name))) v = {...v, name: 'af_heart', speed: v.speed ?? 1.08};
	if (v.engine === 'kokoro' && v.lang === 'hi' && !/^h[fm]_/.test(v.name)) v = {...v, lang: 'en'}; // English Kokoro voice inherited the Hindi default
	if (v.engine === 'edge' && (!v.name || !/Neural$/.test(v.name))) return {...v, name: 'hi-IN-MadhurNeural', rate: v.rate ?? '+20%', pitch: v.pitch ?? '+25Hz'};
	return v;
};
const voiceCfg = fixVoice({engine: 'edge', name: 'hi-IN-MadhurNeural', rate: '+20%', pitch: '+25Hz', lang: 'hi', ...base.voice, ...(script.voice || {})});
const captionCfg = {maxWords: lookAll.maxWords, maxChars: 26, ...base.captions, ...(script.captions || {})};
const timing = {lead: 0.18, tail: 0.32, end: 0.9, ...base.timing, ...(script.timing || {})};
const pronounce = {...(base.pronounce || {}), ...(script.pronounce || {})};
const scenesIn = script.scenes || [];
if (!scenesIn.length) fail(`${reelFile} has no scenes.`);

const known = new Set([...readFileSync(join(ROOT, 'src/scenes/index.ts'), 'utf8').matchAll(/^\t(\w+): \w+,$/gm)].map((m) => m[1]));

// ---------- 2. assets: copy files the script refers to into public/ ----------
const publicDir = join(ROOT, 'public');
const outPublic = join(publicDir, 'reels', id);
mkdirSync(join(outPublic, 'voice'), {recursive: true});
const asset = (value, where) => {
	if (typeof value !== 'string' || !MEDIA.test(value) || /^https?:/.test(value)) return value;
	const candidates = [isAbsolute(value) ? value : null, join(reelDir, value), join(ROOT, value), join(publicDir, value)].filter(Boolean);
	const found = candidates.find((c) => existsSync(c));
	if (!found) fail(`${where}: file "${value}" not found (looked in ${reelDir}, the project folder and public/).`);
	if (found.startsWith(publicDir + '/')) return found.slice(publicDir.length + 1);
	const name = `${sha(found + statSync(found).mtimeMs)}${extname(found).toLowerCase()}`;
	mkdirSync(join(outPublic, 'assets'), {recursive: true});
	const dest = join(outPublic, 'assets', name);
	if (!existsSync(dest)) copyFileSync(found, dest);
	return `reels/${id}/assets/${name}`;
};
const deepAssets = (v, where) => {
	if (Array.isArray(v)) return v.map((x) => deepAssets(x, where));
	if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepAssets(x, where)]));
	return asset(v, where);
};
brand.logo = brand.logo ? asset(brand.logo, 'brand.logo') : null;
brand.background = brand.background ? asset(brand.background, 'brand.background') : null;
const musicIn = script.music === undefined ? base.music : script.music;
const music = musicIn ? {src: asset(typeof musicIn === 'string' ? musicIn : musicIn.file, 'music'), volume: musicIn.volume ?? 0.08} : null;

// ---------- 3. parse the narration markup ----------
// *highlight*  {1} cue  | caption break  [shown](spoken)
const spokenFor = (word) => {
	const core = word.replace(/^["“'(]+/, '').replace(/[.,!?;:"”'’)]+$/, '');
	const pron = pronounce[core] ?? pronounce[core.toLowerCase()];
	if (pron != null) return word.replace(core, pron);
	const money = core.match(/^₹([\d,]+(?:\.\d+)?)$/);
	if (money) return word.replace(core, `${money[1].replace(/,/g, '')} rupees`);
	return word;
};

const parseSay = (say) => {
	const links = [];
	const text = String(say || '').replace(/\[([^\]]+)\]\(([^)]*)\)/g, (_, shown, spoken) => {
		links.push({shown, spoken});
		return `\u0001${links.length - 1}\u0002`;
	});
	const words = [];
	const groups = [];
	const cues = {};
	const breaks = new Set();
	let on = false;
	let span = 0; // id of the current *highlight*, so a caption card never splits one
	let pendingCues = [];
	let pendingBreak = false;
	for (const tok of text.split(/\s+/).filter(Boolean)) {
		const cueMatch = tok.match(/^\{(\d+)\}$/);
		if (cueMatch) {
			pendingCues.push(cueMatch[1]);
			continue;
		}
		if (tok === '|') {
			pendingBreak = true;
			continue;
		}
		let w = tok;
		const start = w.startsWith('*');
		if (start) w = w.slice(1);
		const end = /\*[^\w*\u0001\u0002]*$/.test(w);
		if (end) w = w.replace(/\*([^\w*\u0001\u0002]*)$/, '$1');
		const hl = on || start;
		if (start) span += 1;
		if (start && !end) on = true;
		if (end) on = false;
		const lm = w.match(/^(.*?)\u0001(\d+)\u0002(.*)$/);
		let caps;
		let spoken;
		if (lm) {
			const link = links[Number(lm[2])];
			caps = link.shown.split(/\s+/).filter(Boolean).map((c) => ({text: c.replace(/\*/g, ''), hl: hl || c.includes('*')}));
			caps[0].text = lm[1] + caps[0].text;
			caps[caps.length - 1].text += lm[3];
			spoken = link.spoken ? `${link.spoken}${lm[3]}` : '';
		} else {
			caps = [{text: w, hl}];
			spoken = spokenFor(w);
		}
		const g = groups.length;
		groups.push({spoken: spoken.split(/\s+/).filter(Boolean), caps: []});
		for (const c of caps) {
			if (pendingBreak) {
				breaks.add(words.length);
				pendingBreak = false;
			}
			groups[g].caps.push(words.length);
			words.push({...c, g, span: c.hl ? span : 0});
		}
		for (const c of pendingCues) cues[c] = g;
		pendingCues = [];
	}
	for (const c of pendingCues) cues[c] = 'end';
	const spokenWords = groups.flatMap((g) => g.spoken);
	return {words, groups, cues, breaks, spokenWords, spokenText: spokenWords.join(' ')};
};

// ---------- 4. voice ----------
// Engines: edge (Microsoft neural voices, online, best free Hindi), kokoro (offline English),
// recorded (your own clips), none (silent). Every engine's audio then goes through the same
// voice chain (fx: 'crisp' = EQ for clarity + compression + loudness levelling) unless fx: 'none'.
const TTS_PY = process.env.REEL_TTS_PYTHON || join(ROOT, '.venv-tts/bin/python');
const CACHE = join(ROOT, '.cache/voice');
mkdirSync(CACHE, {recursive: true});
const FX = {
	crisp: 'highpass=f=80,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3800:t=q:w=1.3:g=3,equalizer=f=9500:t=q:w=1:g=2,acompressor=threshold=0.1:ratio=3:attack=5:release=90:makeup=2',
	// For voices that are already clear and bright (Gemini): no treble boost, soften the s-sounds, gentle compression.
	natural: 'highpass=f=70,equalizer=f=6500:t=q:w=1.2:g=-2,deesser=i=0.25:m=0.5:f=0.5,acompressor=threshold=0.125:ratio=2.5:attack=8:release=120:makeup=1',
	none: 'anull',
};
const ffmpegBin = () => {
	if (process.env.REEL_FFMPEG) return process.env.REEL_FFMPEG;
	const lib = join(ROOT, '.venv-tts/lib');
	for (const py of existsSync(lib) ? readdirSync(lib) : []) {
		const dir = join(lib, py, 'site-packages/imageio_ffmpeg/binaries');
		const f = existsSync(dir) && readdirSync(dir).find((x) => x.startsWith('ffmpeg'));
		if (f) return join(dir, f);
	}
	return null;
};

// Reads a 16-bit WAV, levels it to `targetDb` RMS (speech parts only) without peaks above `peakDb`. Returns seconds.
// Active-speech RMS of a 16-bit WAV in dBFS (quiet gaps are ignored).
const speechRmsDb = (file) => {
	const buf = readFileSync(file);
	let off = 12;
	let dataOff = -1;
	let dataLen = 0;
	let byteRate = 0;
	while (off + 8 <= buf.length) {
		const tag = buf.toString('ascii', off, off + 4);
		const size = buf.readUInt32LE(off + 4);
		if (tag === 'fmt ') byteRate = buf.readUInt32LE(off + 16);
		if (tag === 'data') {
			dataOff = off + 8;
			dataLen = Math.min(size, buf.length - dataOff);
			break;
		}
		off += 8 + size + (size % 2);
	}
	if (dataOff < 0 || !byteRate) fail(`${file} is not a readable WAV`);
	const n = Math.floor(dataLen / 2);
	let pow = 0;
	let count = 0;
	let peak = 1e-9;
	for (let i = 0; i < n; i += 960) {
		const m = Math.min(960, n - i);
		let s = 0;
		for (let j = 0; j < m; j++) {
			const v = buf.readInt16LE(dataOff + 2 * (i + j)) / 32768;
			s += v * v;
			peak = Math.max(peak, Math.abs(v));
		}
		if (Math.sqrt(s / m) > 0.004) {
			pow += s / m;
			count++;
		}
	}
	return count ? 10 * Math.log10(pow / count) : null;
};

// Words that belong with the word before them; a caption card should not start with one (Hinglish + a few English).
const GLUE = new Set('ka ki ke ko se mein me par pe liye tak wala wali wale hai hain ho hoga hogi tha thi the kar karo karna karte kiya do lo dena lena diya raha rahe rahi sakte sakta jaata jaati jaate gaya gayi gaye ji bhi hi nahi of'.split(' '));

// Words that belong with the word after them; a caption card should not end with one.
const LEAD = new Set('is us ye wo ek apni apna apne aapke aapki aapka hamare hamari mera meri tumhara har koi kuch sabse bahut the a an your my our'.split(' '));

const cleanSpeak = (s) => String(s).replace(/\{\d+\}|\s\|\s|\*/g, ' ').replace(/\s+/g, ' ').trim();

const scenes = scenesIn.map((s, i) => {
	const show = s.show ? {...s.show} : Object.fromEntries(Object.entries(s).filter(([k]) => !CONTROL.has(k)));
	if (!show.type) fail(`Scene ${i + 1} has no type.`);
	if (!known.has(show.type)) fail(`Scene ${i + 1}: unknown type "${show.type}". Known: ${[...known].join(', ')}`);
	// `speak` = what the voice says (e.g. Devanagari); `say` = the captions (e.g. Roman Hinglish) + cues.
	const parsed = parseSay(s.say ?? s.speak ?? '');
	const speak = s.speak != null ? cleanSpeak(s.speak) : null;
	if (speak) {
		// "ई_आर_पी" = three spoken words timed as one caption word ("ERP").
		const units = speak.split(' ').filter(Boolean).map((t) => t.split('_').filter(Boolean));
		parsed.spokenUnits = units.map((u) => u.length || 1);
		parsed.spokenWords = units.flat();
		parsed.spokenText = parsed.spokenWords.join(' ');
	}
	return {i, src: s, show: deepAssets(show, `scene ${i + 1}`), parsed, speakMode: !!speak, voice: fixVoice({...voiceCfg, ...(s.voice || {})})};
});

const findRecording = (scene) => {
	if (scene.src.voiceFile) return [join(reelDir, scene.src.voiceFile), join(ROOT, scene.src.voiceFile), scene.src.voiceFile].find((f) => existsSync(f)) || null;
	const dir = join(reelDir, 'voice');
	if (!existsSync(dir)) return null;
	const names = [String(scene.i + 1).padStart(2, '0'), scene.src.id].filter(Boolean);
	const file = readdirSync(dir).find((f) => names.includes(f.replace(/\.[^.]+$/, '')) && AUDIO_IN.includes(extname(f).toLowerCase()));
	return file ? join(dir, file) : null;
};

const pyJobs = [];
const edgeJobs = [];
const gemGroups = new Map();
const missing = [];
// Where a scene's voice lives; returns true when it still has to be voiced.
const setVoiceFiles = (scene, v, key, raw) => {
	const fx = v.fx || (v.engine === 'gemini' ? 'natural' : 'crisp');
	if (!FX[fx]) fail(`Unknown voice fx "${fx}" (use crisp, natural or none).`);
	scene.raw = raw;
	scene.wordsFile = join(CACHE, `${key}.words.json`);
	scene.level = v.level ?? -14.5; // speech RMS in dBFS; -14.5 ≈ -15 LUFS
	scene.audio = `reels/${id}/voice/${key}-${fx}${scene.level}.wav`;
	scene.fxChain = (v.engine === 'recorded' && fx !== 'none' ? 'afftdn=nf=-25,' : '') + FX[fx];
	return !existsSync(scene.wordsFile) || !existsSync(scene.raw);
};
for (const scene of scenes) {
	const {spokenText, spokenWords} = scene.parsed;
	const v = scene.voice;
	if (!spokenText || v.engine === 'none') continue;
	let key;
	const job = {id: String(scene.i), words: spokenWords, text: spokenText, lang: v.lang};
	if (v.engine === 'kokoro') {
		key = sha(`kokoro|${v.name}|${v.speed}|${spokenText}`);
		Object.assign(job, {mode: 'kokoro', voice: v.name, speed: v.speed, out: join(CACHE, `${key}.raw.wav`)});
	} else if (v.engine === 'edge') {
		if (v.lang === 'hi' && !scene.speakMode && /[a-z]{3}/i.test(spokenText)) console.warn(`  ! scene ${scene.i + 1}: no \`speak\` line - the Hindi voice will read the Roman text, which sounds less clear.`);
		key = sha(`edge|${v.name}|${v.rate}|${v.pitch}|${spokenText}`);
		Object.assign(job, {voice: v.name, rate: v.rate || '+0%', pitch: v.pitch || '+0Hz', out: join(CACHE, `${key}.raw.mp3`)});
	} else if (v.engine === 'gemini') {
		// Voiced later as one take per reel (see below).
		const g = `${v.model}|${v.name}|${v.style}|${v.lang}`;
		if (!gemGroups.has(g)) gemGroups.set(g, {v, items: []});
		gemGroups.get(g).items.push({scene, job});
		continue;
	} else if (v.engine === 'recorded') {
		const file = findRecording(scene);
		if (!file) {
			missing.push(scene);
			continue;
		}
		const st = statSync(file);
		key = sha(`file|${file}|${st.mtimeMs}|${st.size}|${spokenText}`);
		Object.assign(job, {mode: 'file', src: file, out: join(CACHE, `${key}.raw.wav`)});
	} else fail(`Unknown voice engine "${v.engine}" (use gemini, edge, kokoro, recorded or none).`);
	if (setVoiceFiles(scene, v, key, job.out)) (v.engine === 'edge' ? edgeJobs : pyJobs).push(job);
}
const gemJobs = [];
for (const {v, items} of gemGroups.values()) {
	// One take per reel: changing any line re-voices the whole reel (one request).
	const take = sha(`gemini|${v.model}|${v.name}|${v.style}|${items.map((x) => x.job.text).join('\n')}`);
	let stale = false;
	for (const {scene} of items) if (setVoiceFiles(scene, v, `${take}-${scene.i}`, join(CACHE, `${take}-${scene.i}.raw.wav`))) stale = true;
	if (stale)
		gemJobs.push({
			id: `g${gemJobs.length}`,
			voice: v.name,
			model: v.model,
			style: v.style,
			lang: v.lang,
			take: join(CACHE, `${take}.take.wav`),
			scenes: items.map(({scene, job}) => ({id: job.id, text: job.text, words: job.words, out: scene.raw})),
		});
}

if (missing.length) {
	const sheet = missing.map((s) => `${String(s.i + 1).padStart(2, '0')}  ${s.src.speak ? cleanSpeak(s.src.speak).replace(/_/g, ' ') : s.parsed.words.map((w) => w.text).join(' ')}`).join('\n');
	mkdirSync(join(ROOT, 'out'), {recursive: true});
	writeFileSync(join(ROOT, 'out', `${id}-recording-sheet.txt`), `${sheet}\n`);
	fail(`Recorded voice is missing for ${missing.length} scene(s). Record each line and save it as ${join(reelDir, 'voice')}/NN.m4a (or .wav/.mp3/.ogg):\n\n${sheet}\n\n(This list is also in out/${id}-recording-sheet.txt)`);
}

const runVoice = (python, scriptFile, jobs, label, total = jobs.length) =>
	new Promise((ok, no) => {
		if (!existsSync(python)) return no(new Error(`Python for ${label} not found at ${python}`));
		console.log(`Voicing ${total} line(s) with ${label}...`);
		const child = spawn(python, ['-I', scriptFile], {stdio: ['pipe', 'pipe', 'pipe']});
		let buf = '';
		let errors = '';
		let done = 0;
		child.stdout.on('data', (d) => {
			buf += d;
			let nl;
			while ((nl = buf.indexOf('\n')) >= 0) {
				const line = buf.slice(0, nl);
				buf = buf.slice(nl + 1);
				if (!line.trim()) continue;
				const res = JSON.parse(line);
				writeFileSync(scenes[Number(res.id)].wordsFile, JSON.stringify({words: res.words, ...(res.heard ? {heard: res.heard} : {})}));
				process.stdout.write(`\r  ${++done}/${total}`);
			}
		});
		child.stderr.on('data', (d) => {
			for (const l of String(d).split('\n')) {
				if (l.trim().startsWith('note:')) process.stdout.write(`\n  ! ${l.trim().slice(6)}\n`);
				else if (l.trim() && !l.includes('voiced:') && !/warn/i.test(l)) errors += `${l}\n`;
			}
		});
		child.on('close', (code) => (code === 0 ? (process.stdout.write('\n'), ok()) : no(new Error(errors.trim().split('\n').slice(-6).join('\n')))));
		child.stdin.end(JSON.stringify(jobs));
	});

try {
	if (edgeJobs.length) await runVoice(TTS_PY, join(ROOT, 'scripts/edge_voice.py'), edgeJobs, `${voiceCfg.name || 'edge'} (online)`);
	if (pyJobs.length) await runVoice(PYTHON, join(ROOT, 'scripts/voice.py'), pyJobs, 'Kokoro / recorded + Whisper timing');
	for (const g of gemJobs) await runVoice(PYTHON, join(ROOT, 'scripts/gemini_voice.py'), [g], `Gemini ${g.voice} (online, one take) + Whisper timing`, g.scenes.length);
} catch (e) {
	fail(`Voice step failed:\n${e.message}`);
}

// Voice chain: raw -> 48 kHz mono WAV with clarity EQ + compression, then levelled.
const FFMPEG = ffmpegBin();
for (const scene of scenes) {
	if (!scene.audio) continue;
	const final = join(publicDir, scene.audio);
	if (!existsSync(final)) {
		if (!FFMPEG) fail('No full ffmpeg found. Run: .venv-tts/bin/pip install imageio-ffmpeg');
		// Pass 1: EQ + compression. Pass 2: bring the speech to reel loudness (~-15 LUFS, like the
		// reference reels) with a limiter so peaks never clip.
		const tmp = `${final}.tmp.wav`;
		const ff = (args) => {
			const r = spawnSync(FFMPEG, ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
			if (r.status !== 0) fail(`ffmpeg failed on scene ${scene.i + 1}: ${String(r.stderr).slice(0, 400)}`);
		};
		ff(['-i', scene.raw, '-af', scene.fxChain, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', tmp]);
		const rms = speechRmsDb(tmp);
		const gain = rms == null ? 0 : Math.max(-20, Math.min(30, scene.level - rms));
		ff(['-i', tmp, '-af', `volume=${gain.toFixed(2)}dB,alimiter=limit=0.89:attack=3:release=60:level=0`, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', final]);
		rmSync(tmp, {force: true});
	}
	scene.seconds = levelWavSeconds(final);
	let times = JSON.parse(readFileSync(scene.wordsFile, 'utf8')).words;
	const units = scene.parsed.spokenUnits;
	if (units && times.length) {
		let k = 0;
		times = units.map((n) => {
			const a = times[Math.min(times.length - 1, k)];
			const b = times[Math.min(times.length - 1, k + n - 1)];
			k += n;
			return [a[0], b[1]];
		});
	}
	scene.spokenTimes = times;
}
// Drop voice files of lines that changed (they live in public/, which the renderer copies).
{
	const dir = join(publicDir, 'reels', id, 'voice');
	const keep = new Set(scenes.filter((x) => x.audio).map((x) => basename(x.audio)));
	if (existsSync(dir)) for (const f of readdirSync(dir)) if (!keep.has(f)) rmSync(join(dir, f), {force: true});
}

function levelWavSeconds(file) {
	const buf = readFileSync(file);
	let off = 12;
	let byteRate = 0;
	while (off + 8 <= buf.length) {
		const tag = buf.toString('ascii', off, off + 4);
		const size = buf.readUInt32LE(off + 4);
		if (tag === 'fmt ') byteRate = buf.readUInt32LE(off + 16);
		if (tag === 'data') return Math.min(size, buf.length - off - 8) / byteRate;
		off += 8 + size + (size % 2);
	}
	return 0;
}

// ---------- 5. timeline ----------
// Some scenes need time to be read or typed even when the spoken line is short.
const minSeconds = (show) => {
	const words = (s) => String(s || '').split(/\s+/).filter(Boolean).length;
	if (show.type === 'testimonial') return 1.4 + words(show.quote) * 0.22;
	if (show.type === 'code') return 1.6 + String(show.code || '').length / 75;
	if (show.type === 'terminal') return 1.4 + (show.lines || []).join('').length / 70;
	if (show.type === 'checklist' || show.type === 'steps') return 1.2 + (show.items || show.steps || []).length * 0.7;
	return 0;
};
const outScenes = [];
const chunks = [];
let at = 0;
for (const scene of scenes) {
	const {words, groups, cues, breaks} = scene.parsed;
	let seconds = 0;
	let spokenTimes = [];
	if (scene.audio) {
		seconds = scene.seconds;
		spokenTimes = scene.spokenTimes;
	} else if (words.length) {
		seconds = scene.src.seconds ?? Math.max(1.6, words.length * 0.36);
		const n = scene.parsed.spokenUnits?.length ?? scene.parsed.spokenWords.length;
		const step = seconds / n;
		spokenTimes = Array.from({length: n}, (_, k) => [k * step, (k + 1) * step]);
	}
	const last = scene.i === scenes.length - 1;
	const lead = timing.lead;
	let duration = frames(lead + seconds + timing.tail + (scene.src.hold || 0) + (last ? timing.end : 0));
	duration = Math.max(duration, frames(scene.src.seconds || 0), frames(minSeconds(scene.show)), frames(1));

	// When each caption word starts (seconds into the line).
	let capStart;
	if (scene.speakMode || !scene.audio) {
		// Captions and speech are different texts (Roman captions, Devanagari speech): map by position.
		const nS = spokenTimes.length;
		const nC = words.length;
		if (scene.speakMode && nS && nS !== nC) console.warn(`  ! scene ${scene.i + 1}: ${nC} caption words vs ${nS} spoken words - caption timing is approximate. Same word count = exact sync.`);
		capStart = words.map((_, k) => (nS ? spokenTimes[nS === nC ? k : Math.min(nS - 1, Math.floor((k * nS) / Math.max(1, nC)))][0] : 0));
	} else {
		let k = 0;
		let prevEnd = 0;
		const gt = groups.map((g) => {
			const ts = spokenTimes.slice(k, k + g.spoken.length);
			k += g.spoken.length;
			const t0 = ts.length ? ts[0][0] : prevEnd;
			const t1 = ts.length ? ts[ts.length - 1][1] : prevEnd;
			prevEnd = t1;
			return [t0, t1];
		});
		capStart = words.map((w, i) => {
			const g = groups[w.g];
			const idx = g.caps.indexOf(i);
			const [t0, t1] = gt[w.g];
			return t0 + ((t1 - t0) * idx) / Math.max(1, g.caps.length);
		});
	}
	for (let k = 1; k < capStart.length; k++) capStart[k] = Math.max(capStart[k], capStart[k - 1]);
	const wordAt = capStart.map((t) => at + frames(lead + t));
	const cueFrames = Object.fromEntries(
		Object.entries(cues).map(([n, g]) => [n, g === 'end' ? frames(lead + seconds) : frames(lead + (capStart[groups[g].caps[0]] ?? seconds))]),
	);

	// Caption chunks. A chunk starts exactly when its first word is spoken, so the previous one stays
	// on screen until then (no empty frames between chunks).
	// Split into phrases at | breaks, sentence ends and commas, then share each phrase evenly over as
	// few cards as fit (maxWords / maxChars), never cutting inside a *highlight*.
	const phrases = [];
	words.forEach((w, i) => {
		const prev = words[i - 1];
		const cur = phrases[phrases.length - 1];
		if (!cur || breaks.has(i) || /[.!?।,;:—]["”']?$/.test(prev.text)) phrases.push([i]);
		else cur.push(i);
	});
	for (const ph of phrases) {
		const n = ph.length;
		const chars = (j, k) => ph.slice(j, k).reduce((sum, x) => sum + words[x].text.length + 1, -1);
		const splitsSpan = (k) => k > 0 && k < n && words[ph[k]].span && words[ph[k]].span === words[ph[k - 1]].span;
		const bare = (x) => words[x].text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
		const glued = (k) => k > 0 && k < n && (GLUE.has(bare(ph[k])) || LEAD.has(bare(ph[k - 1])));
		const plan = (strict) => {
			const best = [{cost: 0, cuts: []}];
			for (let k = 1; k <= n; k++) {
				best[k] = null;
				if (strict && splitsSpan(k)) continue;
				for (let j = k - 1; j >= 0; j--) {
					const count = k - j;
					const c = chars(j, k);
					if (count > 1 && (count > captionCfg.maxWords + 1 || c > captionCfg.maxChars)) break;
					if (!best[j] || (strict && splitsSpan(j))) continue;
					// fewest cards, then even lengths; avoid one-word cards, an extra word, and starting a card with ke/ka/hai...
					const cost = best[j].cost + 1000 + 0.5 * c * c + (count === 1 && n > 1 ? 400 : 0) + (count > captionCfg.maxWords ? 700 : 0) + (glued(j) ? 250 : 0);
					if (!best[k] || cost < best[k].cost) best[k] = {cost, cuts: [...best[j].cuts, j]};
				}
			}
			return best[n];
		};
		const cuts = (plan(true) || plan(false)).cuts;
		cuts.forEach((j, c) => {
			const end = c + 1 < cuts.length ? cuts[c + 1] : n;
			const idx = ph.slice(j, end);
			chunks.push({from: wordAt[idx[0]], to: 0, words: idx.map((x) => ({text: words[x].text, hl: words[x].hl, at: wordAt[x]}))});
		});
	}

	outScenes.push({index: scene.i, type: scene.show.type, show: scene.show, from: at, duration, audio: scene.audio || null, audioFrom: frames(lead), speechEnd: frames(lead + seconds), cues: cueFrames});
	at += duration;
}
const total = at;
chunks.forEach((c, i) => {
	const lastWord = c.words[c.words.length - 1].at;
	const next = chunks[i + 1];
	const linger = lastWord + frames(1.0);
	c.to = next && next.from - lastWord < frames(1.4) ? next.from : Math.min(next ? next.from : total, linger);
	if (c.to <= c.from) c.to = c.from + 1;
});

const reel = {id, title: script.title || slug, fps: FPS, width, height, durationInFrames: total, format, look, brand, scenes: outScenes, chunks, music};
const genFile = join(ROOT, 'src/reels.generated.json');
const gen = existsSync(genFile) ? JSON.parse(readFileSync(genFile, 'utf8')) : {reels: {}};
gen.reels[id] = reel;
writeFileSync(genFile, `${JSON.stringify(gen, null, '\t')}\n`);
console.log(`${id}: ${outScenes.length} scenes, ${(total / FPS).toFixed(1)}s, ${format} ${width}x${height}, look "${look.name}"`);

// ---------- 6. render ----------
if (flag('no-render')) process.exit(0);
if (flag('studio')) {
	const r = spawnSync(join(ROOT, 'node_modules/.bin/remotion'), ['studio', 'src/index.ts'], {cwd: ROOT, stdio: 'inherit'});
	process.exit(r.status ?? 0);
}
const {bundle} = await import('@remotion/bundler');
const {renderMedia, renderStill, selectComposition} = await import('@remotion/renderer');
process.stdout.write('Bundling... ');
const serveUrl = await bundle({entryPoint: join(ROOT, 'src/index.ts'), publicDir, rootDir: ROOT});
console.log('done');
const composition = await selectComposition({serveUrl, id, inputProps: {}});

if (flag('stills')) {
	const want = flagValue('stills').split(',').filter(Boolean).map(Number);
	const dir = join(ROOT, 'out/stills', id);
	mkdirSync(dir, {recursive: true});
	for (const s of outScenes) {
		if (want.length && !want.includes(s.index + 1)) continue;
		const frame = s.from + Math.max(0, s.duration - (s.index === outScenes.length - 1 ? 2 : 10)); // final state, before the exit
		const output = join(dir, `${String(s.index + 1).padStart(2, '0')}-${s.type}.png`);
		await renderStill({composition, serveUrl, frame, output, imageFormat: 'png', scale: format === 'reel' ? 0.5 : 0.6});
		console.log(`  ${output}`);
	}
	process.exit(0);
}

const output = flagValue('out') ? resolve(process.env.INIT_CWD || process.cwd(), flagValue('out')) : join(ROOT, 'out', `${id}.mp4`);
mkdirSync(dirname(output), {recursive: true});
const started = Date.now();
let last = -1;
await renderMedia({
	composition,
	serveUrl,
	codec: 'h264',
	crf: flag('draft') ? 28 : 18,
	scale: flag('draft') ? 0.5 : 1,
	audioBitrate: '192k',
	pixelFormat: 'yuv420p',
	colorSpace: 'bt709',
	outputLocation: output,
	concurrency: Number(process.env.CONCURRENCY || 4),
	onProgress: ({progress}) => {
		const pct = Math.floor(progress * 100);
		if (pct >= last + 5) process.stdout.write(`\r  rendering ${(last = pct)}%`);
	},
});
console.log(`\r  saved ${output} (${((Date.now() - started) / 1000).toFixed(0)}s)`);
