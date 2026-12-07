// Defaults for every video. A reel's own reel.mjs can override any of these keys.
export default {
	brand: {
		name: 'Your Brand', // header pill + logo initials when there is no logo
		handle: '@your_handle', // shown on follow / comment / social scenes
		series: 'Awesome Repos', // header pill: "NAME · SERIES · DAY N"
		logo: null, // e.g. 'brand/logo.png' (put the file in public/brand/)
		// accent: '#2563eb',   // leave unset to use the look's colour
		// accent2: '#4f46e5',
	},

	look: 'clean', // clean (light, top caption card) | glow (dark neon, bold captions, 3D tilt) | bold (colour mesh, marketing)
	format: 'reel', // reel 1080x1920 | square 1080x1080 | landscape 1920x1080

	// Voice:
	//   gemini   = Google Gemini TTS: the most natural Hindi here, directed by `style`. Needs GEMINI_API_KEY in .env.
	//              {engine: 'gemini', name: 'Puck', lang: 'hi'}  - the whole reel is voiced as one take.
	//   edge     = Microsoft neural voices (free, online). Hindi: hi-IN-MadhurNeural (male, default) or
	//              hi-IN-SwaraNeural (female). Give each scene a Devanagari `speak` line (see GUIDE.md).
	//   kokoro   = free offline voice, English only: {engine: 'kokoro', name: 'af_heart', speed: 1.08, lang: 'en'}
	//   recorded = your own recordings in reels/<name>/voice/01.m4a, 02.m4a ...
	//   none     = silent, captions only.
	// rate/pitch tuned to the energetic reel narrators (~3.3 words/s, brighter pitch). fx 'crisp' = EQ + compression + levelling.
	// Default: Gemini (key in .env). Without a key the build falls back to edge Madhur automatically.
	voice: {engine: 'gemini', name: 'Puck', lang: 'hi'},

	captions: {maxChars: 26}, // maxWords comes from the look (4 clean, 3 glow/bold)
	sfx: true, // whoosh / pop / click / ding sound effects
	music: null, // e.g. {file: 'music/track.mp3', volume: 0.08} (use royalty-free music you are allowed to use)

	// Words the voice says wrong -> how to say them. Captions keep the written form.
	pronounce: {
		ERPNext: 'E R P Next',
		GitHub: 'Git Hub',
		UPI: 'U P I',
		API: 'A P I',
		APIs: 'A P Is',
		GST: 'G S T',
		CLI: 'C L I',
		SaaS: 'sass',
		MariaDB: 'Maria D B',
		repo: 'reppo',
	},
};
