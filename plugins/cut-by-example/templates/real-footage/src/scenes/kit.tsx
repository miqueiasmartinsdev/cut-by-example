// Building blocks shared by scenes: backgrounds, cinematic title, speaker box, pop-in helper.
import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {STYLE, Theme} from '../style';
import edit from '../edit.json';

export type SceneProps = {props: any; theme: Theme; durationInFrames: number; startSec: number};
export const useK = () => { const {width} = useVideoConfig(); return width / 1080; };
export const usePop = (delay = 0, damping = 14) => { const f = useCurrentFrame(); const {fps} = useVideoConfig(); return spring({frame: f - delay, fps, config: {damping, mass: 0.6}}); };
export const fg = (theme: Theme) => (theme === 'light' ? STYLE.palette.textDark : STYLE.palette.text);

export const Background: React.FC<{theme: Theme}> = ({theme}) => {
	const k = useK();
	if (theme === 'light') return (
		<AbsoluteFill style={{background: STYLE.palette.bgLight}}>
			<AbsoluteFill style={{backgroundImage: `linear-gradient(rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.06) 1px, transparent 1px)`, backgroundSize: `${60 * k}px ${60 * k}px`, maskImage: 'radial-gradient(ellipse at center, transparent 25%, black 75%)', WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 25%, black 75%)'}} />
		</AbsoluteFill>
	);
	return (
		<AbsoluteFill style={{background: STYLE.palette.bgDark}}>
			<AbsoluteFill style={{backgroundImage: 'radial-gradient(rgba(255,255,255,0.09) 1.5px, transparent 1.5px)', backgroundSize: `${22 * k}px ${22 * k}px`}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.75) 100%)'}} />
		</AbsoluteFill>
	);
};

// Cinematic title in the top zone: words fade/blur in one by one, the "underline" phrase gets the accent line.
export const Title: React.FC<{lines: string[]; underline?: string; theme: Theme; y?: number; size?: number}> = ({lines, underline, theme, y, size = 82}) => {
	const f = useCurrentFrame(); const {height} = useVideoConfig(); const k = useK();
	let n = 0;
	return (
		<div style={{position: 'absolute', left: 60 * k, right: 60 * k, top: (y ?? STYLE.layout.title[0] + 0.04) * height, textAlign: 'center', color: fg(theme), fontWeight: 800, fontSize: size * k, lineHeight: 1.08, letterSpacing: -1.5 * k}}>
			{lines.map((ln, li) => (
				<div key={li} style={{position: 'relative', display: 'block'}}>
					{ln.split(' ').map((w, wi) => { const d = (n++) * 3; const o = interpolate(f - d, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
						return <span key={wi} style={{opacity: o, filter: `blur(${(1 - o) * 8 * k}px)`, display: 'inline-block', marginRight: 18 * k}}>{w}</span>; })}
					{underline && ln.includes(underline) ? <div style={{height: 8 * k, background: STYLE.palette.accent, borderRadius: 4 * k, margin: `${8 * k}px auto 0`, width: `${interpolate(f - 10, [0, 10], [0, 70], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}%`}} /> : null}
				</div>
			))}
		</div>
	);
};

// Speaker footage in the bottom zone (rounded box) or full screen. Uses the same timeline position as the edit.
export const Speaker: React.FC<{startSec: number; full?: boolean; zoom?: number}> = ({startSec, full, zoom = 1}) => {
	const {fps, height} = useVideoConfig(); const f = useCurrentFrame(); const k = useK();
	const z = zoom === 1 ? 1 : interpolate(f, [0, 90], [1, zoom], {extrapolateRight: 'clamp'});
	const src = (edit as any).footage;
	const inner = src ? <OffthreadVideo src={staticFile(src)} startFrom={Math.round(startSec * fps)} muted style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${z})`}} />
		: <div style={{width: '100%', height: '100%', background: '#333', color: '#aaa', display: 'grid', placeItems: 'center', fontSize: 30 * k}}>footage</div>;
	if (full) return <AbsoluteFill>{inner}</AbsoluteFill>;
	const top = STYLE.layout.speaker[0] * height;
	return <div style={{position: 'absolute', left: 70 * k, right: 70 * k, top, bottom: 40 * k, borderRadius: STYLE.radius * k * 1.5, overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.5)'}}>{inner}</div>;
};

export const Card: React.FC<{theme: Theme; style?: React.CSSProperties; children?: React.ReactNode}> = ({theme, style, children}) => {
	const k = useK();
	return <div style={{background: theme === 'light' ? '#ffffff' : '#26262a', border: `${2 * k}px solid ${theme === 'light' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.08)'}`, borderRadius: STYLE.radius * k, boxShadow: '0 16px 50px rgba(0,0,0,0.35)', ...style}}>{children}</div>;
};
export const asset = (p: string) => staticFile(p);
export {Img};
