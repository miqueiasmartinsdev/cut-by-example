import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {World} from './engine/world';
import {applyFrame} from './shots';
import {Captions} from './Captions';
import {loadFaces} from './engine/faces';

// Uma instância do mundo por aba do navegador; reconstruída se o tamanho mudar.
let shared: {world: World; canvas: HTMLCanvasElement; w: number; h: number} | null = null;
const FONT = '"Arial Rounded MT Bold", "Segoe UI Black", sans-serif';

const Scene3D: React.FC = () => {
	const frame = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const k = width / 576;
	const host = useRef<HTMLDivElement>(null);
	const rec = useRef<HTMLDivElement>(null), recTime = useRef<HTMLSpanElement>(null), recDot = useRef<HTMLSpanElement>(null);
	const title = useRef<HTMLDivElement>(null), tag = useRef<HTMLDivElement>(null);
	const flash = useRef<HTMLDivElement>(null), black = useRef<HTMLDivElement>(null), endCard = useRef<HTMLDivElement>(null);
	const handle = useMemo(() => delayRender(`frame ${frame}`), [frame]);

	useLayoutEffect(() => {
		let alive = true;
		loadFaces().then(() => { if (!alive) { continueRender(handle); return; }
		try {
			if (!shared || shared.w !== width || shared.h !== height) {
				const canvas = document.createElement('canvas');
				canvas.style.width = '100%'; canvas.style.height = '100%'; canvas.style.display = 'block';
				shared = {world: new World(canvas, width, height), canvas, w: width, h: height};
			}
			if (host.current && shared.canvas.parentElement !== host.current) host.current.appendChild(shared.canvas);
			const ov = applyFrame(shared.world, frame);
			shared.canvas.style.filter = shared.world.cssFilter; shared.world.render();
			if (rec.current) rec.current.style.opacity = ov.rec ? '1' : '0';
			if (recTime.current) { const s = 2 + Math.floor((frame - 860) / 30); recTime.current.textContent = `12/02/2019  14:32:${String(Math.max(0, s)).padStart(2, '0')}`; }
			if (recDot.current) recDot.current.style.opacity = Math.floor(frame / 12) % 2 ? '0.15' : '1';
			if (title.current) { title.current.textContent = ov.title; title.current.style.opacity = ov.title ? '1' : '0'; }
			if (tag.current) { tag.current.textContent = ov.tag; tag.current.style.opacity = ov.tag ? '1' : '0'; }
			if (flash.current) flash.current.style.opacity = String(ov.flash);
			if (black.current) black.current.style.opacity = String(ov.black);
			if (endCard.current) { endCard.current.style.opacity = String(ov.end); endCard.current.style.transform = `translateY(-50%) scale(${1.15 - 0.15 * ov.end})`; }
		} finally {
			continueRender(handle);
		}
		});
		return () => { alive = false; };
	}, [handle, frame, width, height]);

	const pill = (bg: string): React.CSSProperties => ({position: 'absolute', left: '50%', transform: 'translateX(-50%)', padding: `${8 * k}px ${22 * k}px`, borderRadius: 14 * k, background: bg, color: 'white', fontFamily: FONT, fontWeight: 700, fontSize: 30 * k, letterSpacing: 1 * k, whiteSpace: 'nowrap', boxShadow: `0 ${4 * k}px ${14 * k}px rgba(0,0,0,0.35)`, opacity: 0});
	const corner = (pos: React.CSSProperties): React.CSSProperties => ({position: 'absolute', width: 46 * k, height: 46 * k, borderColor: 'rgba(255,255,255,0.85)', borderStyle: 'solid', borderWidth: 0, ...pos});
	return (
		<>
			<div ref={host} style={{position: 'absolute', inset: 0}} />
			<div ref={rec} style={{position: 'absolute', inset: 0, opacity: 0, pointerEvents: 'none'}}>
				<div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.07) 0px, rgba(0,0,0,0.07) 2px, transparent 2px, transparent 5px), radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)'}} />
				<div style={corner({left: 30 * k, top: 120 * k, borderLeftWidth: 4 * k, borderTopWidth: 4 * k})} />
				<div style={corner({right: 30 * k, top: 120 * k, borderRightWidth: 4 * k, borderTopWidth: 4 * k})} />
				<div style={corner({left: 30 * k, bottom: 60 * k, borderLeftWidth: 4 * k, borderBottomWidth: 4 * k})} />
				<div style={corner({right: 30 * k, bottom: 60 * k, borderRightWidth: 4 * k, borderBottomWidth: 4 * k})} />
				<div style={{position: 'absolute', left: 52 * k, top: 140 * k, display: 'flex', alignItems: 'center', gap: 10 * k, fontFamily: 'Consolas, monospace', fontWeight: 700, fontSize: 30 * k, color: 'white', textShadow: `0 0 ${6 * k}px rgba(0,0,0,0.8)`}}>
					<span ref={recDot} style={{width: 20 * k, height: 20 * k, borderRadius: '50%', background: '#ff2a2a', display: 'inline-block'}} />REC
				</div>
				<span ref={recTime} style={{position: 'absolute', right: 52 * k, top: 144 * k, fontFamily: 'Consolas, monospace', fontWeight: 700, fontSize: 22 * k, color: 'white', textShadow: `0 0 ${6 * k}px rgba(0,0,0,0.8)`}} />
			</div>
			<div ref={title} style={{...pill('rgba(12,20,36,0.82)'), top: 150 * k, border: `${3 * k}px solid #3aa8ff`}} />
			<div ref={tag} style={{...pill('rgba(150,20,20,0.85)'), top: 150 * k, fontSize: 26 * k}} />
			<div ref={flash} style={{position: 'absolute', inset: 0, background: 'white', opacity: 0}} />
			<div ref={black} style={{position: 'absolute', inset: 0, background: 'black', opacity: 0}} />
			<div ref={endCard} style={{display: 'none'}} />
		</>
	);
};

export const Film: React.FC<{captions: boolean; audio: boolean}> = ({captions, audio}) => (
	<AbsoluteFill style={{backgroundColor: 'black'}}>
		<Scene3D />
		{captions ? <Captions /> : null}
		{audio ? <Audio src={staticFile('narracao.mp3')} /> : null}
		{audio ? <Audio src={staticFile('sfx.wav')} volume={0.55} /> : null}
		{audio ? <Audio src={staticFile('musica_loop.mp3')} volume={(f) => 0.11 * Math.min(1, f / 20) * Math.min(1, (1160 - f) / 45)} /> : null}
	</AbsoluteFill>
);
