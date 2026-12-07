// Explainer scenes: ring, steps, code, replace, phone, store, social.
import React, {useMemo} from 'react';
import {interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import type {SceneProps} from '../types';
import {Avatar, Badge, Card, Chip, ChipSpec, clamp, Cursor, formatNumber, Icon, lerp, Mono, MONO, Picture, popStyle, Rich, Sfx, tone, useIn, useTheme} from '../ui';

// ---------- ring: big value in a progress ring ("0%", or a countdown "26 SEC") ----------
const RingDial: React.FC<{size: number; fill: number; color: string; children: React.ReactNode}> = ({size, fill, color, children}) => {
	const t = useTheme();
	const r = size / 2 - 18;
	const c = 2 * Math.PI * r;
	return (
		<div style={{width: size, height: size, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
			<svg width={size} height={size} style={{position: 'absolute', inset: 0, transform: 'rotate(-90deg)'}}>
				<circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={t.line} strokeWidth={16} opacity={0.6} />
				<circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={16} strokeLinecap="round" strokeDasharray={`${c * fill} ${c}`} style={{filter: t.glow ? `drop-shadow(0 0 10px ${color})` : undefined}} />
			</svg>
			{children}
		</div>
	);
};

export const Ring: React.FC<SceneProps> = ({show, scene, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const color = tone(t, show.tone || 'accent');
	const count = typeof show.countdown === 'number';
	const progress = interpolate(frame, [scene.audioFrom, scene.duration - 4], [0, 1], clamp);
	const fill = count ? 1 - progress : lerp(frame, 4, 30) * (show.fill ?? 1);
	const value = count ? Math.max(0, Math.round(show.countdown * (1 - progress))) : show.value;
	const p = useIn(0, {damping: 12});
	const chips: ChipSpec[] = show.chips || [];
	const content = (
		<>
			{show.label ? <Mono color={t.sub} size={26} style={{marginBottom: 34, textAlign: 'center'}}>{show.label}</Mono> : null}
			<div style={{display: 'flex', justifyContent: 'center', ...popStyle(p, 0)}}>
				<RingDial size={show.size || 460} fill={fill} color={color}>
					<div style={{fontSize: (show.size || 460) * (String(value).length > 3 ? 0.24 : 0.32), fontWeight: 900, letterSpacing: '-0.04em', color, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>{value}</div>
					{show.unit ? <Mono color={color} size={24} style={{marginTop: 10}}>{show.unit}</Mono> : null}
				</RingDial>
			</div>
			{show.sub ? <div style={{marginTop: 30, fontSize: 36, fontWeight: 700, textAlign: 'center', opacity: lerp(frame, 20, 10)}}><Rich text={show.sub} /></div> : null}
			{chips.length ? (
				<div style={{display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap', marginTop: 34}}>
					{chips.map((c, i) => <Chip key={i} chip={c} p={useIn(cue(i + 1, 0.4 + 0.12 * i))} size={24} defaultTone="accent" />)}
				</div>
			) : null}
		</>
	);
	return show.card === false ? <div>{content}</div> : <Card width={760} pad={56}>{content}</Card>;
};

// ---------- steps: numbered steps that tick off, optional countdown timer ----------
export const Steps: React.FC<SceneProps> = ({show, scene, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const steps: any[] = (show.steps || []).map((s: any) => (typeof s === 'string' ? {title: s} : s));
	const n = steps.length;
	const progress = interpolate(frame, [scene.audioFrom, scene.duration - 4], [0, 1], clamp);
	return (
		<Card width={820} pad={48}>
			{typeof show.timer === 'number' ? (
				<div style={{display: 'flex', justifyContent: 'center', marginBottom: 34}}>
					<RingDial size={250} fill={1 - progress} color={t.accent}>
						<div style={{fontSize: 92, fontWeight: 900, color: t.ink, lineHeight: 1, fontVariantNumeric: 'tabular-nums'}}>{Math.max(0, Math.round(show.timer * (1 - progress)))}</div>
						<Mono color={t.accent} size={18}>{show.timerUnit || 'sec setup'}</Mono>
					</RingDial>
				</div>
			) : null}
			<Mono size={24} color={t.accent} style={{marginBottom: 18}}>{show.title || 'Step by step'}</Mono>
			{steps.map((s, i) => {
				const at = cue(i + 1, n <= 1 ? 0.3 : 0.12 + (0.7 * i) / (n - 1));
				const done = frame >= at;
				const p = useIn(at, {damping: 10});
				return (
					<div key={i} style={{display: 'flex', alignItems: 'center', gap: 24, padding: '22px 26px', marginTop: 16, borderRadius: 22, border: `3px solid ${done ? t.accent : t.line}`, background: done ? `${t.accent}12` : t.soft, opacity: lerp(frame, 4 + i * 4, 8)}}>
						<div style={{width: 52, height: 52, borderRadius: 99, flexShrink: 0, border: `4px solid ${done ? t.accent : t.sub}`, background: done ? t.accent : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							{done ? <div style={{transform: `scale(${p})`}}><Icon name="check" size={32} color={t.glow ? '#111' : '#fff'} stroke={3.6} /></div> : null}
						</div>
						<div style={{flex: 1}}>
							<Mono size={17} color={t.sub} style={{letterSpacing: '0.2em'}}>Step {i + 1}</Mono>
							<div style={{fontSize: 36, fontWeight: 800}}><Rich text={s.title} /></div>
							{s.sub ? <div style={{fontSize: 26, color: t.sub, fontWeight: 600}}>{s.sub}</div> : null}
						</div>
						<Sfx name="pop" at={at} volume={0.3} />
					</div>
				);
			})}
		</Card>
	);
};

// ---------- code: editor that types code with simple syntax colours ----------
const KEYWORDS = /^(const|let|var|function|return|import|from|export|default|def|class|if|else|elif|for|while|await|async|new|try|catch|in|of|true|false|null|None|True|False|self|this)$/;

type Tok = {text: string; color: string};
const tokenize = (code: string): Tok[] => {
	const out: Tok[] = [];
	const re = /(\/\/[^\n]*|#[^\n]*|"[^"\n]*"|'[^'\n]*'|`[^`]*`|<\/?[\w-]+|\/?>|\b\d+(?:\.\d+)?\b|[A-Za-z_][\w-]*|\s+|.)/g;
	let m: RegExpExecArray | null;
	let prev = '';
	while ((m = re.exec(code))) {
		const s = m[0];
		let color = '#e2e8f0';
		if (/^(\/\/|#(?!\w+=))/.test(s) && !/^#[0-9a-f]{3,8}$/i.test(s)) color = '#64748b';
		else if (/^["'`]/.test(s)) color = '#a5e075';
		else if (/^<\/?[\w-]+$|^\/?>$/.test(s)) color = '#f472b6';
		else if (/^\d/.test(s)) color = '#fb923c';
		else if (KEYWORDS.test(s)) color = '#c084fc';
		else if (/^[A-Za-z_][\w-]*$/.test(s) && /^\s*$/.test(prev) === false && prev === '.') color = '#60a5fa';
		else if (/^[\w-]+$/.test(s) && code[m.index + s.length] === '=') color = '#fbbf24';
		else if (/^[A-Za-z_]\w*$/.test(s) && code[m.index + s.length] === '(') color = '#60a5fa';
		out.push({text: s, color});
		prev = s;
	}
	return out;
};

export const Code: React.FC<SceneProps> = ({show, scene, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const code: string = String(show.code || '').replace(/^\n/, '');
	const toks = useMemo(() => tokenize(code), [code]);
	const start = cue(1, 0.04);
	// Finish typing by ~80% of the scene, however short the spoken line is.
	const speed = Math.max(show.typeSpeed || 2.2, code.length / Math.max(20, scene.duration * 0.8 - start));
	const longest = Math.max(...code.split('\n').map((l) => l.length), 1);
	const fontSize = show.fontSize || Math.max(18, Math.min(27, Math.floor(800 / (longest * 0.6 + 1))));
	const shown = show.instant ? code.length : Math.max(0, Math.floor((frame - start) * speed));
	let left = shown;
	const lines: Tok[][] = [[]];
	for (const tk of toks) {
		if (left <= 0) break;
		const piece = tk.text.slice(0, left);
		left -= piece.length;
		const parts = piece.split('\n');
		parts.forEach((part, i) => {
			if (i > 0) lines.push([]);
			if (part) lines[lines.length - 1].push({text: part, color: tk.color});
		});
	}
	const total = code.split('\n').length;
	const hl: number[] = show.highlight || [];
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon || 'code'} tone={show.badgeTone} at={2} />
			<div style={{width: 940, borderRadius: 30, overflow: 'hidden', background: '#0b1022', boxShadow: t.glow ? t.shadow : '0 30px 70px rgba(2,6,23,.45)', border: `2px solid ${t.glow ? t.border : '#1e293b'}`}}>
				<div style={{height: 64, display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', borderBottom: '2px solid #1e293b'}}>
					{['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 18, height: 18, borderRadius: 99, background: c}} />)}
					<div style={{marginLeft: 18, padding: '6px 18px', borderRadius: 10, background: '#151c33', fontFamily: MONO, fontSize: 22, color: '#cbd5e1'}}>{show.file || 'index.js'}</div>
				</div>
				<div style={{padding: '26px 30px 34px', fontFamily: MONO, fontSize, lineHeight: 1.65, minHeight: fontSize * 1.65 * Math.min(total, 16)}}>
					{lines.map((line, i) => (
						<div key={i} style={{display: 'flex', background: hl.includes(i + 1) && shown >= code.length ? `${t.accent}22` : 'transparent', borderRadius: 8, margin: '0 -10px', padding: '0 10px'}}>
							<span style={{width: 48, flexShrink: 0, color: '#475569', textAlign: 'right', marginRight: 26}}>{i + 1}</span>
							<span style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>
								{line.map((tk, k) => <span key={k} style={{color: tk.color}}>{tk.text}</span>)}
								{i === lines.length - 1 && shown < code.length ? <span style={{display: 'inline-block', width: '0.55em', height: '1.1em', background: '#e2e8f0', verticalAlign: 'text-bottom', opacity: Math.floor(frame / 8) % 2 ? 0.25 : 1}} /> : null}
							</span>
						</div>
					))}
				</div>
			</div>
			{show.caption ? <div style={{fontSize: 34, fontWeight: 700, color: t.onBg, opacity: lerp(frame, start + code.length / speed, 10)}}><Rich text={show.caption} /></div> : null}
		</>
	);
};

// ---------- replace: old options crossed out -> the new thing ----------
export const Replace: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const old: string[] = show.old || [];
	const strikeAt = cue(1, 0.2);
	const newAt = cue(2, 0.5);
	const newP = useIn(newAt, {damping: 11});
	const nw = show.new || {};
	return (
		<Card width={820} pad={50} style={{textAlign: 'center'}}>
			{show.label ? <Mono color={t.sub} size={24} style={{marginBottom: 26}}>{show.label}</Mono> : null}
			<div style={{display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap'}}>
				{old.map((o, i) => {
					const s = lerp(frame, strikeAt + i * 6, 10);
					return (
						<div key={i} style={{position: 'relative', padding: '16px 30px', borderRadius: 18, border: `3px solid ${t.line}`, background: t.soft, fontSize: 36, fontWeight: 800, color: s > 0.5 ? t.sub : t.ink, opacity: lerp(frame, 2 + i * 4, 8)}}>
							{o}
							<div style={{position: 'absolute', left: 16, right: 16, top: '50%', height: 6, borderRadius: 9, background: t.bad, transform: `scaleX(${s})`, transformOrigin: 'left'}} />
						</div>
					);
				})}
			</div>
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '24px 0 22px', gap: 0}}>
				<svg width={80} height={90} viewBox="0 0 40 45">
					{[0, 1, 2].map((i) => (
						<path key={i} d={`M8 ${6 + i * 12} L20 ${16 + i * 12} L32 ${6 + i * 12}`} fill="none" stroke={t.accent} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.3 + 0.7 * Math.abs(Math.sin((frame - i * 5) / 9))} />
					))}
				</svg>
			</div>
			<div style={{padding: '40px 40px 36px', borderRadius: 30, border: `4px solid ${t.accent}`, background: `${t.accent}14`, boxShadow: `0 0 40px ${t.accent}44`, ...popStyle(newP, 30)}}>
				<div style={{fontSize: 70, fontWeight: 900, letterSpacing: '-0.03em'}}>{nw.name}</div>
				{nw.sub ? <div style={{fontSize: 30, color: t.sub, fontWeight: 600, marginTop: 6}}>{nw.sub}</div> : null}
				{nw.tag ? <div style={{display: 'inline-block', marginTop: 18, padding: '6px 22px', borderRadius: 999, background: t.accent, color: t.glow ? '#111' : '#fff', fontWeight: 900, fontSize: 28, letterSpacing: '0.08em'}}>{nw.tag}</div> : null}
			</div>
			<Sfx name="pop" at={newAt} volume={0.4} />
		</Card>
	);
};

// ---------- phone: phone frame with a screenshot / video poster, or a built-in pay screen ----------
const QR: React.FC<{size: number; seed?: number}> = ({size, seed = 3}) => {
	const cells = useMemo(() => {
		let s = seed * 7919;
		const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
		const n = 25;
		const grid: boolean[][] = Array.from({length: n}, () => Array.from({length: n}, () => r() > 0.52));
		const finder = (x: number, y: number) => {
			for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) grid[y + i][x + j] = i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4);
			for (let i = -1; i <= 7; i++) for (const [a, b] of [[i, 7], [7, i]]) if (y + a >= 0 && x + b >= 0 && y + a < n && x + b < n) grid[y + a][x + b] = false;
		};
		finder(0, 0);
		finder(18, 0);
		finder(0, 18);
		return grid;
	}, [seed]);
	const c = size / 25;
	return (
		<svg width={size} height={size} style={{background: '#fff', borderRadius: 12}}>
			{cells.flatMap((row, y) => row.map((on, x) => (on ? <rect key={`${x}-${y}`} x={x * c} y={y * c} width={c + 0.4} height={c + 0.4} fill="#0f172a" /> : null)))}
		</svg>
	);
};

export const Phone: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const doneAt = cue(1, 0.6);
	const done = show.screen === 'pay' && frame >= doneAt;
	const doneP = useIn(doneAt, {damping: 10});
	const apps: string[] = show.apps || ['UPI', 'Paytm', 'GPay'];
	const appColors = ['#f97316', '#0ea5e9', '#6366f1', '#22c55e'];
	const W = 500;
	const H = 980;
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon} tone={show.badgeTone} at={2} />
			<div style={{width: W, height: H, borderRadius: 74, background: '#0b0d12', padding: 16, boxSizing: 'border-box', boxShadow: t.glow ? t.shadow : '0 40px 90px rgba(15,23,42,.35)', border: `3px solid ${t.glow ? t.border : '#1f2937'}`, position: 'relative'}}>
				<div style={{position: 'absolute', top: 30, left: '50%', marginLeft: -70, width: 140, height: 38, borderRadius: 99, background: '#000', zIndex: 5}} />
				<div style={{width: '100%', height: '100%', borderRadius: 60, overflow: 'hidden', background: show.screen === 'pay' ? '#fff' : t.card, position: 'relative', color: '#0f172a'}}>
					{show.image ? (
						<Picture src={show.image} style={{width: '100%', transform: `translateY(${-(show.scroll || 0) * lerp(frame, 20, 120)}px)`}} />
					) : show.screen === 'pay' ? (
						<div style={{padding: '110px 40px 40px', textAlign: 'center', filter: done ? 'blur(6px)' : 'none', opacity: done ? 0.4 : 1}}>
							<div style={{fontSize: 52, fontWeight: 900}}>{show.title || `Pay ${show.amount || ''}`}</div>
							{show.order ? <div style={{fontFamily: MONO, fontSize: 20, color: '#64748b', marginTop: 6}}>{show.order}</div> : null}
							<div style={{display: 'flex', justifyContent: 'center', margin: '40px 0'}}>
								<div style={{padding: 16, borderRadius: 22, border: '3px solid #e2e8f0'}}><QR size={300} /></div>
							</div>
							<div style={{fontSize: 24, color: '#64748b', marginBottom: 22}}>{show.or || 'or pay with'}</div>
							<div style={{display: 'flex', gap: 18, justifyContent: 'center'}}>
								{apps.map((a, i) => (
									<div key={a} style={{width: 110, padding: '18px 0', borderRadius: 20, border: '2px solid #e2e8f0', fontSize: 22, fontWeight: 700}}>
										<div style={{width: 36, height: 36, borderRadius: 99, background: appColors[i % 4], margin: '0 auto 8px'}} />
										{a}
									</div>
								))}
							</div>
						</div>
					) : (
						<div style={{padding: '120px 40px', fontSize: 40, fontWeight: 800, color: t.ink}}><Rich text={show.text || ''} /></div>
					)}
					{done ? (
						<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 22}}>
							<div style={{width: 170, height: 170, borderRadius: 99, background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${doneP})`, boxShadow: '0 20px 50px rgba(22,163,74,.45)'}}>
								<Icon name="check" size={100} color="#fff" stroke={3.4} />
							</div>
							<div style={{fontSize: 44, fontWeight: 900, opacity: doneP}}>{show.done || 'Payment received'}</div>
							{show.doneSub ? <div style={{fontSize: 26, color: '#16a34a', fontWeight: 700, opacity: doneP}}>{show.doneSub}</div> : null}
						</div>
					) : null}
				</div>
				{show.screen === 'pay' ? <Cursor from={[560, 1060]} to={[370, 860]} arrive={doneAt - 8} click={doneAt - 6} /> : null}
			</div>
			{show.screen === 'pay' ? <Sfx name="ding" at={doneAt} volume={0.45} /> : null}
		</>
	);
};

// ---------- store: product list; items get bought and a counter goes up ----------
export const Store: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const items: any[] = show.items || [];
	const sales: number[] = show.sales || items.map((_: any, i: number) => i);
	const prefix = show.prefix ?? '₹';
	const times = sales.map((_, k) => cue(k + 1, sales.length <= 1 ? 0.4 : 0.2 + (0.6 * k) / (sales.length - 1)));
	let total = show.start || 0;
	let last = -1;
	sales.forEach((idx, k) => {
		if (frame >= times[k]) {
			total += Number(items[idx]?.price || 0) * lerp(frame, times[k], 14);
			last = k;
		}
	});
	const lastP = useIn(last >= 0 ? times[last] : 0, {damping: 10}); // hook must run every frame
	return (
		<Card width={840} pad={44}>
			<div style={{fontSize: 46, fontWeight: 900}}>{show.title || 'My Store'}</div>
			{show.sub ? <div style={{fontSize: 26, color: t.sub, fontWeight: 600}}>{show.sub}</div> : null}
			<div style={{marginTop: 24}}>
				{items.map((it, i) => {
					const pressed = sales.some((idx, k) => idx === i && frame >= times[k] && frame < times[k] + 10);
					return (
						<div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '18px 22px', marginTop: 14, borderRadius: 20, background: t.soft, border: `2px solid ${pressed ? t.accent : t.line}`, opacity: lerp(frame, 2 + i * 4, 8)}}>
							<div style={{width: 64, height: 64, borderRadius: 16, background: tone(t, it.tone || 'accent'), display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
								{it.image ? <Picture src={it.image} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : <Icon name={it.icon || 'box'} size={36} color="#fff" />}
							</div>
							<div style={{flex: 1}}>
								<div style={{fontSize: 32, fontWeight: 800}}>{it.name}</div>
								<div style={{fontSize: 24, color: t.sub, fontWeight: 600}}>{prefix}{formatNumber(Number(it.price || 0), show.format)}</div>
							</div>
							<div style={{padding: '10px 26px', borderRadius: 999, background: t.accent, color: t.glow ? '#111' : '#fff', fontWeight: 800, fontSize: 24, transform: `scale(${pressed ? 0.9 : 1})`}}>{show.button || 'Buy'}</div>
						</div>
					);
				})}
			</div>
			<div style={{marginTop: 28, padding: '26px 30px', borderRadius: 24, border: `3px solid ${t.good}`, background: `${t.good}14`, position: 'relative'}}>
				<div style={{fontSize: 26, fontWeight: 700, color: t.sub}}>{show.counterLabel || "Today's earnings"}</div>
				<div style={{fontSize: 92, fontWeight: 900, color: t.good, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums'}}>{prefix}{formatNumber(Math.round(total), show.format)}</div>
				{last >= 0 ? (
					<div style={{position: 'absolute', right: 24, bottom: 24, padding: '8px 18px', borderRadius: 999, background: t.good, color: '#fff', fontWeight: 800, fontSize: 22, ...popStyle(lastP, 12)}}>
						+{prefix}{formatNumber(Number(items[sales[last]]?.price || 0), show.format)} {show.received || 'received'}
					</div>
				) : null}
			</div>
			{times.map((at, k) => <Sfx key={k} name="ding" at={at} volume={0.25} />)}
		</Card>
	);
};

// ---------- social: profile page with a Follow button that gets clicked ----------
export const Social: React.FC<SceneProps> = ({show, brand, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const clickAt = cue(1, 0.55);
	const clicked = frame >= clickAt;
	const followers = typeof show.followers === 'number' ? show.followers + (clicked ? 1 : 0) : show.followers;
	const stat = (v: any, l: string) => (
		<div style={{textAlign: 'center'}}>
			<div style={{fontSize: 38, fontWeight: 900, fontVariantNumeric: 'tabular-nums'}}>{typeof v === 'number' ? formatNumber(v, 'en-US') : v}</div>
			<div style={{fontSize: 24, color: t.sub, fontWeight: 600}}>{l}</div>
		</div>
	);
	const grid: string[] = show.grid || [];
	return (
		<Card width={820} pad={0} style={{overflow: 'hidden'}}>
			<div style={{padding: '34px 40px 30px'}}>
				<div style={{fontSize: 40, fontWeight: 900, marginBottom: 26}}>{show.handle || brand.handle}</div>
				<div style={{display: 'flex', alignItems: 'center', gap: 40}}>
					<Avatar src={show.avatar || brand.logo} text={show.name || brand.name} size={170} ring={t.accent} />
					<div style={{display: 'flex', gap: 46, flex: 1, justifyContent: 'space-around'}}>
						{stat(show.posts ?? 0, 'posts')}
						{stat(followers ?? 0, 'followers')}
						{stat(show.following ?? 0, 'following')}
					</div>
				</div>
				<div style={{fontSize: 32, fontWeight: 800, marginTop: 24}}>{show.name || brand.name}</div>
				{(show.bio || []).map((b: string, i: number) => <div key={i} style={{fontSize: 27, color: t.ink, opacity: 0.85, marginTop: 4}}>{b}</div>)}
				<div style={{display: 'flex', gap: 16, marginTop: 28, position: 'relative'}}>
					<div style={{flex: 1, height: 76, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 30, fontWeight: 800, background: clicked ? t.soft : t.accent, color: clicked ? t.ink : t.glow ? '#111' : '#fff', border: `2px solid ${clicked ? t.line : t.accent}`}}>
						{clicked ? <Icon name="check" size={32} color={t.good} stroke={3.4} /> : null}
						{clicked ? show.done || 'Following' : show.button || 'Follow'}
					</div>
					<div style={{flex: 1, height: 76, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, fontWeight: 800, background: t.soft, border: `2px solid ${t.line}`}}>{show.second || 'Message'}</div>
					<Cursor from={[520, 260]} to={[230, 40]} arrive={clickAt - 2} click={clickAt} />
				</div>
			</div>
			{grid.length ? (
				<div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 4}}>
					{grid.slice(0, 6).map((g, i) => <div key={i} style={{aspectRatio: '1', overflow: 'hidden'}}><Picture src={g} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>)}
				</div>
			) : null}
			<Sfx name="click" at={clickAt} volume={0.6} />
			<Sfx name="ding" at={clickAt + 2} volume={0.35} />
		</Card>
	);
};
