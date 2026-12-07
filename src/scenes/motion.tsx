// Scenes with movement or interaction: flow, event, terminal, follow, comment, star.
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import type {SceneProps} from '../types';
import {Avatar, Badge, Card, Chip, ChipSpec, clamp, Cursor, formatNumber, Icon, lerp, Mono, MONO, Picture, popStyle, Rich, Sfx, tone, useIn, useTheme} from '../ui';

// ---------- flow: A -> B (optionally skipping a crossed-out middleman) ----------
const Node: React.FC<{node: any; at: number}> = ({node, at}) => {
	const t = useTheme();
	const p = useIn(at);
	const c = tone(t, node.tone || 'accent');
	return (
		<div style={{width: 210, padding: '30px 12px 26px', borderRadius: 34, background: t.card, boxShadow: t.shadow, border: `2px solid ${t.border}`, textAlign: 'center', flexShrink: 0, ...popStyle(p, 30)}}>
			<div style={{width: 104, height: 104, margin: '0 auto 18px', borderRadius: 99, background: `${c}1c`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
				<Icon name={node.icon || 'user'} size={56} color={c} />
			</div>
			<div style={{fontSize: 30, fontWeight: 800, lineHeight: 1.15}}>{node.label}</div>
		</div>
	);
};

const Arrow: React.FC<{at: number; width: number; coin?: string}> = ({at, width, coin}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const draw = lerp(frame, at, 14);
	const loop = ((frame - at - 14) % 36) / 36;
	return (
		<div style={{width, height: 80, position: 'relative', flexShrink: 0}}>
			<svg width={width} height={80} style={{position: 'absolute', inset: 0}}>
				<line x1={10} y1={40} x2={10 + (width - 30) * draw} y2={40} stroke={t.good} strokeWidth={6} strokeLinecap="round" />
				{draw >= 1 ? <path d={`M${width - 34} 24 L${width - 14} 40 L${width - 34} 56`} fill="none" stroke={t.good} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /> : null}
			</svg>
			{coin && frame > at + 14 ? (
				<div style={{position: 'absolute', top: 18, left: 10 + (width - 70) * loop, width: 44, height: 44, borderRadius: 99, background: '#fbbf24', border: '3px solid #f59e0b', color: '#92400e', fontWeight: 900, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: interpolate(loop, [0, 0.15, 0.85, 1], [0, 1, 1, 0])}}>{coin}</div>
			) : null}
		</div>
	);
};

export const Flow: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const nodes: any[] = show.nodes || [];
	const arrowW = nodes.length > 2 ? 110 : 240;
	const crossAt = cue(1, 0.45);
	const crossP = useIn(crossAt, {damping: 10});
	const bigAt = cue(2, 0.75);
	const bigP = useIn(bigAt, {damping: 9});
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon || 'check'} tone={show.badgeTone || 'good'} at={2} />
			<div style={{display: 'flex', alignItems: 'center'}}>
				{nodes.map((n, i) => (
					<React.Fragment key={i}>
						{i > 0 ? <Arrow at={6 + i * 10} width={arrowW} coin={show.coin ?? '₹'} /> : null}
						<Node node={n} at={i * 10} />
					</React.Fragment>
				))}
			</div>
			{show.via ? (
				<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, opacity: 0.85, position: 'relative', marginTop: -6}}>
					<div style={{width: 96, height: 96, borderRadius: 99, background: t.soft, border: `3px dashed ${t.sub}88`, display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 1 - crossP * 0.5}}>
						<Icon name={show.via.icon || 'settings'} size={46} color={t.sub} />
					</div>
					<div style={{fontSize: 26, fontWeight: 700, color: t.onBgSub, textDecoration: crossP > 0.5 ? 'line-through' : 'none'}}>{show.via.label || 'Middleman'}</div>
					<div style={{position: 'absolute', top: 12, width: 72, height: 72, borderRadius: 99, background: t.bad, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${crossP})`, boxShadow: `0 8px 20px ${t.bad}66`}}>
						<Icon name="x" size={44} color="#fff" stroke={4} />
					</div>
					{crossAt > 0 ? <Sfx name="pop" at={crossAt} volume={0.35} /> : null}
				</div>
			) : null}
			{show.big ? (
				<div style={{fontSize: show.bigSize || 210, fontWeight: 900, letterSpacing: '-0.05em', lineHeight: 1, color: tone(t, show.bigTone || 'good'), ...popStyle(bigP, 60), textShadow: `0 16px 40px ${tone(t, show.bigTone || 'good')}40`}}>
					{show.big}
				</div>
			) : null}
			{show.sub ? <div style={{fontSize: 36, fontWeight: 700, color: t.onBgSub, opacity: lerp(frame, bigAt + 8, 10)}}><Rich text={show.sub} /></div> : null}
		</>
	);
};

// ---------- event: a status card that completes + "event -> target" pill (webhooks, jobs, emails) ----------
export const Event: React.FC<SceneProps> = ({show, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const doneAt = cue(1, 0.55);
	const done = frame >= doneAt;
	const doneP = useIn(doneAt, {damping: 10});
	const st = show.status;
	const target = show.target || {label: 'Your App', icon: 'globe'};
	const dots = '.'.repeat(1 + (Math.floor(frame / 6) % 3));
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon || 'shield'} tone={show.badgeTone} at={2} />
			{show.image ? (
				<div style={{width: 900, height: show.height || 520, borderRadius: 30, overflow: 'hidden', boxShadow: t.shadow, border: `2px solid ${t.border}`}}>
					<Picture src={show.image} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top'}} />
				</div>
			) : st ? (
				<Card width={820} pad={50} style={{textAlign: 'center'}}>
					<div style={{width: 130, height: 130, margin: '0 auto 26px', borderRadius: 99, position: 'relative', background: done ? `${t.good}1c` : `${t.accent}12`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
						{done ? (
							<div style={{transform: `scale(${doneP})`}}><Icon name="check" size={76} color={t.good} stroke={3.4} /></div>
						) : (
							<svg width={130} height={130} style={{position: 'absolute', inset: 0, transform: `rotate(${frame * 9}deg)`}}>
								<circle cx={65} cy={65} r={56} fill="none" stroke={t.accent} strokeWidth={7} strokeDasharray="90 300" strokeLinecap="round" />
							</svg>
						)}
						{!done ? <Icon name={st.icon || 'shield'} size={56} color={t.accent} /> : null}
					</div>
					<div style={{fontSize: 50, fontWeight: 900, letterSpacing: '-0.02em'}}>{done ? st.done || 'Done' : st.pending || 'Working'}</div>
					{st.sub ? <div style={{fontSize: 30, color: t.sub, fontWeight: 600, marginTop: 10}}><Rich text={done ? st.doneSub || st.sub : st.sub} /></div> : null}
					{st.amount ? <div style={{marginTop: 26, fontSize: 64, fontWeight: 900, color: done ? t.good : t.ink}}>{st.amount}</div> : null}
				</Card>
			) : null}
			{show.event ? (
				<div style={{display: 'flex', alignItems: 'center', gap: 30, ...popStyle(useIn(8), 20)}}>
					<div style={{display: 'flex', alignItems: 'center', gap: 22, padding: '22px 34px', borderRadius: 999, background: t.dark, color: '#fff', fontFamily: MONO, fontSize: 32, fontWeight: 700}}>
						<Icon name="link" size={34} color="#60a5fa" />
						{show.event}
						<span style={{color: done ? '#4ade80' : '#94a3b8', fontSize: 26, minWidth: 150}}>{done ? show.ok || '200 OK' : `→ sending${dots}`}</span>
					</div>
					<div style={{position: 'relative', width: 150, padding: '20px 8px', borderRadius: 28, background: t.card, boxShadow: t.shadow, textAlign: 'center', border: `3px solid ${done ? t.good : t.line}`}}>
						<div style={{width: 70, height: 70, margin: '0 auto 10px', borderRadius: 20, background: tone(t, target.tone || 'accent'), display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
							<Icon name={target.icon || 'globe'} size={42} color="#fff" />
						</div>
						<div style={{fontSize: 22, fontWeight: 800}}>{target.label}</div>
						<div style={{position: 'absolute', top: -18, right: -18, width: 50, height: 50, borderRadius: 99, background: t.good, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${done ? doneP : 0})`}}>
							<Icon name="check" size={32} color="#fff" stroke={3.5} />
						</div>
					</div>
				</div>
			) : null}
			<Sfx name="ding" at={doneAt} volume={0.4} />
		</>
	);
};

// ---------- terminal: commands typed one after another ----------
export const Terminal: React.FC<SceneProps> = ({show, scene, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const lines: string[] = show.lines || [];
	const cmdCount = lines.filter((l) => l.startsWith('$')).length;
	// Type fast enough that every command is finished by ~85% of the spoken line.
	const chars = lines.filter((l) => l.startsWith('$')).reduce((n, l) => n + l.length - 2, 0);
	const room = Math.max(20, scene.audioFrom + (scene.speechEnd - scene.audioFrom) * 0.85 - 6 - cmdCount * 4);
	const speed = Math.max(show.typeSpeed || 1.6, chars / room); // characters per frame
	const longest = Math.max(...lines.map((l) => l.length), 1);
	const fontSize = show.fontSize || Math.max(20, Math.min(30, Math.floor(790 / (longest * 0.6 + 2))));
	let prevEnd = 6;
	let k = 0;
	const timed = lines.map((line) => {
		const cmd = line.startsWith('$');
		const want = cmd ? cue(k + 1, cmdCount <= 1 ? 0.05 : 0.05 + (0.6 * k) / (cmdCount - 1)) : prevEnd;
		if (cmd) k++;
		const start = Math.max(want, prevEnd + (cmd ? 4 : 2));
		const end = cmd ? start + Math.ceil((line.length - 2) / speed) : start;
		prevEnd = end;
		return {line, cmd, start, end};
	});
	const chipsAt = Math.max(prevEnd + 6, cue(cmdCount + 1, 0.85));
	return (
		<>
			<Badge text={show.badge} icon={show.badgeIcon || 'code'} tone={show.badgeTone || 'dark'} at={2} />
			<div style={{width: 920, borderRadius: 30, overflow: 'hidden', background: '#0b1022', boxShadow: '0 30px 70px rgba(2,6,23,.45)', border: '2px solid #1e293b'}}>
				<div style={{height: 64, display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px', borderBottom: '2px solid #1e293b'}}>
					{['#ff5f57', '#febc2e', '#28c840'].map((c) => <div key={c} style={{width: 18, height: 18, borderRadius: 99, background: c}} />)}
					<div style={{flex: 1, textAlign: 'center', fontFamily: MONO, fontSize: 22, color: '#64748b', marginRight: 80}}>{show.title || 'terminal'}</div>
				</div>
				<div style={{padding: '30px 36px 40px', fontFamily: MONO, fontSize, lineHeight: 1.75, color: '#e2e8f0', minHeight: show.minHeight || 300}}>
					{timed.map((l, i) => {
						if (frame < l.start) return null;
						if (!l.cmd) return <div key={i} style={{color: '#64748b', whiteSpace: 'pre-wrap'}}>{l.line}</div>;
						const typed = Math.min(l.line.length - 2, Math.floor((frame - l.start) * speed));
						const finished = frame >= l.end;
						return (
							<div key={i} style={{display: 'flex', alignItems: 'center', gap: 16}}>
								<span style={{color: '#4ade80'}}>$</span>
								<span style={{flex: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>
									{l.line.slice(2, 2 + typed)}
									{!finished ? <span style={{display: 'inline-block', width: '0.55em', height: '1.05em', background: '#e2e8f0', verticalAlign: 'text-bottom', opacity: Math.floor(frame / 8) % 2 ? 0.2 : 1}} /> : null}
								</span>
								{finished ? (
									<div style={{width: 40, height: 40, borderRadius: 99, background: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transform: `scale(${Math.min(1, (frame - l.end) / 5)})`}}>
										<Icon name="check" size={26} color="#fff" stroke={3.4} />
									</div>
								) : null}
								<Sfx name="tick" at={l.end} volume={0.3} />
							</div>
						);
					})}
				</div>
			</div>
			{show.chips?.length ? (
				<div style={{display: 'flex', gap: 18, flexWrap: 'wrap', justifyContent: 'center'}}>
					{(show.chips as ChipSpec[]).map((c, i) => <TermChip key={i} chip={c} at={chipsAt + i * 5} i={i} />)}
				</div>
			) : null}
		</>
	);
};

const TermChip: React.FC<{chip: ChipSpec; at: number; i: number}> = ({chip, at, i}) => <Chip chip={chip} p={useIn(at)} defaultTone={['bad', 'accent2', 'good', 'accent'][i % 4]} />;

// ---------- follow: logo + handle + Follow button that gets clicked ----------
export const Follow: React.FC<SceneProps> = ({show, brand, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const logoP = useIn(4, {damping: 11});
	const clickAt = cue(1, 0.55);
	const clicked = frame >= clickAt;
	const doneP = useIn(clickAt, {damping: 10});
	const noteP = useIn(clickAt + 12);
	const handle = show.handle || brand.handle || '@yourhandle';
	const tag = show.tag ?? [brand.series, brand.day != null && brand.day !== '' ? `Day ${brand.day}` : null].filter(Boolean).join(' · ');
	const chips: ChipSpec[] = show.chips || [];
	return (
		<>
			{tag ? <Chip chip={{text: tag, icon: 'star', tone: 'accent2', outline: true}} p={useIn(0)} size={23} /> : null}
			<div style={{position: 'relative', width: 340, height: 340, display: 'flex', alignItems: 'center', justifyContent: 'center', ...popStyle(logoP, 0)}}>
				<svg width={340} height={340} style={{position: 'absolute', inset: 0, transform: `rotate(${frame * 0.8}deg)`}}>
					<circle cx={170} cy={170} r={162} fill="none" stroke={t.accent} strokeWidth={5} strokeDasharray="14 12" opacity={0.55} />
				</svg>
				<div style={{position: 'absolute', inset: 22, borderRadius: 999, boxShadow: `0 0 0 ${10 + 8 * Math.abs(Math.sin(frame / 15))}px ${t.accent}22`}} />
				<Avatar src={show.logo || brand.logo} text={brand.name} size={290} ring={t.accent} />
			</div>
			<div style={{padding: '16px 40px', borderRadius: 999, background: t.card, border: `3px solid ${t.accent}`, fontSize: 48, fontWeight: 900, letterSpacing: '-0.02em', boxShadow: t.shadow, ...popStyle(useIn(10), 20)}}>{handle}</div>
			{chips.length ? (
				<div style={{display: 'flex', gap: 22}}>
					{chips.map((c, i) => <Chip key={i} chip={c} p={useIn(16 + i * 4)} size={23} defaultTone={i % 2 ? 'accent' : 'accent2'} />)}
				</div>
			) : null}
			<div style={{position: 'relative'}}>
				<div style={{minWidth: 340, height: 104, borderRadius: 999, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, fontSize: 42, fontWeight: 800, background: clicked ? t.card : t.accent, color: clicked ? t.good : '#fff', border: `4px solid ${clicked ? t.good : t.accent}`, boxShadow: clicked ? t.shadow : `0 16px 34px ${t.accent}55`, transform: `scale(${clicked ? 0.94 + 0.06 * doneP : 1})`, padding: '0 46px', ...popStyle(useIn(20), 20)}}>
					<Icon name={clicked ? 'check' : 'plus'} size={44} color={clicked ? t.good : '#fff'} stroke={3.4} />
					{clicked ? show.done || 'Following' : show.button || 'Follow'}
				</div>
				<Cursor from={[480, 260]} to={[220, 60]} arrive={clickAt - 2} click={clickAt} />
			</div>
			{show.note ? <Chip chip={{text: show.note, icon: 'message', tone: 'accent2', outline: true}} p={noteP} size={22} /> : null}
			<Sfx name="click" at={clickAt} volume={0.6} />
			<Sfx name="ding" at={clickAt + 2} volume={0.35} />
		</>
	);
};

// ---------- comment: "comment REPO and I'll DM you" ----------
export const Comment: React.FC<SceneProps> = ({show, brand, cue}) => {
	const t = useTheme();
	const frame = useCurrentFrame();
	const typeAt = cue(1, 0.35);
	const postAt = Math.max(cue(2, 0.75), typeAt + 20);
	const word: string = show.word || 'LINK';
	const typed = word.slice(0, Math.max(0, Math.floor((frame - typeAt) / 2)));
	const posted = frame >= postAt;
	const handle = show.handle || brand.handle || '@yourhandle';
	const post = show.post;
	return (
		<>
			<Card width={860} pad={36} style={popStyle(useIn(0), 30)}>
				<div style={{display: 'flex', alignItems: 'center', gap: 28}}>
					<Avatar src={show.logo || brand.logo} text={brand.name} size={120} ring={t.accent} />
					<div>
						<div style={{fontSize: 44, fontWeight: 900}}>{handle}</div>
						{show.bio ? <div style={{fontSize: 26, color: t.sub, fontWeight: 600}}>{show.bio}</div> : null}
						<div style={{display: 'inline-flex', alignItems: 'center', gap: 10, marginTop: 10, padding: '8px 22px', borderRadius: 999, background: `${t.accent}14`, color: t.accent, fontSize: 25, fontWeight: 700}}>
							<Icon name="link" size={26} color={t.accent} />
							{show.linkText || 'Link in bio'}
						</div>
					</div>
				</div>
			</Card>
			{post ? (
				<Card width={860} pad={34} style={{border: `4px solid ${t.warn}`, background: t.mode === 'light' ? '#fffbeb' : t.card, ...popStyle(useIn(8), 30)}}>
					{post.tag ? <div style={{display: 'inline-block', padding: '4px 14px', borderRadius: 8, background: t.warn, color: '#422006', fontFamily: MONO, fontSize: 20, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 14}}>{post.tag}</div> : null}
					<div style={{display: 'flex', alignItems: 'center', gap: 22}}>
						<div style={{width: 80, height: 80, borderRadius: 22, background: `${t.accent2}1c`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}><Icon name={post.icon || 'bolt'} size={46} color={t.accent2} /></div>
						<div>
							<div style={{fontSize: 36, fontWeight: 900, letterSpacing: '-0.01em'}}>{post.title}</div>
							{post.sub ? <div style={{fontSize: 25, color: t.sub, fontWeight: 600}}>{post.sub}</div> : null}
						</div>
					</div>
				</Card>
			) : null}
			<div style={{position: 'relative'}}>
				<Card width={860} pad={22} style={{display: 'flex', alignItems: 'center', gap: 22, borderRadius: 999, border: `3px solid ${posted ? t.good : t.line}`, ...popStyle(useIn(16), 30)}}>
					<Avatar icon="user" size={70} />
					<div style={{flex: 1, fontSize: 40, fontWeight: 800, color: typed ? t.ink : t.sub, letterSpacing: '0.04em'}}>
						{typed || 'Add a comment…'}
						{!posted && frame >= typeAt && typed.length < word.length + 1 ? <span style={{display: 'inline-block', width: 4, height: 42, background: t.accent, marginLeft: 4, verticalAlign: 'middle', opacity: Math.floor(frame / 8) % 2 ? 0.2 : 1}} /> : null}
					</div>
					<div style={{fontSize: 34, fontWeight: 800, color: typed.length === word.length ? t.accent : `${t.accent}55`, marginRight: 18}}>{posted ? <Icon name="check" size={40} color={t.good} stroke={3.4} /> : show.button || 'Post'}</div>
				</Card>
				<Cursor from={[980, 220]} to={[790, 46]} arrive={postAt - 2} click={postAt} />
			</div>
			<Sfx name="click" at={postAt} volume={0.6} />
			<Sfx name="pop" at={postAt + 3} volume={0.4} />
		</>
	);
};

// ---------- star: GitHub-style repo header with a Star button that gets clicked ----------
export const Star: React.FC<SceneProps> = ({show, cue}) => {
	const frame = useCurrentFrame();
	const clickAt = cue(1, 0.5);
	const starred = frame >= clickAt;
	const pop = useIn(clickAt, {damping: 9});
	const [owner, name] = String(show.repo || 'owner/repo').split('/');
	const count = typeof show.stars === 'number' ? show.stars + (starred ? 1 : 0) : null;
	const countText = count == null ? null : count >= 10000 ? new Intl.NumberFormat('en', {notation: 'compact', maximumFractionDigits: 1}).format(count) : formatNumber(count, 'en-US');
	const btn: React.CSSProperties = {display: 'flex', alignItems: 'center', gap: 12, padding: '14px 22px', borderRadius: 14, background: '#21262d', border: '2px solid #363b42', color: '#e6edf3', fontSize: 26, fontWeight: 700};
	return (
		<>
			<Badge text={show.badge ?? 'Support the developer'} icon="star" tone="warn" at={2} />
			<div style={{position: 'relative'}}>
				<div style={{width: 920, borderRadius: 26, background: '#0d1117', border: '2px solid #30363d', padding: '36px 36px 34px', boxSizing: 'border-box', color: '#e6edf3', boxShadow: '0 30px 70px rgba(2,6,23,.45)'}}>
					<div style={{display: 'flex', alignItems: 'center', gap: 16, fontSize: 38}}>
						<Icon name="book" size={36} color="#8b949e" />
						<span style={{color: '#58a6ff'}}>{owner}</span>
						<span style={{color: '#8b949e'}}>/</span>
						<span style={{color: '#58a6ff', fontWeight: 800}}>{name}</span>
						<span style={{marginLeft: 8, padding: '2px 14px', borderRadius: 99, border: '2px solid #30363d', color: '#8b949e', fontSize: 20, fontWeight: 600}}>Public</span>
					</div>
					{show.desc ? <div style={{fontSize: 27, color: '#8b949e', marginTop: 18, lineHeight: 1.35}}>{show.desc}</div> : null}
					<div style={{display: 'flex', gap: 16, marginTop: 30, justifyContent: 'flex-end'}}>
						<div style={btn}><Icon name="eye" size={28} color="#8b949e" />Watch</div>
						<div style={btn}><Icon name="fork" size={28} color="#8b949e" />Fork</div>
						<div style={{...btn, padding: 0, overflow: 'hidden', borderColor: starred ? '#e3b341' : '#363b42', transform: `scale(${starred ? 1 + 0.08 * (1 - pop) : 1})`}}>
							<div style={{display: 'flex', alignItems: 'center', gap: 12, padding: '14px 22px'}}>
								<Icon name={starred ? 'star' : 'star'} size={30} color={starred ? '#e3b341' : '#8b949e'} style={{opacity: starred ? 1 : 0.6}} />
								{starred ? 'Starred' : 'Star'}
							</div>
							{countText ? <div style={{padding: '14px 20px', background: '#30363d', fontVariantNumeric: 'tabular-nums'}}>{countText}</div> : null}
						</div>
					</div>
				</div>
				<div style={{position: 'absolute', right: 0, bottom: -64, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 22px', borderRadius: 999, background: '#e3b341', color: '#3b2a03', fontFamily: MONO, fontWeight: 700, fontSize: 24, letterSpacing: '0.14em', transform: `scale(${starred ? pop : 0})`}}>
					<Icon name="star" size={26} color="#3b2a03" /> STARRED
				</div>
				<Cursor from={[1000, 420]} to={[790, 222]} arrive={clickAt - 2} click={clickAt} />
			</div>
			{show.note ? <div style={{marginTop: 50}}><Chip chip={typeof show.note === 'string' ? {text: show.note, icon: 'heart', tone: 'good'} : show.note} p={useIn(cue(2, 0.8))} /></div> : null}
			<Sfx name="click" at={clickAt} volume={0.6} />
			<Sfx name="ding" at={clickAt + 2} volume={0.35} />
		</>
	);
};

export {Mono};
