import React from 'react';
import {Composition} from 'remotion';
import {Film} from './Film';

// 1.100 frames a 30 fps = 36,7 s (narração de 35,9 s + cartela final).
export const TOTAL_FRAMES = 1160;

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="Filme" component={Film} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{captions: true, audio: true}} />
		<Composition id="FilmePreview" component={Film} durationInFrames={TOTAL_FRAMES} fps={30} width={360} height={640} defaultProps={{captions: true, audio: true}} />
		<Composition id="SemLegenda" component={Film} durationInFrames={TOTAL_FRAMES} fps={30} width={360} height={640} defaultProps={{captions: false, audio: false}} />
	</>
);
