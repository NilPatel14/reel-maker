// Example: product promo in the "bold" marketing look, Hindi female voice.
// SAMPLE ONLY: "Acme Coffee", its numbers and the review are made up to show the scenes.
// Replace them with your real product, real figures and real (permitted) customer quotes before posting.
//   node scripts/build.mjs acme-coffee-promo
//   node scripts/build.mjs acme-coffee-promo --format=square     (feed post / ads)
export default {
	title: 'Acme Cold Brew - launch promo (sample)',
	look: 'bold',
	brand: {name: 'Acme Coffee', handle: '@acme.coffee', accent: '#f97316', accent2: '#7c2d12'},
	voice: {name: 'hi-IN-SwaraNeural', rate: '+15%', pitch: '+0Hz'},

	scenes: [
		{
			say: '*Acme* Cold Brew. {1} Small batch, bada flavour.',
			speak: 'ऐक्मी कोल्ड ब्रू। स्मॉल बैच, बड़ा फ्लेवर।',
			type: 'logo',
			tagline: 'Small batch · Bada flavour',
		},
		{
			say: '*Kadwi*, | paani jaisi iced coffee se pareshan?',
			speak: 'कड़वी, पानी जैसी आइस्ड कॉफ़ी से परेशान?',
			type: 'hook',
			icon: '☕',
			iconTone: 'bad',
			title: 'Iced coffee *kadwi* lagti hai?',
		},
		{
			say: 'Milo *Acme Cold Brew* se. 18 ghante steep ki hui: {1} smooth, {2} low acid, {3} aur *zero* added sugar.',
			speak: 'मिलो ऐक्मी कोल्ड ब्रू से। अठारह घंटे स्टीप की हुई: स्मूद, लो एसिड, और ज़ीरो ऐडेड शुगर।',
			type: 'product',
			icon: '🧋',
			badge: 'New launch',
			name: 'Acme *Cold Brew*',
			tagline: '18 ghante cold steep',
			features: ['Smooth', 'Low acid', 'Zero added sugar'],
			price: '₹199',
			oldPrice: '₹249',
		},
		{
			say: 'Dheere se brew, {1} *hazaaron* ki favourite.',
			speak: 'धीरे से ब्रू, हज़ारों की फ़ेवरेट।',
			type: 'kpis',
			items: [
				{value: 18, suffix: ' hrs', label: 'Cold steeped', icon: 'clock'},
				{value: 12000, suffix: '+', label: 'Bottles sold', icon: 'users', format: 'en-IN'},
			],
		},
		{
			say: 'Suniye hamare customers kya kehte hain.',
			speak: 'सुनिए हमारे कस्टमर्स क्या कहते हैं।',
			type: 'testimonial',
			quote: 'Itni smooth coffee pehle kabhi nahi pi. *No sugar*, phir bhi zabardast taste.',
			name: 'Sample Customer',
			role: 'Bengaluru',
			rating: 5,
		},
		{
			say: 'Seconds mein order karo, {1} *UPI* se pay karo.',
			speak: 'सेकंड्स में ऑर्डर करो, यू_पी_आई से पे करो।',
			type: 'phone',
			screen: 'pay',
			amount: '₹199',
			order: 'ORDER #1024',
			done: 'Order ho gaya',
			doneSub: 'Kal tak delivery',
		},
		{
			say: 'Launch offer: {1} *20% off*, {2} sirf is hafte.',
			speak: 'लॉन्च ऑफ़र: बीस_परसेंट ऑफ़, सिर्फ़ इस हफ़्ते।',
			type: 'offer',
			title: 'Launch offer',
			name: 'Acme Cold Brew · 500 ml',
			oldPrice: 249,
			price: 199,
			off: '20%\nOFF',
			endsIn: 3 * 86400 - 1,
			cta: 'Order karo',
		},
		{
			say: 'Bio ka link tap karo {1} aur apni *pehli bottle* le lo.',
			speak: 'बायो का लिंक टैप करो और अपनी पहली बॉटल ले लो।',
			type: 'cta',
			title: 'Apni *pehli bottle* lo',
			button: 'Order karo',
			done: 'Order ho gaya!',
			contacts: [
				{icon: 'globe', text: 'acmecoffee.example'},
				{icon: 'message', text: 'WhatsApp: +91 90000 00000'},
			],
		},
	],
};
