// Example: dev-tool explainer in the "glow" look (dark neon, bold captions, 3D tilt, progress bar),
// Hindi voice, like the hitesh__ai reel.  node scripts/build.mjs frappe-glow
// `say` = Roman Hinglish captions; `speak` = same words in Devanagari for the voice (same word count).
export default {
	title: 'Frappe Framework - one DocType, three things',
	look: 'glow',
	// voice: brand default (Hindi, hi-IN-MadhurNeural)

	scenes: [
		{
			say: 'Abhi bhi haath se {1} *CRUD*, admin panel aur *APIs* likh rahe ho? {2} Ek faster tareeka hai.',
			speak: 'अभी भी हाथ से क्रड, एडमिन पैनल और ए_पी_आईज़ लिख रहे हो? एक फ़ास्टर तरीका है।',
			type: 'replace',
			label: 'Slow tareeka',
			old: ['CRUD code', 'Admin UI', 'REST API'],
			new: {name: 'Frappe', sub: 'open-source full-stack framework', tag: 'FREE'},
		},
		{
			say: 'Ek *DocType* se milta hai {1} database table, {2} admin UI, {3} aur *REST API*.',
			speak: 'एक डॉकटाइप से मिलता है डेटाबेस टेबल, एडमिन यू_आई, और रेस्ट ए_पी_आई।',
			type: 'ring',
			label: 'Aap banao',
			value: '1',
			unit: 'DocType',
			chips: [{text: 'DB table', icon: 'database'}, {text: 'Admin UI', icon: 'settings'}, {text: 'REST API', icon: 'link'}],
		},
		{
			say: 'Kaise? {1} *DocType* banao, {2} fields add karo, {3} *save* dabao, aur API live.',
			speak: 'कैसे? डॉकटाइप बनाओ, फ़ील्ड्स ऐड करो, सेव दबाओ, और ए_पी_आई लाइव।',
			type: 'steps',
			timer: 60,
			timerUnit: 'sec',
			steps: ['DocType banao', 'Fields add karo', 'Save dabao, API live'],
		},
		{
			say: 'Phir kisi bhi frontend se {1} bas ek simple *fetch* call.',
			speak: 'फिर किसी भी फ्रंटएंड से बस एक सिंपल फ़ेच कॉल।',
			type: 'code',
			file: 'app.js',
			highlight: [2],
			code: `// every DocType gets REST endpoints
const res = await fetch("/api/resource/Book", {
  method: "POST",
  headers: {
    "Authorization": "token API_KEY:API_SECRET",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ title: "Atomic Habits" }),
});`,
		},
		{
			say: 'Khud banao to models, screens, endpoints aur roles. {1} Frappe mein *sab kuch ready*.',
			speak: 'ख़ुद बनाओ तो मॉडल्स, स्क्रीन्स, एंडपॉइंट्स और रोल्स। फ्रैपे में सब कुछ रेडी।',
			type: 'compare',
			stack: true,
			left: {label: 'Khud banao', items: ['Models and migrations', 'Admin screens', 'REST endpoints', 'Auth and roles']},
			right: {label: 'Frappe', items: ['One DocType', 'Desk UI built in', 'REST API built in', 'Roles and permissions built in']},
		},
		{
			say: '*Docs ka link* chahiye? {1} Comment karo *FRAPPE*, {2} main bhej dunga.',
			speak: 'डॉक्स का लिंक चाहिए? कमेंट करो फ्रैपे, मैं भेज दूंगा।',
			type: 'comment',
			word: 'FRAPPE',
			linkText: 'All links',
			post: {tag: 'Dev tools', title: 'Frappe Framework', sub: 'Low-code, full-stack, open source', icon: 'code'},
		},
		{
			say: 'Follow karo, {1} aise aur open-source tools ke liye jo *hafton ka kaam* bachate hain.',
			speak: 'फॉलो करो, ऐसे और ओपन_सोर्स टूल्स के लिए जो हफ़्तों का काम बचाते हैं।',
			type: 'social',
			// Sample numbers - put your real ones here.
			posts: 42,
			followers: 1280,
			following: 12,
			bio: ['Open-source tools you should know', 'Dev tips, every day'],
		},
	],
};
