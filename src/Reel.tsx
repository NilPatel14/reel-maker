import React, {useMemo} from 'react';
import {AbsoluteFill, Html5Audio, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {SCENES} from './scenes';
import type {Brand, Chunk, ReelData, SceneData} from './types';
import {Avatar, clamp, FONT, lerp, Look, makeTheme, MONO, Picture, Sfx, ThemeContext, useIn, useTheme} from './ui';

// Scenes are laid out on a 1080 x STAGE_H canvas and scaled to fit the stage area of each format.
const STAGE_H = 1080;

type Layout = {headerTop: number; captionY: number; captionAnchor: 'top' | 'center'; stageTop: number; stageHeight: number; scale: number; captionSize: number};

const layoutFor = (w: number, h: number, look: Look): Layout => {
	const portrait = h > w * 1.3;
	if (portrait) {
		return look.captions === 'card'
			? {headerTop: 176, captionY: 290, captionAnchor: 'top', stageTop: 520, stageHeight: 1040, scale: 1, captionSize: 64}
			: {headerTop: 70, captionY: 1470, captionAnchor: 'center', stageTop: 190, stageHeight: 1150, scale: 1, captionSize: 74};
	}
	const card = look.captions === 'card';
	const stageTop = card ? 250 : 40;
	const stageHeight = h - stageTop - (card ? 30 : 190);
	return {headerTop: 30, captionY: card ? 128 : h - 110, captionAnchor: card ? 'top' : 'center', stageTop, stageHeight, scale: Math.min(1, stageHeight / STAGE_H), captionSize: card ? 52 : 60};
};

// ---------- backgrounds ----------
const rand = (seed: number) => () => {
	seed = (seed * 16807) % 2147483647;
	return (seed - 1) / 2147483646;
};

type Line = {pts: [number, number][]; color: string; period: number; offset: number; len: number};

const makeLines = (w: number, h: number): Line[] => {
	const r = rand(11);
	const colors = ['#22d3ee', '#34d399', '#a78bfa', '#38bdf8'];
	const portrait = h > w;
	const zones = portrait ? [[40, 0.245 * h], [0.78 * h, h - 40]] : [[30, h * 0.3], [h * 0.7, h - 30]];
	const lines: Line[] = [];
	for (let i = 0; i < 14; i++) {
		const [y0, y1] = zones[i % 2];
		const left = i % 4 < 2;
		let x = left ? -10 : w + 10;
		let y = y0 + r() * (y1 - y0);
		const pts: [number, number][] = [[x, y]];
		const dir = left ? 1 : -1;
		const steps = 3 + Math.floor(r() * 2);
		for (let s = 0; s < steps; s++) {
			if (s % 2 === 0) x += dir * (70 + r() * 190);
			else {
				const d = (40 + r() * 120) * (r() > 0.5 ? 1 : -1);
				x += dir * Math.abs(d);
				y += d;
			}
			pts.push([x, y]);
		}
		let len = 0;
		for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
		lines.push({pts, color: colors[i % colors.length], period: 110 + Math.floor(r() * 90), offset: Math.floor(r() * 200), len});
	}
	return lines;
};

const pointAt = (line: Line, t: number): [number, number] => {
	let d = t * line.len;
	for (let k = 1; k < line.pts.length; k++) {
		const [ax, ay] = line.pts[k - 1];
		const [bx, by] = line.pts[k];
		const seg = Math.hypot(bx - ax, by - ay);
		if (d <= seg) return [ax + ((bx - ax) * d) / seg, ay + ((by - ay) * d) / seg];
		d -= seg;
	}
	return line.pts[line.pts.length - 1];
};

const IsoStack: React.FC<{x: number; y: number; s: number; n: number; phase: number}> = ({x, y, s, n, phase}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const bob = Math.sin((frame + phase) / 40) * 8;
	const [top, left, right, edge] = t.mode === 'light' ? ['#f1efff', '#dcd6fb', '#c9c1f6', '#b4aaf0'] : ['#252c55', '#1a2044', '#141936', '#3b4486'];
	const w = 60 * s;
	const h = 34 * s;
	return (
		<svg style={{position: 'absolute', left: x - w, top: y - h * 2 + bob, overflow: 'visible'}} width={w * 2} height={h * 4}>
			{Array.from({length: n}, (_, i) => (
				<g key={i} transform={`translate(0 ${h * 2 - i * h * 0.95})`} stroke={edge} strokeWidth={1.5} strokeLinejoin="round">
					<path d={`M0 ${h / 2} L${w} ${h} L${w} ${h * 1.75} L0 ${h * 1.25} Z`} fill={left} />
					<path d={`M${w * 2} ${h / 2} L${w} ${h} L${w} ${h * 1.75} L${w * 2} ${h * 1.25} Z`} fill={right} />
					<path d={`M0 ${h / 2} L${w} 0 L${w * 2} ${h / 2} L${w} ${h} Z`} fill={top} />
					<path d={`M${w * 0.35} ${h * 1.05} L${w * 0.8} ${h * 1.28}`} stroke="#22d3ee" strokeWidth={3} opacity={0.7} />
				</g>
			))}
		</svg>
	);
};

const Circuits: React.FC = () => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const {width: w, height: h} = useVideoConfig();
	const lines = useMemo(() => makeLines(w, h), [w, h]);
	return (
		<>
			<AbsoluteFill style={{backgroundImage: `radial-gradient(circle, ${t.mode === 'light' ? 'rgba(100,116,139,.16)' : 'rgba(148,163,184,.10)'} 2px, transparent 2.6px)`, backgroundSize: '46px 46px', backgroundPosition: `${(frame * 0.15) % 46}px ${(frame * 0.3) % 46}px`}} />
			<svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
				{lines.map((l, i) => {
					const [px, py] = pointAt(l, ((frame + l.offset) % l.period) / l.period);
					const end = l.pts[l.pts.length - 1];
					return (
						<g key={i}>
							<polyline points={l.pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={l.color} strokeWidth={3.2} strokeLinejoin="round" opacity={0.5} />
							<circle cx={end[0]} cy={end[1]} r={7} fill={t.card} stroke={l.color} strokeWidth={3} opacity={0.8} />
							<circle cx={px} cy={py} r={9} fill={l.color} opacity={0.35} />
							<circle cx={px} cy={py} r={4.5} fill={l.color} />
						</g>
					);
				})}
			</svg>
			<IsoStack x={w * 0.07} y={h * 0.08} s={1.5} n={3} phase={0} />
			<IsoStack x={w * 0.93} y={h * 0.05} s={1.1} n={2} phase={30} />
			<IsoStack x={w * 0.89} y={h * 0.885} s={1.4} n={2} phase={60} />
			<IsoStack x={w * 0.11} y={h * 0.93} s={1.2} n={1} phase={90} />
		</>
	);
};

const Stars: React.FC = () => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const {width: w, height: h} = useVideoConfig();
	const stars = useMemo(() => {
		const r = rand(5);
		return Array.from({length: 140}, () => ({x: r() * w, y: r() * h, s: 1 + r() * 2.4, tw: r() * 6.28, sp: 0.1 + r() * 0.35}));
	}, [w, h]);
	return (
		<>
			<AbsoluteFill style={{background: `radial-gradient(ellipse 80% 45% at 50% 40%, ${t.accent}2e, transparent 70%)`}} />
			<AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(255,255,255,.035) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.035) 2px, transparent 2px)', backgroundSize: '90px 90px', backgroundPosition: `0 ${(frame * 0.4) % 90}px`, maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)'}} />
			<svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
				{stars.map((s, i) => (
					<circle key={i} cx={s.x} cy={(s.y - frame * s.sp + h) % h} r={s.s} fill="#fff" opacity={0.25 + 0.5 * Math.abs(Math.sin(frame / 25 + s.tw))} />
				))}
			</svg>
		</>
	);
};

const Mesh: React.FC = () => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const {width: w, height: h} = useVideoConfig();
	const blob = (x: number, y: number, c: string, i: number, size = 0.9) => (
		<div key={i} style={{position: 'absolute', left: x * w + Math.sin(frame / 70 + i * 2) * w * 0.08 - (w * size) / 2, top: y * h + Math.cos(frame / 80 + i) * h * 0.05 - (w * size) / 2, width: w * size, height: w * size, borderRadius: '50%', background: c, filter: `blur(${w * 0.12}px)`, opacity: 0.85}} />
	);
	return (
		<AbsoluteFill style={{background: t.accent2, overflow: 'hidden'}}>
			{blob(0.15, 0.15, t.accent, 0)}
			{blob(0.9, 0.45, '#ec4899', 1, 0.8)}
			{blob(0.2, 0.85, '#f59e0b', 2, 0.85)}
			{blob(0.75, 0.95, t.accent, 3, 0.7)}
			<AbsoluteFill style={{backgroundImage: 'radial-gradient(circle, rgba(255,255,255,.18) 1.6px, transparent 2px)', backgroundSize: '40px 40px'}} />
		</AbsoluteFill>
	);
};

const Background: React.FC<{brand: Brand; look: Look}> = ({brand, look}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	if (brand.background) {
		return (
			<AbsoluteFill>
				<Picture src={brand.background} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.04 + 0.03 * Math.sin(frame / 200)})`}} />
			</AbsoluteFill>
		);
	}
	return (
		<AbsoluteFill style={{background: t.mode === 'light' ? `linear-gradient(172deg, ${t.bg1} 0%, ${t.bg1} 45%, ${t.bg2} 100%)` : `linear-gradient(180deg, ${t.bg1}, ${t.bg2})`}}>
			{look.background === 'circuits' ? <Circuits /> : null}
			{look.background === 'stars' ? <Stars /> : null}
			{look.background === 'mesh' ? <Mesh /> : null}
		</AbsoluteFill>
	);
};

// ---------- header ----------
const headerText = (brand: Brand) => brand.header || [brand.name, brand.series, brand.day != null && brand.day !== '' ? `Day ${brand.day}` : null].filter(Boolean).join(' · ');

const Header: React.FC<{brand: Brand; look: Look; layout: Layout}> = ({brand, look, layout}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const p = useIn(2);
	if (look.header === 'none') return null;
	if (look.header === 'handle') {
		return (
			<div style={{position: 'absolute', top: layout.headerTop, left: 40, display: 'flex', alignItems: 'center', gap: 14, padding: '10px 24px', borderRadius: 999, background: 'rgba(15,17,24,.75)', border: '2px solid rgba(255,255,255,.12)', color: '#e5e7eb', fontSize: 26, fontWeight: 700, opacity: p}}>
				<div style={{width: 14, height: 14, borderRadius: 99, background: t.accent, opacity: 0.5 + 0.5 * Math.abs(Math.sin(frame / 12)), boxShadow: `0 0 12px ${t.accent}`}} />
				{brand.handle || brand.name}
			</div>
		);
	}
	return (
		<div style={{position: 'absolute', top: layout.headerTop, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: p, transform: `translateY(${(1 - p) * -30}px)`}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '10px 30px 10px 10px', borderRadius: 999, background: t.mode === 'light' ? 'rgba(255,255,255,.94)' : 'rgba(17,24,39,.92)', border: `3px solid ${t.accent}`, boxShadow: `0 0 0 6px ${t.accent}1a, 0 12px 30px rgba(15,23,42,.12)`}}>
				<Avatar src={brand.logo} text={brand.name} size={58} />
				<div style={{fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: '0.26em', textTransform: 'uppercase', color: t.ink, whiteSpace: 'nowrap'}}>{headerText(brand)}</div>
				<div style={{width: 14, height: 14, borderRadius: 99, background: t.accent, opacity: 0.4 + 0.6 * Math.abs(Math.sin(frame / 12))}} />
			</div>
		</div>
	);
};

const Progress: React.FC = () => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const {durationInFrames} = useVideoConfig();
	return <div style={{position: 'absolute', top: 0, left: 0, height: 8, width: `${(frame / durationInFrames) * 100}%`, background: t.accent, boxShadow: `0 0 16px ${t.accent}`}} />;
};

// ---------- captions ----------
// Steady-caption rules:
//  - a chunk replaces the previous one exactly when its first word is spoken, so there is never an empty frame;
//  - while a chunk is on screen its words only ever get brighter (nothing fades out and back in);
//  - the card never squashes; when the text changes, the old card's shape fades out underneath the new one.
const FADE = 5;

const CardChunk: React.FC<{chunk: Chunk; layout: Layout; look: Look; opacity: number; scale: number; ghost?: boolean}> = ({chunk, layout, look, opacity, scale, ghost}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 0, display: 'flex', justifyContent: 'center', opacity, transform: `scale(${scale})`}}>
			<div style={{maxWidth: 960, minWidth: 360, boxSizing: 'border-box', padding: '26px 50px 30px', borderRadius: 32, background: t.card, boxShadow: t.shadow, border: `2px solid ${t.border}`, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: layout.captionSize, lineHeight: 1.18, letterSpacing: '-0.015em', color: t.ink, textTransform: look.uppercase ? 'uppercase' : 'none'}}>
				{chunk.words.map((w, i) => {
					// 0 = not spoken yet (shown faded, like the reference reel), 1 = spoken.
					const lit = Math.max(i === 0 ? 0.6 : 0, interpolate(frame - w.at, [0, 3], [0, 1], clamp));
					return (
						<span key={i} style={{display: 'inline-block', marginRight: i === chunk.words.length - 1 ? 0 : '0.26em', color: w.hl ? t.accent : t.ink, opacity: ghost ? 0 : 0.26 + 0.74 * lit}}>
							{w.text}
						</span>
					);
				})}
			</div>
		</div>
	);
};

const BoldChunk: React.FC<{chunk: Chunk; layout: Layout; look: Look}> = ({chunk, layout, look}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	return (
		<div style={{textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: layout.captionSize, lineHeight: 1.25, letterSpacing: '0.01em', color: '#fff', textTransform: look.uppercase ? 'uppercase' : 'none', textShadow: '0 4px 18px rgba(0,0,0,.55)'}}>
			{chunk.words.map((w, i) => {
				const local = frame - w.at;
				// Hidden until spoken, then appears at once (60%) and settles to full - never blinks.
				const p = local < 0 ? 0 : interpolate(local, [0, 3], [0.6, 1], clamp);
				const pop = w.hl && local >= 0 ? 1 + 0.12 * Math.max(0, 1 - local / 6) : 1;
				return (
					<span key={i} style={{display: 'inline-block', margin: '0 0.14em', opacity: p, transform: `translateY(${(1 - p) * 12}px) scale(${pop})`, ...(w.hl ? {background: t.accent, color: t.mode === 'dark' || t.glow ? '#111' : '#fff', padding: '0 0.22em', borderRadius: '0.18em', textShadow: 'none', boxShadow: `0 0 24px ${t.accent}88`} : {})}}>
						{w.text}
					</span>
				);
			})}
		</div>
	);
};

const Captions: React.FC<{chunks: Chunk[]; look: Look; layout: Layout}> = ({chunks, look, layout}) => {
	const frame = useCurrentFrame();
	if (look.captions === 'none') return null;
	const idx = chunks.findIndex((c) => frame >= c.from && frame < c.to);
	const pos: React.CSSProperties = layout.captionAnchor === 'top' ? {top: layout.captionY} : {top: layout.captionY, transform: 'translateY(-50%)'};

	if (look.captions === 'bold') {
		if (idx < 0) return null;
		return (
			<div style={{position: 'absolute', left: 30, right: 30, display: 'flex', justifyContent: 'center', ...pos}}>
				<BoldChunk chunk={chunks[idx]} layout={layout} look={look} />
			</div>
		);
	}

	const items: React.ReactNode[] = [];
	const ended = chunks.findIndex((c) => frame >= c.to && frame < c.to + FADE);
	if (ended >= 0 && ended !== idx) {
		const handover = idx >= 0 && chunks[idx].from === chunks[ended].to;
		// Handover: only the old card's shape fades under the new card. Pause: the old card fades out whole.
		items.push(<CardChunk key={`o${ended}`} chunk={chunks[ended]} layout={layout} look={look} opacity={1 - (frame - chunks[ended].to) / FADE} scale={1} ghost={handover} />);
	}
	if (idx >= 0) {
		const contiguous = idx > 0 && chunks[idx - 1].to === chunks[idx].from;
		const p = contiguous ? 1 : interpolate(frame - chunks[idx].from, [0, FADE], [0, 1], clamp);
		items.push(<CardChunk key={`c${idx}`} chunk={chunks[idx]} layout={layout} look={look} opacity={p} scale={0.95 + 0.05 * p} />);
	}
	return <div style={{position: 'absolute', left: 0, right: 0, ...pos}}>{items}</div>;
};

// ---------- one scene ----------
const Stage: React.FC<{scene: SceneData; brand: Brand; look: Look; layout: Layout; last: boolean}> = ({scene, brand, look, layout, last}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const p = useIn(0, {damping: 16, stiffness: 120});
	const out = last ? 0 : interpolate(frame, [scene.duration - 7, scene.duration], [0, 1], clamp);
	const Comp = SCENES[scene.type];
	const speech = Math.max(1, scene.speechEnd - scene.audioFrom);
	const cue = (n: number, frac: number) => scene.cues[n] ?? Math.round(scene.audioFrom + frac * speech);
	const tilt = look.tilt && scene.show.tilt !== false;
	const sway = tilt ? interpolate(frame, [0, scene.duration], [-1, 1]) : 0;
	const transform3d = tilt ? `perspective(2200px) rotateX(${7 - 3 * p}deg) rotateY(${-9 * sway}deg) rotateZ(${-1.2 * sway}deg)` : '';
	return (
		<AbsoluteFill>
			<div style={{position: 'absolute', top: layout.stageTop, left: 0, right: 0, height: layout.stageHeight, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<div style={{width: 1080, height: STAGE_H * (layout.scale < 1 ? 1 : layout.stageHeight / STAGE_H), flexShrink: 0, transform: `scale(${layout.scale})`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
					<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34, fontFamily: FONT, color: t.ink, opacity: Math.min(1, p * 1.5) * (1 - out), transform: `${transform3d} translateY(${(1 - p) * 70 - out * 40}px) scale(${(0.94 + 0.06 * p) * (1 - out * 0.04)})`}}>
						{Comp ? (
							<Comp show={scene.show} scene={scene} brand={brand} cue={cue} />
						) : (
							<div style={{padding: 40, background: '#fee2e2', color: '#991b1b', borderRadius: 24, fontSize: 36}}>Unknown scene type “{scene.type}”</div>
						)}
					</div>
				</div>
			</div>
			{scene.audio ? (
				<Sequence from={scene.audioFrom} layout="none">
					<Html5Audio src={staticFile(scene.audio)} />
				</Sequence>
			) : null}
			{brand.sfx !== false && scene.index > 0 ? <Sfx name="whoosh" at={0} volume={0.22} /> : null}
		</AbsoluteFill>
	);
};

export const Reel: React.FC<{reel: ReelData}> = ({reel}) => {
	const {width, height, durationInFrames} = useVideoConfig();
	const theme = useMemo(() => makeTheme(reel.brand, reel.look), [reel.brand, reel.look]);
	const layout = useMemo(() => layoutFor(width, height, reel.look), [width, height, reel.look]);
	return (
		<ThemeContext.Provider value={theme}>
			<AbsoluteFill style={{fontFamily: FONT, background: theme.bg1}}>
				<Background brand={reel.brand} look={reel.look} />
				{reel.scenes.map((scene, i) => (
					<Sequence key={i} from={scene.from} durationInFrames={scene.duration} name={`${i + 1}. ${scene.type}`}>
						<Stage scene={scene} brand={reel.brand} look={reel.look} layout={layout} last={i === reel.scenes.length - 1} />
					</Sequence>
				))}
				<Header brand={reel.brand} look={reel.look} layout={layout} />
				<Captions chunks={reel.chunks} look={reel.look} layout={layout} />
				{reel.look.progress ? <Progress /> : null}
				{reel.music ? (
					<Html5Audio src={staticFile(reel.music.src)} loop volume={(f) => reel.music!.volume * interpolate(f, [0, 20, durationInFrames - 45, durationInFrames], [0, 1, 1, 0], clamp)} />
				) : null}
			</AbsoluteFill>
		</ThemeContext.Provider>
	);
};
