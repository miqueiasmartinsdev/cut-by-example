import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import edit from './edit.json';

const frames = Math.ceil(Math.max(...edit.scenes.map((s) => s.to)) * edit.fps);
export const Root: React.FC = () => (
	<>
		<Composition id="Main" component={Main} durationInFrames={frames} fps={edit.fps} width={edit.width} height={edit.height} defaultProps={{captions: true}} />
		<Composition id="Preview" component={Main} durationInFrames={frames} fps={edit.fps} width={360} height={640} defaultProps={{captions: true}} />
	</>
);
