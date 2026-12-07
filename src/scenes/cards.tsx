// Card scenes: hook, stat, compare, day, profile, repo, browser, image, checklist.
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import type {SceneProps} from '../types';
import {Avatar, Badge, Card, Chip, ChipSpec, clamp, formatNumber, Icon, lerp, Mono, MONO, Picture, popStyle, Rich, Sfx, tone, useIn, useTheme} from '../ui';

/** "Stop paying *2% + GST*" -> words with highlight flags (stars may span several words). */
export const richWords = (text: string) => {
	const out: {text: string; hl: boolean}[] = [];
	let on = false;
	for (const raw of String(text || '').split(/\s+/).filter(Boolean)) {
		let w = raw;
		const start = w.startsWith('*');
		if (start) w = w.slice(1);
		const end = /\*[^\w*]*$/.test(w);
		if (end) w = w.replace(/\*([^\w*]*)$/, '$1');
		out.push({text: w, hl: on || start});
		if (start && !end) on = true;
		if (end) on = false;
	}
	return out;
};

const spreadAt = (cue: SceneProps['cue'], i: number, n: number, from = 0.2, to = 0.8) => cue(i + 1, n <= 1 ? from : from + ((to - from) * i) / (n - 1));

// ---------- hook: big punchy statement ----------
export const Hook: React.FC<SceneProps> = ({show}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const words = richWords(show.title);
	const iconP = useIn(0);
	const subAt = 8 + words.length * 3;
	return (
		<>
			{show.tag ? <Badge text={show.tag} icon={show.tagIcon || 'flame'} tone={show.tagTone || 'bad'} at={2} /> : null}
			<Card width={920} pad={64} style={{textAlign: 'center'}}>
				{show.icon ? (
					<div style={{display: 'flex', justifyContent: 'center', marginBottom: 26, ...popStyle(iconP)}}>
						<div style={{width: 150, height: 150, borderRadius: 44, background: `${tone(t, show.iconTone || 'accent')}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${Math.sin(frame / 14) * 5}deg)`}}>
							<Icon name={show.icon} size={86} color={tone(t, show.iconTone || 'accent')} />
						</div>
					</div>
				) : null}
				<div style={{fontSize: show.size || 92, fontWeight: 900, lineHeight: 1.06, letterSpacing: '-0.03em'}}>
					{words.map((w, i) => {
						const p = interpolate(frame, [4 + i * 3, 10 + i * 3], [0, 1], clamp);
						return (
							<span key={i} style={{display: 'inline-block', marginRight: '0.24em', color: w.hl ? t.accent : t.ink, opacity: p, transform: `translateY(${(1 - p) * 30}px)`, position: 'relative'}}>
								{w.hl ? <span style={{position: 'absolute', left: '-0.08em', right: '-0.08em', bottom: '0.06em', height: '0.32em', background: `${t.accent}26`, borderRadius: 8, transform: `scaleX(${lerp(frame, 10 + i * 3, 10)})`, transformOrigin: 'left'}} /> : null}
								<span style={{position: 'relative'}}>{w.text}</span>
							</span>
						);
					})}
				</div>
				{show.sub ? <div style={{marginTop: 28, fontSize: 40, fontWeight: 600, color: t.sub, opacity: lerp(frame, subAt, 10)}}><Rich text={show.sub} /></div> : null}
			</Card>
		</>
	);
};

// ---------- stat: number that counts up, optional second (red) number ----------
const Num: React.FC<{v: any; at: number; prefix?: string; suffix?: string; format?: string; decimals?: number; size: number; color: string}> = ({v, at, prefix = '', suffix = '', format, decimals = 0, size, color}) => {
	const frame = useCurrentFrame();
	const p = useIn(at, {damping: 12});
	const text = typeof v === 'number' ? formatNumber(v * lerp(frame, at, 26), format, decimals) : String(v);
	return <div style={{fontSize: size, fontWeight: 900, letterSpacing: '-0.035em', color, lineHeight: 1.05, fontVariantNumeric: 'tabular-nums', ...popStyle(p, 20)}}>{prefix}{text}{suffix}</div>;
};

export const Stat: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const tagP = useIn(4);
	const valueAt = cue(1, 0.05);
	const sub = show.sub;
	const subAt = cue(2, 0.45);
	const noteAt = cue(sub ? 3 : 2, sub ? 0.8 : 0.6);
	const noteP = useIn(noteAt);
	const subColor = tone(t, sub?.tone || 'bad');
	return (
		<Card width={840} pad={56} style={{textAlign: 'center'}}>
			{show.eyebrow ? <Mono style={{marginBottom: 22}}>{show.eyebrow}</Mono> : null}
			{show.tag ? (
				<div style={{display: 'flex', justifyContent: 'center', marginBottom: 26}}>
					<div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: '12px 26px', borderRadius: 999, background: t.dark, color: '#fff', fontSize: 28, fontWeight: 700, ...popStyle(tagP, 10)}}>
						<Icon name={show.tagIcon || 'settings'} size={28} color="#fff" />
						{show.tag}
					</div>
				</div>
			) : null}
			{show.label ? <Mono color={t.sub} size={24} style={{marginBottom: 12}}>{show.label}</Mono> : null}
			<Num v={show.value} at={valueAt} prefix={show.prefix} suffix={show.suffix} format={show.format} decimals={show.decimals} size={show.size || 124} color={tone(t, show.tone || 'dark') === t.dark ? t.ink : tone(t, show.tone)} />
			{show.caption ? <div style={{marginTop: 12, fontSize: 30, color: t.sub, fontWeight: 600}}><Rich text={show.caption} /></div> : null}
			{sub ? (
				<>
					<div style={{height: 2, background: t.line, margin: '34px 20px', transform: `scaleX(${lerp(frame, subAt - 6, 12)})`}} />
					{sub.label ? <Mono color={subColor} size={24} style={{marginBottom: 12, opacity: lerp(frame, subAt, 8)}}>{sub.label}</Mono> : null}
					<Num v={sub.value} at={subAt} prefix={sub.prefix ?? show.prefix} suffix={sub.suffix} format={sub.format ?? show.format} decimals={sub.decimals} size={sub.size || 112} color={subColor} />
					{[0, 1, 2].map((i) => {
						const c = lerp(frame, subAt + i * 5 - 14, 16);
						if (c <= 0 || c >= 1 || show.coins === false) return null;
						return <div key={i} style={{position: 'absolute', left: 640 + i * 40, top: 300 + c * 170, width: 40, height: 40, borderRadius: 99, background: '#fbbf24', border: '3px solid #f59e0b', color: '#92400e', fontSize: 22, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 1 - c * 0.6}}>{show.coin || '₹'}</div>;
					})}
				</>
			) : null}
			{show.note ? (
				<div style={{display: 'flex', justifyContent: 'center', marginTop: 26}}>
					<div style={{padding: '10px 24px', borderRadius: 14, border: `3px solid ${tone(t, show.noteTone || sub?.tone || 'bad')}`, color: tone(t, show.noteTone || sub?.tone || 'bad'), fontFamily: MONO, fontWeight: 700, fontSize: 30, letterSpacing: '0.06em', ...popStyle(noteP, 12)}}>{show.note}</div>
				</div>
			) : null}
		</Card>
	);
};

// ---------- compare: them vs us ----------
const Side: React.FC<{side: any; at: number; fallbackTone: string; fallbackIcon: string; wide?: boolean}> = ({side, at, fallbackTone, fallbackIcon, wide}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const p = useIn(at);
	const color = tone(t, side.tone || fallbackTone);
	const items: string[] = side.items || [];
	return (
		<Card width={wide ? 820 : 430} pad={40} style={{...popStyle(p, 40), border: `3px solid ${color}${wide ? '' : '55'}`, background: wide ? `linear-gradient(${color}14, ${color}14), ${t.card}` : t.card}}>
			<Mono color={color} size={22} style={{marginBottom: 14}}>{side.label}</Mono>
			{side.value != null ? <div style={{fontSize: side.size || 70, fontWeight: 900, letterSpacing: '-0.03em', color, lineHeight: 1.05, marginBottom: items.length ? 22 : 0}}>{side.value}</div> : null}
			{items.map((it, i) => (
				<div key={i} style={{display: 'flex', gap: 14, alignItems: 'flex-start', fontSize: 30, fontWeight: 600, lineHeight: 1.25, marginTop: 14, opacity: lerp(frame, at + 8 + i * 5, 8)}}>
					<div style={{width: 40, height: 40, borderRadius: 99, background: `${color}1c`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
						<Icon name={side.icon || fallbackIcon} size={26} color={color} stroke={3} />
					</div>
					<span><Rich text={it} /></span>
				</div>
			))}
		</Card>
	);
};

export const Compare: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const rightAt = cue(1, 0.45);
	const vsP = useIn(rightAt - 4);
	return (
		<>
			{show.title ? <div style={{fontSize: 50, fontWeight: 900, letterSpacing: '-0.02em', textAlign: 'center', maxWidth: 900, color: t.onBg}}><Rich text={show.title} color={t.onBgAccent} /></div> : null}
			<div style={{display: 'flex', flexDirection: show.stack ? 'column' : 'row', gap: show.stack ? 30 : 44, alignItems: 'stretch', position: 'relative'}}>
				<Side side={show.left || {}} at={4} fallbackTone="bad" fallbackIcon="x" wide={show.stack} />
				<Side side={show.right || {}} at={rightAt} fallbackTone="good" fallbackIcon="check" wide={show.stack} />
				<div style={{position: 'absolute', left: '50%', top: '50%', width: 92, height: 92, marginLeft: -46, marginTop: -46, borderRadius: 99, background: t.dark, color: '#fff', fontWeight: 900, fontSize: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', border: `6px solid ${t.bg1}`, ...popStyle(vsP, 0)}}>{show.vs || 'VS'}</div>
			</div>
		</>
	);
};

// ---------- day: calendar page ----------
export const Day: React.FC<SceneProps> = ({show, brand, cue}) => {
	const t = useTheme();
	const p = useIn(0);
	const flipAt = cue(1, 0.3);
	const flip = useIn(flipAt, {damping: 11});
	const day = show.day ?? brand.day ?? 1;
	return (
		<div style={{width: 480, borderRadius: 40, overflow: 'hidden', background: t.card, boxShadow: t.shadow, textAlign: 'center', ...popStyle(p)}}>
			<div style={{height: 120, background: tone(t, show.tone || 'accent2'), display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative'}}>
				{[120, 360].map((x) => <div key={x} style={{position: 'absolute', top: -14, left: x - 14, width: 28, height: 40, borderRadius: 14, background: t.card, border: `4px solid ${tone(t, show.tone || 'accent2')}`}} />)}
				<Mono color="#fff" size={34} style={{letterSpacing: '0.4em'}}>{show.top || 'Day'}</Mono>
			</div>
			<div style={{padding: '40px 40px 46px'}}>
				<div style={{width: 250, height: 250, margin: '0 auto', borderRadius: 999, border: `5px solid ${t.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', perspective: 600}}>
					<div style={{fontSize: String(day).length > 2 ? 120 : 170, fontWeight: 900, color: t.ink, transform: `rotateX(${(1 - flip) * 90}deg)`, opacity: flip, letterSpacing: '-0.04em'}}>{day}</div>
				</div>
				<div style={{marginTop: 30, fontSize: 40, fontWeight: 800, opacity: lerp(useCurrentFrame(), flipAt + 6, 10)}}><Rich text={show.label ?? `*${brand.series || brand.name}*`} /></div>
			</div>
		</div>
	);
};

// ---------- profile: person / maker card ----------
export const Profile: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const chips: ChipSpec[] = show.chips || [];
	return (
		<Card width={860} pad={48}>
			<div style={{display: 'flex', alignItems: 'center', gap: 34}}>
				<Avatar src={show.avatar} text={show.initials || show.name} icon={show.avatar || show.initials ? undefined : show.icon || 'user'} size={140} />
				<div>
					<div style={{fontSize: 52, fontWeight: 800, letterSpacing: '-0.02em'}}><Rich text={show.name} /></div>
					{show.sub ? <div style={{fontSize: 30, color: t.sub, fontWeight: 600, marginTop: 6}}><Rich text={show.sub} /></div> : null}
				</div>
			</div>
			{chips.length ? (
				<div style={{display: 'flex', gap: 20, flexWrap: 'wrap', marginTop: 40}}>
					{chips.map((c, i) => <ChipAt key={i} chip={c} at={spreadAt(cue, i, chips.length, 0.3, 0.75)} tn={i % 2 ? 'accent2' : 'good'} />)}
				</div>
			) : null}
		</Card>
	);
};

const ChipAt: React.FC<{chip: ChipSpec; at: number; tn?: string; size?: number}> = ({chip, at, tn, size}) => {
	const p = useIn(at);
	return (
		<>
			<Chip chip={chip} p={p} defaultTone={tn} size={size} />
		</>
	);
};

const ChipRow: React.FC<{chips?: ChipSpec[]; at: number; size?: number}> = ({chips, at, size}) => {
	if (!chips?.length) return null;
	return (
		<div style={{display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 940}}>
			{chips.map((c, i) => <ChipAt key={i} chip={c} at={at + i * 5} tn={['accent2', 'good', 'accent', 'warn'][i % 4]} size={size} />)}
		</div>
	);
};

// ---------- repo: project card + optional screenshot ----------
export const Repo: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const imgAt = cue(1, 0.35);
	const imgP = useIn(imgAt);
	return (
		<>
			<Card width={880} pad={46}>
				<div style={{display: 'flex', alignItems: 'center', gap: 32}}>
					<div style={{width: 130, height: 130, borderRadius: 34, background: `linear-gradient(135deg, ${t.accent2}, ${t.accent})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
						{show.logo ? <Picture src={show.logo} style={{width: 90, height: 90, objectFit: 'contain'}} /> : <Icon name={show.icon || 'bolt'} size={70} color="#fff" />}
					</div>
					<div style={{minWidth: 0}}>
						<div style={{fontSize: 58, fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.05}}>{show.name}</div>
						{show.owner ? <div style={{fontSize: 32, fontWeight: 700, color: t.accent, marginTop: 6}}>by {show.owner}</div> : null}
						{show.url ? <div style={{fontFamily: MONO, fontSize: 22, color: t.sub, marginTop: 8}}>{show.url}</div> : null}
					</div>
				</div>
				{show.desc ? <div style={{fontSize: 32, fontWeight: 600, color: t.sub, marginTop: 30, lineHeight: 1.3}}><Rich text={show.desc} /></div> : null}
			</Card>
			{show.image ? (
				<div style={{width: 900, height: show.height || 420, borderRadius: 30, overflow: 'hidden', boxShadow: t.shadow, border: `2px solid ${t.border}`, ...popStyle(imgP, 50)}}>
					<Picture src={show.image} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />
				</div>
			) : null}
			<ChipRow chips={show.chips} at={cue(2, 0.6)} />
		</>
	);
};

// ---------- browser: website window with a screenshot or a headline ----------
export const Browser: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const floatAt = cue(1, 0.5);
	const floatP = useIn(floatAt);
	const h = show.height || 640;
	const scroll = show.scroll ? interpolate(frame, [20, 20 + (show.scrollFrames || 120)], [0, -(show.scroll as number)], {...clamp}) : 0;
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon} tone={show.badgeTone} at={2} />
			<div style={{position: 'relative'}}>
				<div style={{width: 920, borderRadius: 30, overflow: 'hidden', background: t.card, boxShadow: t.shadow, border: `2px solid ${t.border}`}}>
					<div style={{height: 72, background: t.soft, display: 'flex', alignItems: 'center', gap: 14, padding: '0 26px', borderBottom: `2px solid ${t.line}`}}>
						{['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 20, height: 20, borderRadius: 99, background: c}} />)}
						<div style={{marginLeft: 18, flex: 1, height: 44, borderRadius: 12, background: t.card, display: 'flex', alignItems: 'center', gap: 12, padding: '0 18px', fontFamily: MONO, fontSize: 22, color: t.sub}}>
							<Icon name="lock" size={22} color={t.good} />
							{show.url || 'your-domain.com'}
						</div>
					</div>
					{show.image ? (
						<div style={{height: h, overflow: 'hidden', position: 'relative'}}>
							<Picture src={show.image} style={{width: '100%', transform: `translateY(${scroll}px) scale(${1 + lerp(frame, 0, 150) * 0.04})`, transformOrigin: 'top center'}} />
						</div>
					) : (
						<div style={{padding: '60px 60px 70px'}}>
							{show.kicker ? <div style={{display: 'inline-block', padding: '8px 18px', borderRadius: 999, background: `${t.accent2}18`, color: t.accent2, fontSize: 24, fontWeight: 700, marginBottom: 28}}>{show.kicker}</div> : null}
							<div style={{fontSize: show.size || 78, fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 1.04}}><Rich text={show.headline || ''} under /></div>
							{show.sub ? <div style={{fontSize: 32, color: t.sub, fontWeight: 600, marginTop: 26, lineHeight: 1.3}}><Rich text={show.sub} /></div> : null}
						</div>
					)}
				</div>
				{show.float ? (
					<div style={{position: 'absolute', right: -24, bottom: -130, width: 200, padding: '26px 10px 22px', borderRadius: 30, background: t.card, boxShadow: t.shadow, border: `2px solid ${t.border}`, textAlign: 'center', ...popStyle(floatP, 30)}}>
						<div style={{width: 84, height: 84, margin: '0 auto 14px', borderRadius: 24, background: tone(t, show.float.tone || 'accent2'), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							<Icon name={show.float.icon || 'server'} size={48} color="#fff" />
						</div>
						<div style={{fontSize: 26, fontWeight: 800}}>{show.float.label}</div>
					</div>
				) : null}
			</div>
			<ChipRow chips={show.chips} at={cue(2, 0.7)} />
		</>
	);
};

// ---------- image: screenshot with optional highlight box ----------
export const ImageScene: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const boxAt = cue(1, 0.4);
	const boxP = useIn(boxAt);
	const [bx, by, bw, bh] = show.box || [0, 0, 0, 0];
	const zoom = show.box && show.zoom !== false ? 1 + 0.22 * lerp(frame, boxAt, 22) : 1 + 0.05 * lerp(frame, 0, 160);
	const w = show.width || 920;
	const h = show.height || 760;
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon} tone={show.badgeTone} at={2} />
			<div style={{width: w, height: h, borderRadius: 32, overflow: 'hidden', boxShadow: t.shadow, border: `3px solid ${t.card}`, position: 'relative', background: t.card}}>
				<div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: show.box ? `${(bx + bw / 2) * 100}% ${(by + bh / 2) * 100}%` : '50% 0%'}}>
					<Picture src={show.src || show.image} style={{width: '100%', height: '100%', objectFit: show.fit || 'cover', objectPosition: 'top'}} />
					{show.box ? (
						<div style={{position: 'absolute', left: `${bx * 100}%`, top: `${by * 100}%`, width: `${bw * 100}%`, height: `${bh * 100}%`, borderRadius: 14, border: `5px solid ${t.accent}`, boxShadow: `0 0 0 ${8 + 6 * Math.sin(frame / 6)}px ${t.accent}33`, opacity: boxP, transform: `scale(${1.2 - 0.2 * boxP})`}} />
					) : null}
				</div>
			</div>
			{show.caption ? <div style={{fontSize: 36, fontWeight: 700, textAlign: 'center', maxWidth: 900, color: t.onBg, opacity: lerp(frame, 10, 10)}}><Rich text={show.caption} /></div> : null}
		</>
	);
};

// ---------- checklist: "Keep in mind" card ----------
export const Checklist: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const items: any[] = (show.items || []).map((it: any) => (typeof it === 'string' ? {title: it} : it));
	const head = tone(t, show.tone || 'warn');
	return (
		<Card width={860} pad={48}>
			<div style={{display: 'flex', alignItems: 'center', gap: 28}}>
				<div style={{width: 104, height: 104, borderRadius: 30, background: `${head}1f`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
					<Icon name={show.icon || 'shield'} size={58} color={head} />
				</div>
				<div>
					<div style={{fontSize: 50, fontWeight: 900, letterSpacing: '-0.02em'}}><Rich text={show.title || 'Keep in mind'} /></div>
					{show.sub ? <div style={{fontSize: 28, color: t.sub, fontWeight: 600, marginTop: 4}}>{show.sub}</div> : null}
				</div>
			</div>
			<div style={{height: 2, background: t.line, margin: '34px 0 10px'}} />
			{items.map((it, i) => (
				<ChecklistItem key={i} item={it} at={spreadAt(cue, i, items.length, 0.12, 0.72)} num={show.numbered ? i + 1 : undefined} />
			))}
		</Card>
	);
};

const ChecklistItem: React.FC<{item: any; at: number; num?: number}> = ({item, at, num}) => {
	const t = useTheme();
	const p = useIn(at);
	const c = tone(t, item.tone || 'accent2');
	return (
		<div style={{display: 'flex', alignItems: 'center', gap: 26, marginTop: 26, ...popStyle(p, 24)}}>
			<div style={{width: 76, height: 76, borderRadius: 99, background: `${c}1c`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
				{num ? <span style={{fontSize: 40, fontWeight: 900, color: c}}>{num}</span> : <Icon name={item.icon || 'check'} size={40} color={c} stroke={2.6} />}
			</div>
			<div>
				<div style={{fontSize: 38, fontWeight: 800, letterSpacing: '-0.01em'}}><Rich text={item.title} /></div>
				{item.sub ? <div style={{fontSize: 27, color: t.sub, fontWeight: 600, marginTop: 2}}>{item.sub}</div> : null}
			</div>
			<Sfx name="pop" at={at} volume={0.25} />
		</div>
	);
};
