// Shared look: theme, fonts, animation helpers, icons and small building blocks.
import React from 'react';
import {Easing, Html5Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadMono} from '@remotion/google-fonts/JetBrainsMono';
import {loadFont as loadDeva} from '@remotion/google-fonts/NotoSansDevanagari';
import type {Brand} from './types';

const inter = loadInter('normal', {weights: ['500', '600', '700', '800', '900'], subsets: ['latin', 'latin-ext']});
const mono = loadMono('normal', {weights: ['500', '700'], subsets: ['latin']});
const deva = loadDeva('normal', {weights: ['600', '800'], subsets: ['devanagari']});

export const FONT = `${inter.fontFamily}, ${deva.fontFamily}, "Noto Color Emoji", sans-serif`;
export const MONO = `${mono.fontFamily}, monospace`;

// ---------- theme ----------
export type Theme = {
	mode: 'light' | 'dark';
	bg1: string;
	bg2: string;
	card: string;
	ink: string;
	sub: string;
	line: string;
	soft: string;
	shadow: string;
	accent: string;
	accent2: string;
	good: string;
	bad: string;
	warn: string;
	dark: string;
	border: string;
	glow: boolean;
	onBg: string; // text placed straight on the background (not in a card)
	onBgSub: string;
	onBgAccent: string; // highlight colour for text on the background
};

export const makeTheme = (brand: Brand, look?: Look): Theme => {
	const accent = brand.accent || '#2563eb';
	const accent2 = brand.accent2 || '#4f46e5';
	let t: Theme;
	if (brand.theme === 'dark') {
		t = {mode: 'dark', bg1: '#060912', bg2: '#0f1630', card: '#111827', ink: '#f8fafc', sub: '#94a3b8', line: '#243047', soft: '#1b2438', shadow: '0 24px 60px rgba(0,0,0,.55), 0 2px 8px rgba(0,0,0,.4)', accent, accent2, good: '#22c55e', bad: '#f87171', warn: '#fbbf24', dark: '#020617', border: '#243047', glow: false, onBg: '#f8fafc', onBgSub: '#cbd5e1', onBgAccent: accent};
	} else {
		t = {mode: 'light', bg1: '#fbf8f2', bg2: '#f2efff', card: '#ffffff', ink: '#0f172a', sub: '#64748b', line: '#e6e9f0', soft: '#f3f5fa', shadow: '0 24px 60px rgba(30,41,59,.13), 0 3px 10px rgba(30,41,59,.07)', accent, accent2, good: '#16a34a', bad: '#e5484d', warn: '#f59e0b', dark: '#0b1022', border: 'rgba(15,23,42,.05)', glow: false, onBg: '#0f172a', onBgSub: '#64748b', onBgAccent: accent};
	}
	if (look?.glow) {
		// Neon look: near-black cards with an accent outline and glow.
		t = {...t, card: brand.theme === 'dark' ? '#0d0f15' : t.card, border: `${accent}99`, shadow: `0 0 0 1px ${accent}40, 0 0 46px ${accent}66, 0 0 140px ${accent}26, 0 30px 80px rgba(0,0,0,.55)`, glow: true};
	}
	if (look?.background === 'mesh' && !brand.background) t = {...t, onBg: '#ffffff', onBgSub: 'rgba(255,255,255,.88)', onBgAccent: '#fde047'};
	return t;
};

/** Whole-video style, resolved by the build script from a preset (clean / glow / bold) plus overrides. */
export type Look = {
	name: string;
	captions: 'card' | 'bold' | 'none';
	header: 'pill' | 'handle' | 'none';
	background: 'circuits' | 'stars' | 'mesh' | 'plain';
	tilt: boolean;
	glow: boolean;
	progress: boolean;
	uppercase: boolean;
};

export const ThemeContext = React.createContext<Theme>(makeTheme({name: ''}));
export const useTheme = () => React.useContext(ThemeContext);

export const tone = (t: Theme, name?: string) =>
	({good: t.good, bad: t.bad, warn: t.warn, accent: t.accent, accent2: t.accent2, dark: t.dark, sub: t.sub})[name || 'accent'] || name || t.accent;

// ---------- animation ----------
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);

/** 0 -> 1 spring that starts at frame `at`. */
export const useIn = (at = 0, config: {damping?: number; stiffness?: number; mass?: number} = {}) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - at, fps, config: {damping: 15, stiffness: 150, mass: 0.7, ...config}});
};

export const lerp = (frame: number, at: number, dur: number, from = 0, to = 1) =>
	interpolate(frame, [at, at + Math.max(1, dur)], [from, to], {...clamp, easing: easeOut});

/** Style for something that pops in at frame `at`. */
export const popStyle = (p: number, lift = 30): React.CSSProperties => ({
	opacity: Math.min(1, p * 1.6),
	transform: `translateY(${(1 - p) * lift}px) scale(${0.85 + 0.15 * p})`,
});

export const formatNumber = (n: number, format = 'en-IN', decimals = 0) =>
	format === 'plain' ? n.toFixed(decimals) : new Intl.NumberFormat(format, {maximumFractionDigits: decimals, minimumFractionDigits: decimals}).format(n);

// ---------- rich text: *highlight* ----------
export const Rich: React.FC<{text: string; color?: string; under?: boolean}> = ({text, color, under}) => {
	const t = useTheme();
	const parts = String(text).split(/(\*[^*]+\*)/g).filter(Boolean);
	return (
		<>
			{parts.map((p, i) =>
				p.startsWith('*') && p.endsWith('*') ? (
					<span key={i} style={{color: color || t.accent, position: 'relative', whiteSpace: 'nowrap'}}>
						{p.slice(1, -1)}
						{under ? <span style={{position: 'absolute', left: 0, right: 0, bottom: '-0.06em', height: '0.12em', borderRadius: 99, background: color || t.accent, opacity: 0.35}} /> : null}
					</span>
				) : (
					<span key={i}>{p}</span>
				),
			)}
		</>
	);
};

// ---------- icons (24x24, stroke) ----------
const PATHS: Record<string, React.ReactNode> = {
	check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
	x: <path d="M6 6l12 12M18 6L6 18" />,
	plus: <path d="M12 5v14M5 12h14" />,
	arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
	bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" fill="currentColor" stroke="none" />,
	star: <path d="M12 2.8l2.8 6.1 6.7.7-5 4.5 1.4 6.6L12 17.3l-5.9 3.4 1.4-6.6-5-4.5 6.7-.7z" fill="currentColor" stroke="none" />,
	shield: (
		<>
			<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z" />
			<path d="M9 12l2 2 4-4" />
		</>
	),
	user: (
		<>
			<circle cx="12" cy="8" r="4" />
			<path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
		</>
	),
	users: (
		<>
			<circle cx="9" cy="8" r="3.5" />
			<path d="M2 20c0-3.9 3.1-6.2 7-6.2s7 2.3 7 6.2" />
			<path d="M16 4.6a3.5 3.5 0 010 6.8M18 14c2.4.6 4 2.6 4 6" />
		</>
	),
	bank: <path d="M3 9l9-5 9 5M5 10v8M9.7 10v8M14.3 10v8M19 10v8M3 20.5h18" />,
	globe: (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" />
		</>
	),
	server: (
		<>
			<rect x="4" y="3.5" width="16" height="7" rx="2" />
			<rect x="4" y="13.5" width="16" height="7" rx="2" />
			<path d="M8 7h.01M8 17h.01" strokeWidth="3" />
		</>
	),
	terminal: (
		<>
			<rect x="3" y="4" width="18" height="16" rx="3" />
			<path d="M7 9l3 3-3 3M12.5 15h4.5" />
		</>
	),
	code: <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4l-3 16" />,
	heart: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.2a4.3 4.3 0 017.5 2.6C19.5 15.4 12 20 12 20z" fill="currentColor" stroke="none" />,
	lock: (
		<>
			<rect x="5" y="11" width="14" height="10" rx="2.5" />
			<path d="M8 11V8a4 4 0 018 0v3" />
		</>
	),
	rupee: <path d="M7 4.5h10M7 9h10M7.5 4.5c4.5 0 6.8 1.5 6.8 4.3s-2.3 4.3-6.8 4.3L15 20" />,
	chart: <path d="M4 20V11M10 20V5M16 20v-7M21 20.5H3" />,
	box: <path d="M3 7.5l9-4.5 9 4.5-9 4.5-9-4.5zM3 7.5v9l9 4.5 9-4.5v-9M12 12v9" />,
	database: (
		<>
			<ellipse cx="12" cy="5.5" rx="8" ry="2.8" />
			<path d="M4 5.5v13c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8v-13M4 12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8" />
		</>
	),
	sparkles: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2 2.2.8-2.2.8L19 22l-.8-2.2-2.2-.8 2.2-.8z" fill="currentColor" stroke="none" />,
	message: <path d="M4 5h16v11H9l-5 4V5z" />,
	book: <path d="M5 4.5A1.5 1.5 0 016.5 3H19v15H6.5A1.5 1.5 0 005 19.5v-15zM5 19.5A1.5 1.5 0 006.5 21H19" />,
	fork: (
		<>
			<circle cx="6" cy="5" r="2" />
			<circle cx="18" cy="5" r="2" />
			<circle cx="12" cy="19" r="2" />
			<path d="M6 7v2a3 3 0 003 3h6a3 3 0 003-3V7M12 12v5" />
		</>
	),
	eye: (
		<>
			<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
			<circle cx="12" cy="12" r="3" />
		</>
	),
	clock: (
		<>
			<circle cx="12" cy="12" r="9" />
			<path d="M12 7v5l3 2" />
		</>
	),
	gift: <path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7zm0 0c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7z" />,
	phone: (
		<>
			<rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
			<path d="M11 18h2" />
		</>
	),
	qr: <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2v2M18 17v3h2" />,
	cart: <path d="M3 4h2.5l2.2 11h10.8L21 7.5H6.4M9 20h.01M17 20h.01" />,
	settings: (
		<>
			<circle cx="12" cy="12" r="3" />
			<path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
		</>
	),
	mail: (
		<>
			<rect x="3" y="5" width="18" height="14" rx="2.5" />
			<path d="M3.5 6.5l8.5 6.5 8.5-6.5" />
		</>
	),
	link: <path d="M10 14a4.5 4.5 0 006.4 0l3-3a4.5 4.5 0 00-6.4-6.4l-1 1M14 10a4.5 4.5 0 00-6.4 0l-3 3a4.5 4.5 0 006.4 6.4l1-1" />,
	rocket: <path d="M5 15c-1.5 1.5-2 5-2 5s3.5-.5 5-2M9 13l2 2M14.5 4.5C17 2 21 3 21 3s1 4-1.5 6.5L13 16l-5-5 6.5-6.5zM8 11l-3.5-.5L7 8h4M13 16l.5 3.5L16 17v-4" />,
	flame: <path d="M12 21c-4 0-7-2.8-7-6.6 0-3.6 2.5-5.4 3.7-8.4.6 2 1.8 3 2.8 3.4C11.5 6 13 4 15 3c-.3 2.8 4 5.8 4 11.4 0 3.8-3 6.6-7 6.6z" />,
	warning: <path d="M12 3.5l9.5 16.5h-19zM12 10v4.5M12 17.5h.01" />,
	cloud: <path d="M7 18.5a4.5 4.5 0 01-.6-9A6 6 0 0118 8a4.3 4.3 0 01-.5 10.5z" />,
};

export const Icon: React.FC<{name?: string; size?: number; color?: string; stroke?: number; style?: React.CSSProperties}> = ({name, size = 40, color = 'currentColor', stroke = 2.2, style}) => {
	if (!name) return null;
	const path = PATHS[name];
	if (!path) return <span style={{fontSize: size * 0.9, lineHeight: 1, ...style}}>{name}</span>; // emoji or text
	return (
		<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" style={{color, flexShrink: 0, ...style}}>
			{path}
		</svg>
	);
};

// ---------- building blocks ----------
export const Card: React.FC<{children: React.ReactNode; width?: number | string; pad?: number; style?: React.CSSProperties; dark?: boolean}> = ({children, width = 820, pad = 48, style, dark}) => {
	const t = useTheme();
	return (
		<div style={{width, boxSizing: 'border-box', padding: pad, borderRadius: 40, background: dark ? t.dark : t.card, color: dark ? '#f8fafc' : t.ink, boxShadow: t.shadow, border: `2px solid ${dark ? '#1e293b' : t.border}`, position: 'relative', ...style}}>
			{children}
		</div>
	);
};

/** Small uppercase monospace label, e.g. "EVERY MONTH". */
export const Mono: React.FC<{children: React.ReactNode; color?: string; size?: number; style?: React.CSSProperties}> = ({children, color, size = 24, style}) => {
	const t = useTheme();
	return <div style={{fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: '0.28em', textTransform: 'uppercase', color: color || t.accent, ...style}}>{children}</div>;
};

export type ChipSpec = string | {text: string; tone?: string; icon?: string; outline?: boolean};

/** Coloured pill: "100% FREE", "OPEN SOURCE"... */
export const Chip: React.FC<{chip: ChipSpec; p?: number; size?: number; defaultTone?: string}> = ({chip, p = 1, size = 26, defaultTone = 'accent2'}) => {
	const t = useTheme();
	const c = typeof chip === 'string' ? {text: chip} : chip;
	const color = tone(t, c.tone || defaultTone);
	const outline = c.outline;
	return (
		<div style={{display: 'inline-flex', alignItems: 'center', gap: 12, padding: `${size * 0.5}px ${size * 0.95}px`, borderRadius: 999, background: outline ? 'transparent' : color, color: outline ? color : '#fff', border: `3px solid ${color}`, fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: '0.12em', textTransform: 'uppercase', boxShadow: outline ? 'none' : `0 10px 24px ${color}44`, whiteSpace: 'nowrap', ...popStyle(p, 16)}}>
			{c.icon ? <Icon name={c.icon} size={size * 1.15} color={outline ? color : '#fff'} stroke={2.6} /> : <span style={{width: size * 0.5, height: size * 0.5, borderRadius: 99, background: outline ? color : '#fff', display: 'inline-block'}} />}
			{c.text}
		</div>
	);
};

/** Pill above a card: "⚡ SELF-HOSTED UPI GATEWAY". */
export const Badge: React.FC<{text?: string; icon?: string; tone?: string; at?: number}> = ({text, icon = 'bolt', tone: tn = 'accent2', at = 0}) => {
	const p = useIn(at);
	if (!text) return null;
	return <Chip chip={{text, icon, tone: tn}} p={p} size={25} />;
};

/** Image from public/ (paths are resolved by the build script). */
export const Picture: React.FC<{src: string; style?: React.CSSProperties}> = ({src, style}) => (
	<Img src={/^https?:/.test(src) ? src : staticFile(src)} style={{display: 'block', ...style}} />
);

/** Round avatar: an image or initials. */
export const Avatar: React.FC<{src?: string | null; text?: string; size?: number; icon?: string; ring?: string}> = ({src, text, size = 96, icon, ring}) => {
	const t = useTheme();
	const style: React.CSSProperties = {width: size, height: size, borderRadius: '50%', flexShrink: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: ring ? `0 0 0 ${Math.round(size * 0.05)}px ${ring}` : undefined};
	if (src) return <div style={style}><Picture src={src} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>;
	if (icon) return <div style={{...style, background: `${t.accent2}1f`}}><Icon name={icon} size={size * 0.5} color={t.accent2} /></div>;
	return (
		<div style={{...style, background: `linear-gradient(135deg, ${t.accent}, ${t.accent2})`, color: '#fff', fontWeight: 900, fontSize: size * 0.38, letterSpacing: '-0.02em'}}>
			{(text || '?').slice(0, 2).toUpperCase()}
		</div>
	);
};

/** Mouse pointer that glides from `from` to `to` and clicks at frame `click`. */
export const Cursor: React.FC<{from: [number, number]; to: [number, number]; arrive: number; click: number}> = ({from, to, arrive, click}) => {
	const frame = useCurrentFrame();
	const start = arrive - 16;
	const move = lerp(frame, start, 16);
	const x = from[0] + (to[0] - from[0]) * move;
	const y = from[1] + (to[1] - from[1]) * move;
	const press = frame >= click && frame < click + 5 ? 0.85 : 1;
	const ring = lerp(frame, click, 14);
	const visible = interpolate(frame, [start - 4, start + 2], [0, 1], clamp);
	return (
		<div style={{position: 'absolute', left: x, top: y, zIndex: 20, opacity: visible, pointerEvents: 'none'}}>
			{frame >= click ? <div style={{position: 'absolute', left: -40 * ring, top: -40 * ring, width: 80 * ring, height: 80 * ring, borderRadius: '50%', border: '4px solid rgba(37,99,235,.6)', opacity: 1 - ring}} /> : null}
			<svg width="54" height="54" viewBox="0 0 24 24" style={{transform: `scale(${press})`, transformOrigin: '0 0', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,.35))'}}>
				<path d="M4 2.5l15 9.2-6.6 1.3 3.9 7.3-2.6 1.4-3.9-7.3L4 19.5z" fill="#111827" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" />
			</svg>
		</div>
	);
};

export const sfx = (name: string) => staticFile(`sfx/${name}.wav`);

/** Plays a sound effect at a frame (relative to the current Sequence). */
export const Sfx: React.FC<{name: string; at: number; volume?: number}> = ({name, at, volume = 0.5}) => (
	<Sequence from={Math.max(0, Math.round(at))} durationInFrames={45} layout="none">
		<Html5Audio src={sfx(name)} volume={volume} />
	</Sequence>
);
