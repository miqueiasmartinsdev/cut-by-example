import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {STYLE} from './style';
// words.json from cbe_transcribe.py: {"words": [{"text","start","end"}]}. Empty file = no captions.
import words from './words.json';

const W = ((words as any).words ?? []) as {text: string; start: number; end: number}[];
export const Captions: React.FC = () => {
	const f = useCurrentFrame();
	const {fps, width, height} = useVideoConfig();
	const t = f / fps, k = width / 1080;
	const i = W.findIndex((w, j) => t >= w.start && t < (W[j + 1]?.start ?? w.end + 0.4));
	if (i < 0) return null;
	const age = t - W[i].start, pop = Math.max(0, 1 - age / 0.08);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: STYLE.captions.y * height, transform: 'translateY(-50%)', textAlign: 'center'}}>
			<span style={{fontFamily: STYLE.font, fontWeight: 800, fontSize: STYLE.captions.size * k, color: STYLE.palette.text, WebkitTextStroke: `${10 * k}px #000`, paintOrder: 'stroke fill', display: 'inline-block', transform: `scale(${1 + 0.15 * pop})`}}>{W[i].text}</span>
		</div>
	);
};
