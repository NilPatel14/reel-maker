// Marketing scenes: product, offer, testimonial, kpis, chart, cta, logo, clip.
import React from 'react';
import {interpolate, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {SceneProps} from '../types';
import {Avatar, Badge, Card, Chip, ChipSpec, clamp, Cursor, formatNumber, Icon, lerp, Mono, MONO, Picture, popStyle, Rich, Sfx, tone, useIn, useTheme} from '../ui';

// ---------- product: hero shot with name, tagline, features and price ----------
export const Product: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const p = useIn(0, {damping: 12});
	const feats: ChipSpec[] = show.features || [];
	const priceAt = cue(feats.length + 1, 0.8);
	const priceP = useIn(priceAt, {damping: 10});
	return (
		<>
			{show.badge ? <Badge text={show.badge} icon={show.badgeIcon || 'sparkles'} tone={show.badgeTone || 'bad'} at={4} /> : null}
			<div style={{position: 'relative', width: 620, height: 560, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{position: 'absolute', width: 500, height: 500, borderRadius: '50%', background: `radial-gradient(circle, ${t.accent}55, ${t.accent}00 70%)`, transform: `scale(${0.9 + 0.08 * Math.sin(frame / 20)})`}} />
				<div style={{position: 'absolute', bottom: 30, width: 380, height: 60, borderRadius: '50%', background: 'rgba(0,0,0,.25)', filter: 'blur(18px)', transform: `scaleX(${0.9 - 0.06 * Math.sin(frame / 22)})`}} />
				<div style={{transform: `translateY(${Math.sin(frame / 22) * 14}px) rotate(${Math.sin(frame / 40) * 3}deg) scale(${p})`, opacity: Math.min(1, p * 1.4)}}>
					{show.image ? <Picture src={show.image} style={{maxWidth: 560, maxHeight: 520, objectFit: 'contain', filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.3))'}} /> : <Icon name={show.icon || 'box'} size={320} color={t.accent} stroke={1.4} />}
				</div>
			</div>
			<div style={{textAlign: 'center', maxWidth: 940}}>
				<div style={{fontSize: show.nameSize || 86, fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 1.02, color: t.onBg, textShadow: t.onBg === '#ffffff' ? '0 4px 20px rgba(0,0,0,.25)' : 'none', opacity: lerp(frame, 8, 10), transform: `translateY(${(1 - lerp(frame, 8, 14)) * 30}px)`}}><Rich text={show.name || ''} color={t.onBgAccent} /></div>
				{show.tagline ? <div style={{fontSize: 38, fontWeight: 600, color: t.onBgSub, marginTop: 14, opacity: lerp(frame, 16, 10)}}><Rich text={show.tagline} /></div> : null}
			</div>
			{feats.length ? (
				<div style={{display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center', maxWidth: 960}}>
					{feats.map((f, i) => <Chip key={i} chip={f} p={useIn(cue(i + 1, 0.25 + (0.45 * i) / Math.max(1, feats.length - 1)))} size={25} defaultTone={['accent', 'accent2', 'good', 'warn'][i % 4]} />)}
				</div>
			) : null}
			{show.price ? (
				<div style={{display: 'flex', alignItems: 'baseline', gap: 22, ...popStyle(priceP, 30)}}>
					{show.oldPrice ? <div style={{fontSize: 44, fontWeight: 700, color: t.onBgSub, textDecoration: 'line-through'}}>{show.oldPrice}</div> : null}
					<div style={{fontSize: 92, fontWeight: 900, color: t.onBg === '#ffffff' ? '#fff' : t.accent, letterSpacing: '-0.03em', textShadow: t.onBg === '#ffffff' ? '0 4px 20px rgba(0,0,0,.25)' : 'none'}}>{show.price}</div>
				</div>
			) : null}
		</>
	);
};

// ---------- offer: discount with old/new price, ticking countdown, CTA ----------
const clock = (s: number) => (s >= 86400 ? [`${Math.floor(s / 86400)}d`, Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60] : [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]).map((n) => (typeof n === 'string' ? n : String(n).padStart(2, '0')));

export const Offer: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dropAt = cue(1, 0.3);
	const old = Number(show.oldPrice || 0);
	const now = Number(show.price || 0);
	const k = lerp(frame, dropAt, 24);
	const price = old ? old + (now - old) * k : now;
	const prefix = show.prefix ?? '₹';
	const burst = useIn(dropAt + 10, {damping: 9});
	const ctaP = useIn(cue(2, 0.7));
	const remaining = Math.max(0, (show.endsIn ?? 86399) - Math.floor(frame / fps));
	return (
		<Card width={860} pad={56} style={{textAlign: 'center', overflow: 'visible'}}>
			<Mono size={26} color={tone(t, show.tone || 'bad')}>{show.title || 'Limited time offer'}</Mono>
			{show.name ? <div style={{fontSize: 52, fontWeight: 900, marginTop: 18, letterSpacing: '-0.02em'}}><Rich text={show.name} /></div> : null}
			<div style={{marginTop: 26, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
				{old ? <div style={{fontSize: 52, fontWeight: 700, color: t.sub, position: 'relative', opacity: 0.5 + 0.5 * (1 - k * 0.5)}}>
					{prefix}{formatNumber(old, show.format)}
					<div style={{position: 'absolute', left: -6, right: -6, top: '52%', height: 6, borderRadius: 9, background: t.bad, transform: `scaleX(${lerp(frame, dropAt - 6, 10)})`, transformOrigin: 'left'}} />
				</div> : null}
				<div style={{fontSize: 150, fontWeight: 900, letterSpacing: '-0.045em', color: tone(t, show.priceTone || 'good'), lineHeight: 1.05, fontVariantNumeric: 'tabular-nums'}}>{prefix}{formatNumber(Math.round(price), show.format)}</div>
			</div>
			{show.off ? (
				<div style={{position: 'absolute', top: -60, right: -50, width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${burst}) rotate(${12 + Math.sin(frame / 10) * 4}deg)`}}>
					<svg width={200} height={200} viewBox="0 0 100 100" style={{position: 'absolute', inset: 0}}>
						<polygon points={Array.from({length: 24}, (_, i) => {
							const r = i % 2 ? 41 : 50;
							const a = (Math.PI * i) / 12;
							return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
						}).join(' ')} fill={t.bad} />
					</svg>
					<div style={{position: 'relative', color: '#fff', fontWeight: 900, fontSize: 40, lineHeight: 0.95, textAlign: 'center', whiteSpace: 'pre-line'}}>{show.off}</div>
				</div>
			) : null}
			{show.endsIn !== false ? (
				<div style={{marginTop: 30}}>
					<div style={{fontSize: 26, fontWeight: 700, color: t.sub, marginBottom: 12}}>{show.endsLabel || 'Offer ends in'}</div>
					<div style={{display: 'flex', gap: 14, justifyContent: 'center', fontFamily: MONO, fontWeight: 700}}>
						{clock(remaining).map((d, i) => (
							<React.Fragment key={i}>
								{i ? <div style={{fontSize: 56, color: t.sub}}>:</div> : null}
								<div style={{minWidth: 104, padding: '10px 0', borderRadius: 18, background: t.dark, color: '#fff', fontSize: 52}}>{d}</div>
							</React.Fragment>
						))}
					</div>
				</div>
			) : null}
			{show.cta ? (
				<div style={{marginTop: 36, display: 'inline-flex', alignItems: 'center', gap: 16, padding: '26px 60px', borderRadius: 999, background: t.accent, color: t.glow ? '#111' : '#fff', fontSize: 42, fontWeight: 900, boxShadow: `0 16px 40px ${t.accent}66`, transform: `scale(${(0.9 + 0.1 * ctaP) * (1 + 0.03 * Math.sin(frame / 5))})`, opacity: ctaP}}>
					{show.cta}
					<Icon name="arrow" size={44} color={t.glow ? '#111' : '#fff'} stroke={3} />
				</div>
			) : null}
			{show.note ? <div style={{marginTop: 22, fontSize: 26, color: t.sub, fontWeight: 600}}>{show.note}</div> : null}
			<Sfx name="pop" at={dropAt + 10} volume={0.4} />
		</Card>
	);
};

// ---------- testimonial: stars + quote + who said it ----------
export const Testimonial: React.FC<SceneProps> = ({show}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const rating = show.rating ?? 5;
	const words = String(show.quote || '').split(/\s+/);
	const quoteStart = 10 + rating * 4;
	const endAt = quoteStart + words.length * 2;
	return (
		<Card width={880} pad={60}>
			<div style={{position: 'absolute', top: -30, left: 50, fontSize: 220, lineHeight: 1, fontWeight: 900, color: t.accent, opacity: 0.18, fontFamily: 'Georgia, serif'}}>“</div>
			<div style={{display: 'flex', gap: 10, marginBottom: 30}}>
				{Array.from({length: 5}, (_, i) => {
					const p = lerp(frame, 6 + i * 4, 8);
					const on = i < rating;
					return <div key={i} style={{transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -40}deg)`, opacity: 0.3 + 0.7 * p}}><Icon name="star" size={64} color={on ? '#f59e0b' : t.line} /></div>;
				})}
			</div>
			<div style={{fontSize: show.size || 50, fontWeight: 800, lineHeight: 1.28, letterSpacing: '-0.015em'}}>
				{words.map((w, i) => {
					const hl = /^\*.*\*[^\w]*$/.test(w);
					return <span key={i} style={{opacity: lerp(frame, quoteStart + i * 2, 6), color: hl ? t.accent : t.ink}}>{w.replace(/\*/g, '')} </span>;
				})}
			</div>
			<div style={{display: 'flex', alignItems: 'center', gap: 24, marginTop: 40, opacity: lerp(frame, endAt, 10)}}>
				<Avatar src={show.avatar} text={show.name} size={100} />
				<div>
					<div style={{fontSize: 36, fontWeight: 900}}>{show.name}</div>
					{show.role ? <div style={{fontSize: 27, color: t.sub, fontWeight: 600}}>{show.role}</div> : null}
				</div>
			</div>
		</Card>
	);
};

// ---------- kpis: 2-4 numbers that count up ----------
export const Kpis: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const items: any[] = show.items || [];
	return (
		<>
			{show.title ? <div style={{fontSize: 56, fontWeight: 900, letterSpacing: '-0.02em', textAlign: 'center', maxWidth: 940, color: t.onBg}}><Rich text={show.title} color={t.onBgAccent} /></div> : null}
			<div style={{display: 'grid', gridTemplateColumns: items.length === 3 ? '1fr' : '1fr 1fr', gap: 28, width: items.length === 3 ? 760 : 940}}>
				{items.map((it, i) => {
					const at = cue(i + 1, 0.08 + (0.6 * i) / Math.max(1, items.length - 1));
					const p = useIn(at);
					const v = typeof it.value === 'number' ? formatNumber(it.value * lerp(frame, at, 28), it.format || show.format, it.decimals || 0) : it.value;
					const c = tone(t, it.tone || ['accent', 'accent2', 'good', 'warn'][i % 4]);
					return (
						<Card key={i} width="100%" pad={items.length === 3 || items.length === 1 ? 40 : 30} style={{...popStyle(p, 40), display: 'flex', alignItems: 'center', gap: 24}}>
							{it.icon ? <div style={{width: items.length === 2 || items.length === 4 ? 84 : 110, height: items.length === 2 || items.length === 4 ? 84 : 110, borderRadius: 26, background: `${c}1c`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Icon name={it.icon} size={60} color={c} /></div> : null}
							<div>
								<div style={{fontSize: it.size || (items.length === 3 || items.length === 1 ? 84 : 64), fontWeight: 900, letterSpacing: '-0.04em', color: c, lineHeight: 1, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap'}}>{it.prefix || ''}{v}{it.suffix || ''}</div>
								<div style={{fontSize: 30, fontWeight: 700, color: t.sub, marginTop: 8}}>{it.label}</div>
							</div>
						</Card>
					);
				})}
			</div>
		</>
	);
};

// ---------- chart: bars that grow ----------
export const Chart: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const bars: any[] = show.bars || [];
	const max = Math.max(...bars.map((b) => Number(b.value) || 0), 1);
	const H = show.height || 520;
	const noteAt = cue(bars.length + 1, 0.8);
	return (
		<Card width={900} pad={50}>
			{show.title ? <div style={{fontSize: 46, fontWeight: 900, letterSpacing: '-0.02em'}}><Rich text={show.title} /></div> : null}
			{show.sub ? <div style={{fontSize: 27, color: t.sub, fontWeight: 600, marginTop: 4}}>{show.sub}</div> : null}
			<div style={{display: 'flex', alignItems: 'flex-end', gap: 26, height: H, marginTop: 40, borderBottom: `3px solid ${t.line}`}}>
				{bars.map((b, i) => {
					const at = cue(i + 1, 0.05 + (0.55 * i) / Math.max(1, bars.length - 1));
					const g = interpolate(frame, [at, at + 22], [0, 1], {...clamp, easing: (x) => 1 - Math.pow(1 - x, 3)});
					const c = b.highlight ? t.accent : tone(t, b.tone || 'sub');
					return (
						<div key={i} style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%'}}>
							<div style={{fontSize: 30, fontWeight: 900, color: b.highlight ? t.accent : t.ink, marginBottom: 10, opacity: g, fontVariantNumeric: 'tabular-nums'}}>{show.prefix || ''}{formatNumber(Number(b.value) * g, show.format, show.decimals || 0)}{show.suffix || ''}</div>
							<div style={{width: '100%', height: ((Number(b.value) || 0) / max) * (H - 70) * g, borderRadius: '18px 18px 6px 6px', background: b.highlight ? `linear-gradient(180deg, ${t.accent}, ${t.accent2})` : `${c}55`, boxShadow: b.highlight ? `0 0 30px ${t.accent}55` : 'none'}} />
						</div>
					);
				})}
			</div>
			<div style={{display: 'flex', gap: 26, marginTop: 14}}>
				{bars.map((b, i) => <div key={i} style={{flex: 1, textAlign: 'center', fontSize: 26, fontWeight: 700, color: t.sub}}>{b.label}</div>)}
			</div>
			{show.note ? <div style={{marginTop: 26, textAlign: 'center', ...popStyle(useIn(noteAt), 16)}}><Chip chip={{text: show.note, icon: show.noteIcon || 'chart', tone: show.noteTone || 'good'}} /></div> : null}
		</Card>
	);
};

// ---------- cta: final call to action ----------
export const Cta: React.FC<SceneProps> = ({show, brand, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const clickAt = cue(1, 0.5);
	const clicked = frame >= clickAt;
	const contacts: any[] = show.contacts || [];
	return (
		<>
			{show.logo !== false && (show.logo || brand.logo) ? <Avatar src={show.logo || brand.logo} text={brand.name} size={150} ring={t.accent} /> : null}
			<div style={{fontSize: show.size || 88, fontWeight: 900, letterSpacing: '-0.035em', lineHeight: 1.04, textAlign: 'center', maxWidth: 960, color: t.onBg, ...popStyle(useIn(2), 30)}}><Rich text={show.title || ''} color={t.onBgAccent} /></div>
			{show.sub ? <div style={{fontSize: 38, fontWeight: 600, color: t.onBgSub, textAlign: 'center', maxWidth: 900, opacity: lerp(frame, 10, 10)}}><Rich text={show.sub} /></div> : null}
			{show.button ? (
				<div style={{position: 'relative'}}>
					<div style={{display: 'inline-flex', alignItems: 'center', gap: 18, padding: '32px 70px', borderRadius: 999, background: clicked ? t.good : t.accent, color: t.glow && !clicked ? '#111' : '#fff', fontSize: 48, fontWeight: 900, boxShadow: `0 18px 44px ${clicked ? t.good : t.accent}66`, transform: `scale(${clicked ? 1 : 1 + 0.035 * Math.sin(frame / 5)})`, ...popStyle(useIn(14), 30)}}>
						{clicked && show.done ? <Icon name="check" size={52} color="#fff" stroke={3.4} /> : <Icon name={show.icon || 'arrow'} size={52} color={t.glow ? '#111' : '#fff'} stroke={3} />}
						{clicked && show.done ? show.done : show.button}
					</div>
					{show.click !== false ? <Cursor from={[640, 260]} to={[330, 70]} arrive={clickAt - 2} click={clickAt} /> : null}
					{show.click !== false ? <Sfx name="click" at={clickAt} volume={0.6} /> : null}
				</div>
			) : null}
			{contacts.length ? (
				<Card width={760} pad={34}>
					{contacts.map((c, i) => (
						<div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, fontSize: 36, fontWeight: 700, marginTop: i ? 20 : 0, opacity: lerp(frame, 20 + i * 5, 8)}}>
							<div style={{width: 68, height: 68, borderRadius: 20, background: `${tone(t, c.tone || 'accent')}1c`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Icon name={c.icon || 'link'} size={38} color={tone(t, c.tone || 'accent')} /></div>
							{c.text}
						</div>
					))}
				</Card>
			) : null}
		</>
	);
};

// ---------- logo: brand intro / outro ----------
export const Logo: React.FC<SceneProps> = ({show, brand}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const p = useIn(2, {damping: 10, stiffness: 90});
	const ring = lerp(frame, 0, 26);
	const name = show.name ?? brand.name;
	return (
		<>
			<div style={{position: 'relative', width: 420, height: 420, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<svg width={420} height={420} style={{position: 'absolute', inset: 0, transform: 'rotate(-90deg)'}}>
					<circle cx={210} cy={210} r={196} fill="none" stroke={t.accent} strokeWidth={8} strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 196 * ring} 2000`} />
				</svg>
				<div style={{transform: `scale(${p})`}}><Avatar src={show.logo || brand.logo} text={name} size={340} /></div>
			</div>
			<div style={{fontSize: show.size || 96, fontWeight: 900, letterSpacing: `${-0.04 + 0.06 * (1 - lerp(frame, 10, 20))}em`, opacity: lerp(frame, 10, 12), textAlign: 'center', color: t.onBg}}><Rich text={name} color={t.onBgAccent} /></div>
			{show.tagline ? <Mono size={30} color={t.onBg === '#ffffff' ? '#fff' : t.accent} style={{opacity: lerp(frame, 22, 12), textAlign: 'center'}}>{show.tagline}</Mono> : null}
			<Sfx name="ding" at={6} volume={0.3} />
		</>
	);
};

// ---------- clip: your own video footage in a frame ----------
export const Clip: React.FC<SceneProps> = ({show}) => {
	const t = useTheme();
	const {fps} = useVideoConfig();
	const phone = show.frame === 'phone';
	const w = phone ? 500 : show.width || 940;
	const h = phone ? 980 : show.height || 760;
	const src = /^https?:/.test(show.src) ? show.src : staticFile(show.src);
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon || 'eye'} tone={show.badgeTone} at={2} />
			<div style={{width: w, height: h, borderRadius: phone ? 70 : 32, overflow: 'hidden', boxShadow: t.shadow, border: phone ? '16px solid #0b0d12' : `3px solid ${t.border}`, background: '#000'}}>
				<OffthreadVideo src={src} muted={show.muted !== false} volume={show.volume ?? 1} trimBefore={Math.round((show.start || 0) * fps)} style={{width: '100%', height: '100%', objectFit: show.fit || 'cover'}} />
			</div>
			{show.caption ? <div style={{fontSize: 36, fontWeight: 700, textAlign: 'center', maxWidth: 920, color: t.onBg}}><Rich text={show.caption} /></div> : null}
		</>
	);
};
