// Scene registry. Add a component here for every scene type in the style's scenes.md.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Background, Card, Img, SceneProps, Speaker, Title, asset, fg, useK, usePop} from './kit';
import {STYLE} from '../style';

const Aroll: React.FC<SceneProps> = ({props, startSec}) => <Speaker startSec={startSec} full zoom={props.zoom ?? 1.08} />;

const TitleScene: React.FC<SceneProps> = ({props, theme, startSec}) => (
	<AbsoluteFill><Background theme={theme} /><Title lines={props.lines} underline={props.underline} theme={theme} y={0.3} size={props.size ?? 96} />
		{props.speaker === false ? null : <Speaker startSec={startSec} />}</AbsoluteFill>
);

const ListScene: React.FC<SceneProps> = ({props, theme, startSec}) => {
	const k = useK(); const {height} = useVideoConfig();
	return (
		<AbsoluteFill><Background theme={theme} /><Title lines={[props.title]} theme={theme} />
			<div style={{position: 'absolute', top: STYLE.layout.visual[0] * height, left: 140 * k, right: 140 * k, display: 'flex', flexDirection: 'column', gap: 26 * k}}>
				{(props.items as string[]).map((it, i) => { const p = usePop(6 + i * 6); const acc = i === props.accentIndex;
					return <Card key={i} theme={theme} style={{padding: `${26 * k}px ${36 * k}px`, transform: `translateX(${(1 - p) * 200 * k}px)`, opacity: p, background: acc ? STYLE.palette.accent : undefined, color: acc ? '#fff' : fg(theme), fontWeight: 800, fontSize: 54 * k}}>{i + 1}. {it}</Card>; })}
			</div><Speaker startSec={startSec} /></AbsoluteFill>
	);
};

const NumberScene: React.FC<SceneProps> = ({props, theme, startSec, durationInFrames}) => {
	const f = useCurrentFrame(); const k = useK(); const {height} = useVideoConfig();
	const v = interpolate(f, [5, durationInFrames * 0.7], [props.from ?? 0, props.to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3)});
	return (
		<AbsoluteFill><Background theme={theme} /><Title lines={[props.title]} theme={theme} />
			<div style={{position: 'absolute', top: (STYLE.layout.visual[0] + 0.08) * height, width: '100%', textAlign: 'center', color: fg(theme), fontWeight: 900, fontSize: 170 * k, letterSpacing: -4 * k}}>
				{props.prefix ?? ''}{Math.round(v).toLocaleString('en-US')}{props.suffix ?? ''}
				<div style={{height: 10 * k, width: `${interpolate(f, [5, durationInFrames * 0.7], [0, 60], {extrapolateRight: 'clamp'})}%`, background: STYLE.palette.accent, margin: '0 auto', borderRadius: 5 * k}} />
			</div><Speaker startSec={startSec} /></AbsoluteFill>
	);
};

const UsersScene: React.FC<SceneProps> = ({props, theme, startSec}) => {
	const k = useK(); const {height} = useVideoConfig(); const f = useCurrentFrame();
	const rows = props.rows ?? 6, cols = props.cols ?? 6, s = 74 * k;
	return (
		<AbsoluteFill><Background theme={theme} /><Title lines={[props.title]} theme={theme} />
			<div style={{position: 'absolute', top: STYLE.layout.visual[0] * height, left: 0, right: 0, display: 'grid', gridTemplateColumns: `repeat(${cols}, ${s}px)`, gap: 22 * k, justifyContent: 'center'}}>
				{Array.from({length: rows * cols}, (_, i) => { const o = interpolate(f - i * 0.6, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}); const hi = i === props.highlight && f > 25;
					const c = hi ? STYLE.palette.accent : fg(theme);
					return <svg key={i} width={s} height={s} viewBox="0 0 24 24" style={{opacity: o * (hi ? 1 : 0.55), transform: `scale(${hi ? 1.35 : 1})`}}><circle cx="12" cy="8" r="4.2" fill={c} /><path d="M3.5 21c0-4.7 3.8-7.6 8.5-7.6s8.5 2.9 8.5 7.6z" fill={c} /></svg>; })}
			</div><Speaker startSec={startSec} /></AbsoluteFill>
	);
};

const ObjectScene: React.FC<SceneProps> = ({props, theme, startSec}) => {
	const k = useK(); const {height} = useVideoConfig(); const p = usePop(4);
	return (
		<AbsoluteFill><Background theme={theme} /><Title lines={[props.title]} theme={theme} />
			<div style={{position: 'absolute', top: STYLE.layout.visual[0] * height, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${0.6 + 0.4 * p}) rotate(${(1 - p) * -6}deg)`, opacity: p}}>
				<Card theme={theme} style={{padding: 16 * k, width: 700 * k}}>{props.image ? <Img src={asset(props.image)} style={{width: '100%', borderRadius: STYLE.radius * k * 0.7, display: 'block'}} /> : <div style={{height: 420 * k}} />}</Card>
			</div><Speaker startSec={startSec} /></AbsoluteFill>
	);
};

const CtaScene: React.FC<SceneProps> = ({props, theme, startSec}) => {
	const k = useK(); const {height} = useVideoConfig(); const p = usePop(8);
	return (
		<AbsoluteFill><Background theme={theme} /><Title lines={props.lines} underline={props.lines[props.lines.length - 1]} theme={theme} y={0.12} size={100} />
			<div style={{position: 'absolute', top: 0.42 * height, width: '100%', textAlign: 'center', color: fg(theme), opacity: p, fontSize: 44 * k, fontWeight: 600}}>{props.sub}</div>
			<Speaker startSec={startSec} /></AbsoluteFill>
	);
};

export const SCENES: Record<string, React.FC<SceneProps>> = {aroll: Aroll, title: TitleScene, list: ListScene, number: NumberScene, users: UsersScene, object: ObjectScene, cta: CtaScene};
