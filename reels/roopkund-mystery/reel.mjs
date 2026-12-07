// Mystery reel: Roopkund, the "Skeleton Lake" of Uttarakhand. Hindi voice, dark glow look.
// Facts checked (2026-12-07) against: Harney et al., Nature Communications 2019 (DNA of 38 skeletons:
// 23 South Asian ancestry ~800 CE, 14 eastern-Mediterranean ancestry ~1800 CE, 1 Southeast Asian;
// deposited ~1,000 years apart; why the Mediterranean group was there is unknown), National Geographic,
// Max Planck Institute. Lake ~5,000 m (sources: 4,800-5,020 m); skeletons seen by ranger H. K. Madhwal in 1942.
// Skeleton count varies by source (200-800), so the script says "hundreds".
//   node scripts/build.mjs roopkund-mystery --stills     node scripts/build.mjs roopkund-mystery
export default {
	title: 'Roopkund - the Skeleton Lake mystery',
	look: {preset: 'glow', accent: '#22d3ee', accent2: '#0e7490'},
	brand: {series: 'Unsolved'},
	music: {file: 'music/mystery-drone.wav', volume: 0.35}, // made by scripts/make_music.py (ours, no licence needed)
	voice: {
		engine: 'gemini',
		name: 'Charon',
		style: 'Narrate this Hindi script like a gripping Indian mystery storyteller on Instagram: low, intense voice, a slow build, dramatic pauses before each reveal, a hint of suspense. Conversational, not a newsreader.',
		fallback: {rate: '+12%', pitch: '+0Hz'}, // the free Microsoft voice, a little slower and deeper, until GEMINI_API_KEY is set
	},

	scenes: [
		{
			say: 'Himalaya mein ek jheel hai, | jahan *saikdon insaani kankaal* pade hain.',
			speak: 'हिमालय में एक झील है, जहाँ सैकड़ों इंसानी कंकाल पड़े हैं।',
			type: 'hook',
			tag: 'Real mystery',
			tagIcon: 'eye',
			icon: '💀',
			title: 'Skeleton *Lake*',
			sub: 'Saikdon kankaal. Ek jheel.',
		},
		{
			say: 'Roopkund. Uttarakhand mein, {1} kareeb *5,000 meter* ki oonchai par.',
			speak: 'रूपकुंड। उत्तराखंड में, करीब पाँच_हज़ार मीटर की ऊँचाई पर।',
			type: 'stat',
			eyebrow: 'Roopkund, Uttarakhand',
			value: 5000,
			suffix: ' m',
			label: 'oonchai',
			coins: false,
			note: 'Aas-paas koi basti nahi',
			noteTone: 'accent',
		},
		{
			say: '1942 mein ek forest ranger ne {1} jheel mein {2} ye kankaal dekhe.',
			speak: 'उन्नीस_सौ_बयालीस में एक फ़ॉरेस्ट रेंजर ने झील में ये कंकाल देखे।',
			type: 'profile',
			name: 'H. K. Madhwal',
			sub: 'Forest ranger · 1942',
			icon: 'eye',
			chips: [{text: 'Roopkund jheel', icon: 'globe'}, {text: 'Saikdon kankaal', icon: 'warning', tone: 'bad'}],
		},
		{
			say: 'Pehle laga {1} ye *Japani sainik* the. Phir kaha gaya, {2} kisi *raja ka kafila*.',
			speak: 'पहले लगा ये जापानी सैनिक थे। फिर कहा गया, किसी राजा का काफ़िला।',
			type: 'checklist',
			title: 'Kaun the ye log?',
			sub: 'Pehli theories',
			icon: 'eye',
			tone: 'accent',
			items: [
				{title: 'Japani sainik?', sub: '1942, World War 2 ka shaq', icon: 'shield', tone: 'warn'},
				{title: 'Raja ka kafila?', sub: 'Lok-katha: Nanda Devi ki yatra', icon: 'users', tone: 'accent'},
			],
		},
		{
			say: 'Khopdiyon par *upar se chot* ke nishaan the. | Theory: cricket ball jitne *ole*.',
			speak: 'खोपड़ियों पर ऊपर से चोट के निशान थे। थ्योरी: क्रिकेट बॉल जितने ओले।',
			type: 'hook',
			tag: 'Theory',
			tagIcon: 'cloud',
			icon: '🧊',
			title: 'Cricket ball jitne *ole*?',
			sub: 'Khopdiyon par upar se lagi chot',
		},
		{
			say: '2019 mein {1} *DNA test* hua. {2} Zyadatar Bharatiya the, par {3} *14 log* Greece-Crete jaise ilaake ke!',
			speak: 'दो_हज़ार_उन्नीस में डी_एन_ए टेस्ट हुआ। ज़्यादातर भारतीय थे, पर चौदह लोग ग्रीस_क्रीट जैसे इलाके के!',
			type: 'kpis',
			title: '2019 · DNA test',
			items: [
				{value: 38, label: 'Kankaal jaanche', icon: 'eye'},
				{value: 23, label: 'Bharatiya mool', icon: 'users', tone: 'good'},
				{value: 14, label: 'Mediterranean mool', icon: 'globe', tone: 'warn'},
			],
		},
		{
			say: 'Aur sabse ajeeb baat? Ye sab *ek saath nahi* mare. {1} Dono groups mein *1000 saal* ka fark hai.',
			speak: 'और सबसे अजीब बात? ये सब एक साथ नहीं मरे। दोनों ग्रुप्स में हज़ार साल का फ़र्क है।',
			type: 'compare',
			stack: true,
			left: {label: 'Bharatiya group', value: '~800 CE', items: ['23 log', 'Sabse purane'], tone: 'good', icon: 'clock'},
			right: {label: 'Mediterranean group', value: '~1800 CE', items: ['14 log', 'Kareeb 1000 saal baad'], tone: 'warn', icon: 'clock'},
			vs: '?',
		},
		{
			say: 'Mediterranean ke log | Himalaya mein *kya kar rahe the*? Aaj tak koi nahi jaanta.',
			speak: 'मेडिटेरेनियन के लोग हिमालय में क्या कर रहे थे? आज तक कोई नहीं जानता।',
			type: 'hook',
			tag: 'Unsolved',
			tagIcon: 'warning',
			tagTone: 'bad',
			icon: '❓',
			title: 'Ye log *yahan* kyun aaye?',
			sub: 'Researchers ke paas bhi jawab nahi',
		},
		{
			say: 'Aapko kya lagta hai? {1} Apni *theory* comment karo.',
			speak: 'आपको क्या लगता है? अपनी थ्योरी कमेंट करो।',
			type: 'comment',
			word: 'Meri theory: ...',
			linkText: 'Comments mein likho',
			post: {tag: 'Unsolved', title: 'Roopkund: Skeleton Lake', sub: 'Uttarakhand · 1942 se rahasya', icon: 'eye'},
		},
		{
			say: 'Aise aur *rahasya* ke liye {1} follow karo.',
			speak: 'ऐसे और रहस्य के लिए फॉलो करो।',
			type: 'follow',
			chips: [{text: 'Real mysteries', icon: 'eye'}, {text: 'India', icon: 'globe'}],
			note: 'Save karo, dost ko bhejo',
		},
	],
};
