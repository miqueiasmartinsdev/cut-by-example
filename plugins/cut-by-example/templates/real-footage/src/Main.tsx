import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useVideoConfig} from 'remotion';
import edit from './edit.json';
import {SCENES} from './scenes';
import {Captions} from './Captions';
import {STYLE} from './style';

// Each scene runs inside its own Sequence; scene components get {props, theme, durationInFrames, startSec}.
export const Main: React.FC<{captions: boolean}> = ({captions}) => {
	const {fps} = useVideoConfig();
	return (
		<AbsoluteFill style={{background: STYLE.palette.bgDark, fontFamily: STYLE.font}}>
			{edit.scenes.map((s, i) => {
				const C = SCENES[s.type];
				if (!C) throw new Error(`Unknown scene type "${s.type}" — add it to src/scenes/index.tsx`);
				const from = Math.round(s.from * fps), dur = Math.max(1, Math.round((s.to - s.from) * fps));
				return (
					<Sequence key={i} from={from} durationInFrames={dur}>
						<C props={(s as any).props ?? {}} theme={(s as any).theme ?? 'dark'} durationInFrames={dur} startSec={s.from} />
					</Sequence>
				);
			})}
			{captions ? <Captions /> : null}
			{edit.footage ? <Audio src={staticFile(edit.footage)} /> : null}
			{edit.sfx ? <Audio src={staticFile(edit.sfx)} volume={0.6} /> : null}
			{edit.music ? <Audio src={staticFile(edit.music)} volume={STYLE.music.volume} loop /> : null}
		</AbsoluteFill>
	);
};
