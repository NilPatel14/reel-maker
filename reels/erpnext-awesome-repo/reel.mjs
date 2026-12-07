// Example: "Awesome Repos" episode in the clean look, Hindi voice (like the computer__hub reel).
// `say` = Roman Hinglish captions (+ highlights and cues); `speak` = the same words in Devanagari for the voice.
// Same number of words in both = exact caption sync. "ई_आर_पी" counts as one word ("ERP").
// Build:  node scripts/build.mjs erpnext-awesome-repo --stills   (check layout)
//         node scripts/build.mjs erpnext-awesome-repo            (render MP4)
export default {
	title: 'ERPNext - free open-source ERP',
	look: 'clean',
	day: 1,
	// voice: brand default (Hindi, hi-IN-MadhurNeural)

	scenes: [
		{
			say: 'Kya aap abhi bhi ERP ke liye *har user* ka | har saal paisa de rahe ho?',
			speak: 'क्या आप अभी भी ई_आर_पी के लिए हर यूज़र का हर साल पैसा दे रहे हो?',
			type: 'hook',
			tag: 'Paisa bachao',
			icon: 'rupee',
			title: 'ERP ka bill *per user*?',
			sub: 'Ek free, open-source option hai.',
		},
		{
			say: 'Swagat hai *Awesome Repos* mein, {1} aaj day one.',
			speak: 'स्वागत है ऑसम रिपोज़ में, आज डे वन।',
			type: 'day',
		},
		{
			say: '*ERPNext*, {1} *Frappe* ki taraf se. Ek complete business ERP, {2} jo *100% open source* hai.',
			speak: 'ई_आर_पी_नेक्स्ट, फ्रैपे की तरफ़ से। एक कम्प्लीट बिज़नेस ई_आर_पी, जो सौ_परसेंट ओपन सोर्स है।',
			type: 'repo',
			name: 'ERPNext',
			owner: 'Frappe',
			url: 'github.com/frappe/erpnext',
			icon: 'box',
			desc: 'Free, open-source ERP for growing businesses',
			chips: [{text: 'GPL-3.0', icon: 'code'}, {text: 'Python', icon: 'terminal'}, {text: 'Self-hosted', icon: 'server'}],
		},
		{
			say: 'Ek hi app mein {1} *accounting*, {2} *inventory*, {3} *manufacturing*, {4} aur *selling-buying*.',
			speak: 'एक ही ऐप में अकाउंटिंग, इन्वेंटरी, मैन्युफैक्चरिंग, और सेलिंग_बाइंग।',
			type: 'checklist',
			title: 'Ek hi app mein',
			sub: 'poore business ka core',
			icon: 'sparkles',
			tone: 'accent',
			items: [
				{title: 'Accounting', sub: 'invoices, payments, GST-ready ledgers', icon: 'rupee', tone: 'good'},
				{title: 'Inventory', sub: 'warehouses, batches, serial numbers', icon: 'box', tone: 'accent'},
				{title: 'Manufacturing', sub: 'BOMs, work orders, job cards', icon: 'settings', tone: 'warn'},
				{title: 'Selling & Buying', sub: 'quotes, orders, CRM', icon: 'cart', tone: 'accent2'},
			],
		},
		{
			say: 'Paid ERP *har user* ka license leta hai. {1} ERPNext ki license fee? *Zero.*',
			speak: 'पेड ई_आर_पी हर यूज़र का लाइसेंस लेता है। ई_आर_पी_नेक्स्ट की लाइसेंस फीस? ज़ीरो।',
			type: 'compare',
			left: {label: 'Typical paid ERP', value: 'Per user', items: ['Licence per seat', 'Yearly renewals', 'Vendor lock-in']},
			right: {label: 'ERPNext', value: '₹0 licence', items: ['Open source, GPL-3.0', 'No per-user fee', 'Your data, your server']},
		},
		{
			say: 'Setup bas kuch *bench* commands ka kaam hai, aur ye chalta hai *aapke apne* server par.',
			speak: 'सेटअप बस कुछ बेंच कमांड्स का काम है, और ये चलता है आपके अपने सर्वर पर।',
			type: 'terminal',
			badge: 'Kuch commands mein setup',
			lines: ['$ pip install frappe-bench', '$ bench init frappe-bench && cd frappe-bench', '$ bench get-app erpnext', '$ bench new-site shop.local', '$ bench --site shop.local install-app erpnext'],
			typeSpeed: 2.2,
			chips: [{text: 'Python', icon: 'code'}, {text: 'MariaDB', icon: 'database'}],
		},
		{
			say: 'Data aapke paas rehta hai. {1} Beech mein *koi vendor nahi*, {2} aur license cost *zero*.',
			speak: 'डेटा आपके पास रहता है। बीच में कोई वेंडर नहीं, और लाइसेंस कॉस्ट ज़ीरो।',
			type: 'flow',
			badge: 'Self-hosted',
			coin: '',
			nodes: [
				{label: 'Aapki team', icon: 'users'},
				{label: 'Aapka server', icon: 'server', tone: 'good'},
			],
			via: {label: 'Vendor cloud', icon: 'cloud'},
			big: '₹0',
			sub: 'licence fee',
		},
		{
			say: 'Pasand aaya? To GitHub par is repo ko {1} *star* zaroor do.',
			speak: 'पसंद आया? तो गिटहब पर इस रिपो को स्टार ज़रूर दो।',
			type: 'star',
			repo: 'frappe/erpnext',
			desc: 'Free and Open Source Enterprise Resource Planning (ERP)',
			note: 'Open source ko support karo',
		},
		{
			say: 'Aur roz ek *awesome repo* ke liye {1} follow kar lo.',
			speak: 'और रोज़ एक ऑसम रिपो के लिए फॉलो कर लो।',
			type: 'follow',
			chips: [{text: 'Open source', icon: 'code'}, {text: 'Dev tools', icon: 'bolt'}],
			note: 'Link bio mein',
		},
	],
};
