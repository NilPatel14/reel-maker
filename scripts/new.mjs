// Start a new video:  npm run new -- my-video [--look=glow|clean|bold] [--format=reel|square|landscape]
import {existsSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const name = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
if (!name) {
	console.error('Usage: npm run new -- <name> [--look=clean|glow|bold] [--format=reel|square|landscape]');
	process.exit(1);
}
const dir = join(ROOT, 'reels', name);
if (existsSync(join(dir, 'reel.mjs'))) {
	console.error(`${dir}/reel.mjs already exists.`);
	process.exit(1);
}
mkdirSync(dir, {recursive: true});
writeFileSync(
	join(dir, 'reel.mjs'),
	`// ${name} - see GUIDE.md for every scene type and field.
// Check:  node scripts/build.mjs ${name} --stills     Render:  node scripts/build.mjs ${name}
export default {
	title: '${name}',
	look: '${opt('look', 'clean')}',
	format: '${opt('format', 'reel')}',
	// day: 1,
	// Voice: Hindi male (brand default). Others:
	//   voice: {name: 'hi-IN-SwaraNeural', rate: '+15%', pitch: '+0Hz'},          // Hindi female
	//   voice: {engine: 'kokoro', name: 'af_heart', speed: 1.08, lang: 'en'},     // English (offline), no speak lines
	//   voice: {engine: 'recorded'},                                              // your own clips: reels/${name}/voice/01.m4a ...
	// say   = captions in Roman Hinglish (*highlight*, {n} cues, | new card)
	// speak = the same words in Devanagari for the voice. Same word count = exact caption sync.
	//         Join words with _ when one caption word is several spoken ones: ERP -> ई_आर_पी

	scenes: [
		{
			say: 'Ye kaam abhi bhi *mushkil* tareeke se kar rahe ho?',
			speak: 'ये काम अभी भी मुश्किल तरीके से कर रहे हो?',
			type: 'hook',
			icon: 'flame',
			title: 'Abhi bhi *mushkil* tareeka?',
		},
		{
			say: 'Isme milta hai: {1} pehla, {2} doosra, {3} aur teesra.',
			speak: 'इसमें मिलता है: पहला, दूसरा, और तीसरा।',
			type: 'checklist',
			title: 'Kya milta hai',
			items: ['Point one', 'Point two', 'Point three'],
		},
		{
			say: 'Aise aur videos ke liye {1} follow karo.',
			speak: 'ऐसे और वीडियोज़ के लिए फॉलो करो।',
			type: 'follow',
			note: 'Link bio mein',
		},
	],
};
`,
);
console.log(`Created ${join(dir, 'reel.mjs')}`);
