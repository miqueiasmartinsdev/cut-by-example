import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import cues from './legendas_cues.json';

type Cue = {texto: string; frame_inicio: number; frame_fim: number};
const CUES = cues as Cue[];

// Uma palavra por vez, sans arredondada pesada e reta, branca, contorno preto robusto e sombra discreta.
// Centro em x = 50% e y = 593/1024 da altura. Entrada curta (2 frames) quase sem deslocamento.
export const Captions: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const k = width / 576;
	const cue = CUES.find((c) => frame >= c.frame_inicio && frame <= c.frame_fim);
	if (!cue) return null;
	const age = frame - cue.frame_inicio;
	const enter = age < 2 ? 1 - age / 2 : 0;
	const len = cue.texto.length;
	const size = (len > 10 ? 38 : 46) * k;
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: 0.8 * height, transform: 'translateY(-50%)', display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
			<span style={{
				fontFamily: '"Arial Rounded MT Bold", "Segoe UI Black", sans-serif',
				fontWeight: 700, fontStyle: 'italic', fontSize: size, lineHeight: 1, color: 'white', letterSpacing: -0.5 * k,
				WebkitTextStroke: `${9 * k}px #0f0e10`, paintOrder: 'stroke fill',
				textShadow: `0 ${2 * k}px ${3 * k}px rgba(0,0,0,0.55)`,
				transform: `scale(${1 + enter * 0.12})`, opacity: 1 - enter * 0.3, whiteSpace: 'nowrap',
			}}>{cue.texto}</span>
		</div>
	);
};
