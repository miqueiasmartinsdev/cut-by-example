// Texturas procedurais desenhadas em <canvas>. Todas determinísticas (PRNG com semente).
import * as THREE from 'three';

export const rng = (seed: number) => {
	let s = seed >>> 0 || 1;
	return () => {
		s ^= s << 13; s >>>= 0;
		s ^= s >>> 17;
		s ^= s << 5; s >>>= 0;
		return s / 4294967296;
	};
};

const cache = new Map<string, THREE.Texture>();

const mk = (w: number, h: number) => {
	const c = document.createElement('canvas');
	c.width = w; c.height = h;
	return {c, g: c.getContext('2d')!};
};

const toTex = (c: HTMLCanvasElement, repeat?: [number, number], srgb = true) => {
	const t = new THREE.CanvasTexture(c);
	if (srgb) t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	if (repeat) {
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.repeat.set(repeat[0], repeat[1]);
	}
	t.needsUpdate = true;
	return t;
};

const cached = (key: string, f: () => THREE.Texture) => {
	if (!cache.has(key)) cache.set(key, f());
	return cache.get(key)!;
};

// ---------- superfícies ----------
export const cobbleTex = (rx = 2, ry = 8) => cached(`cobble${rx},${ry}`, () => {
	const {c, g} = mk(512, 512);
	const r = rng(7);
	g.fillStyle = '#2e2f33'; g.fillRect(0, 0, 512, 512);
	for (let y = 0; y < 512; y += 30) {
		let x = -r() * 30;
		while (x < 512) {
			const w = 26 + r() * 22, h = 24 + r() * 8;
			const v = 95 + r() * 70;
			g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
			g.beginPath();
			(g as any).roundRect(x + 2, y + 2 + r() * 3, w - 4, h - 4, 9);
			g.fill();
			// relevo
			g.fillStyle = 'rgba(255,255,255,0.10)';
			g.beginPath(); (g as any).roundRect(x + 5, y + 4, w - 12, 6, 4); g.fill();
			x += w;
		}
	}
	return toTex(c, [rx, ry]);
});

export const grassTex = (rx = 4, ry = 16) => cached(`grass${rx},${ry}`, () => {
	const {c, g} = mk(256, 256);
	const r = rng(11);
	g.fillStyle = '#3f7a2e'; g.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 2500; i++) {
		const v = r();
		g.fillStyle = v < 0.5 ? 'rgba(30,70,20,0.35)' : 'rgba(120,170,70,0.25)';
		g.fillRect(r() * 256, r() * 256, 2, 4);
	}
	return toTex(c, [rx, ry]);
});

export const dirtTex = (rx = 8, ry = 8) => cached(`dirt${rx},${ry}`, () => {
	const {c, g} = mk(256, 256);
	const r = rng(21);
	g.fillStyle = '#3a2a20'; g.fillRect(0, 0, 256, 256);
	for (let i = 0; i < 3000; i++) {
		const v = 30 + r() * 50;
		g.fillStyle = `rgba(${v + 25},${v + 10},${v},0.5)`;
		g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3);
	}
	return toTex(c, [rx, ry]);
});

export const plasterTex = () => cached('plaster', () => {
	const {c, g} = mk(256, 256);
	const r = rng(5);
	g.fillStyle = '#8d9196'; g.fillRect(0, 0, 256, 256);
	// blocos de pedra cinza
	for (let y = 0; y < 256; y += 32) {
		const off = (y / 32) % 2 ? 32 : 0;
		for (let x = -off; x < 256; x += 64) {
			const v = 125 + r() * 30;
			g.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
			g.fillRect(x + 1, y + 1, 62, 30);
		}
	}
	for (let i = 0; i < 1500; i++) {
		g.fillStyle = `rgba(0,0,0,${r() * 0.08})`;
		g.fillRect(r() * 256, r() * 256, 2, 2);
	}
	return toTex(c, [2, 1]);
});

export const roofTex = () => cached('roof', () => {
	const {c, g} = mk(256, 256);
	g.fillStyle = '#1e2838'; g.fillRect(0, 0, 256, 256);
	for (let y = 0; y < 256; y += 16) {
		g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, 256, 3);
		for (let x = (y / 16) % 2 ? 0 : 16; x < 256; x += 32) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, y, 2, 16); }
	}
	return toTex(c, [3, 3]);
});

export const woodTex = (base: string, grain: string, key: string, planks = 1, rep: [number, number] = [1, 1], seed = 3) => cached(`wood${key}`, () => {
	const {c, g} = mk(256, 256);
	const r = rng(seed);
	g.fillStyle = base; g.fillRect(0, 0, 256, 256);
	const ph = 256 / planks;
	for (let p = 0; p < planks; p++) {
		for (let i = 0; i < 26; i++) {
			const y = p * ph + r() * ph;
			g.strokeStyle = grain; g.globalAlpha = 0.25 + r() * 0.35; g.lineWidth = 1 + r() * 1.6;
			g.beginPath(); g.moveTo(0, y);
			for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 2 * r());
			g.stroke();
		}
		g.globalAlpha = 0.6; g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, p * ph, 256, 2);
	}
	g.globalAlpha = 1;
	return toTex(c, rep);
});

export const pinkWood = () => woodTex('#e3a39c', '#9a5a55', 'pink', 1, [1, 1], 9);
export const darkWood = () => woodTex('#6b2f22', '#2c120c', 'dark', 1, [1, 1], 4);
export const floorWood = (rx = 4, ry = 4) => woodTex('#8a4a22', '#3d1a08', `floor${rx}`, 6, [rx, ry], 6);
export const gateWood = () => woodTex('#2a1c18', '#0d0705', 'gate', 1, [1, 2], 8);

export const wallpaperTex = (rx = 4, ry = 2) => cached(`wallpaper${rx}`, () => {
	const {c, g} = mk(256, 256);
	g.fillStyle = '#ead9b0'; g.fillRect(0, 0, 256, 256);
	// faixa verde vertical
	g.fillStyle = '#7f9a62'; g.fillRect(150, 0, 56, 256);
	g.fillStyle = '#6c8752'; g.fillRect(150, 0, 4, 256); g.fillRect(202, 0, 4, 256);
	const flower = (x: number, y: number) => {
		g.fillStyle = '#e37b53';
		for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 0, 7); g.fill(); }
		g.fillStyle = '#f7d36a'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
	};
	for (let y = 20; y < 256; y += 64) { flower(40, y); flower(100, y + 32); }
	return toTex(c, [rx, ry]);
});

export const plainWallTex = () => cached('plainwall', () => {
	const {c, g} = mk(128, 128);
	const r = rng(12);
	g.fillStyle = '#d8c28e'; g.fillRect(0, 0, 128, 128);
	for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(90,60,20,${r() * 0.05})`; g.fillRect(r() * 128, r() * 128, 3, 3); }
	return toTex(c, [3, 2]);
});

export const plaidTex = () => cached('plaid', () => {
	const {c, g} = mk(128, 128);
	g.fillStyle = '#4f7d2a'; g.fillRect(0, 0, 128, 128);
	g.fillStyle = 'rgba(25,50,15,0.75)';
	for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 10, 128); g.fillRect(0, i, 128, 10); }
	g.fillStyle = 'rgba(160,200,90,0.35)';
	for (let i = 16; i < 128; i += 32) { g.fillRect(i, 0, 3, 128); g.fillRect(0, i, 128, 3); }
	return toTex(c, [1, 1]);
});

export const stoneTex = () => cached('stone', () => {
	const {c, g} = mk(128, 128);
	const r = rng(31);
	g.fillStyle = '#8a7f78'; g.fillRect(0, 0, 128, 128);
	for (let i = 0; i < 900; i++) { const v = 90 + r() * 80; g.fillStyle = `rgba(${v},${v - 6},${v - 10},0.5)`; g.fillRect(r() * 128, r() * 128, 2 + r() * 4, 2 + r() * 4); }
	return toTex(c);
});

export const greyRockTex = () => cached('greyrock', () => {
	const {c, g} = mk(128, 128);
	const r = rng(41);
	g.fillStyle = '#6d6f78'; g.fillRect(0, 0, 128, 128);
	for (let i = 0; i < 1800; i++) { const v = 60 + r() * 120; g.fillStyle = `rgba(${v},${v},${v + 12},0.6)`; g.fillRect(r() * 128, r() * 128, 2, 2); }
	return toTex(c);
});

export const fabricTex = (color: string, key: string) => cached(`fabric${key}`, () => {
	const {c, g} = mk(64, 64);
	const r = rng(51);
	g.fillStyle = color; g.fillRect(0, 0, 64, 64);
	for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * 64, r() * 64, 1, 3); }
	return toTex(c);
});

export const skyTex = (top: string, bottom: string, key: string, mid?: string) => cached(`sky${key}`, () => {
	const {c, g} = mk(4, 256);
	const gr = g.createLinearGradient(0, 0, 0, 256);
	gr.addColorStop(0, top);
	if (mid) gr.addColorStop(0.55, mid);
	gr.addColorStop(1, bottom);
	g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
	return toTex(c);
});

// ---------- placas ----------
export const plateTex = (name: string) => cached(`plate${name}`, () => {
	const {c, g} = mk(512, 128);
	const r = rng(name.length * 977 + name.charCodeAt(0));
	g.fillStyle = '#8b6a45'; g.fillRect(0, 0, 512, 128);
	for (let i = 0; i < 30; i++) {
		g.strokeStyle = 'rgba(60,35,15,0.45)'; g.lineWidth = 1 + r() * 2;
		const y = r() * 128; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(150, y + 4, 350, y - 4, 512, y + r() * 4); g.stroke();
	}
	g.strokeStyle = 'rgba(30,15,5,0.8)'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 122);
	g.fillStyle = '#16110c';
	g.font = '900 96px "Arial Black", Arial, sans-serif';
	g.textAlign = 'center'; g.textBaseline = 'middle';
	g.fillText(name, 256, 70, 470);
	return toTex(c);
});

// ---------- detalhes de personagem ----------
export const dominoTex = (color: string, key: string, seed = 1) => cached(`domino${key}${seed}`, () => {
	const {c, g} = mk(128, 256);
	const r = rng(seed * 13 + 3);
	g.fillStyle = color; g.fillRect(0, 0, 128, 256);
	g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, 128, 10);
	g.fillStyle = '#0e1410';
	const n = 6 + Math.floor(r() * 4);
	for (let i = 0; i < n; i++) { g.beginPath(); g.arc(22 + r() * 84, 22 + r() * 212, 8, 0, 7); g.fill(); }
	return toTex(c);
});

// costelas: linha vertical segmentada, pares de arcos e pelve.
export const ribsTex = (color: string, key: string) => cached(`ribs${key}`, () => {
	const {c, g} = mk(256, 320);
	g.clearRect(0, 0, 256, 320);
	g.strokeStyle = color; g.fillStyle = color; g.lineCap = 'round';
	// coluna
	for (let y = 10; y < 215; y += 22) { g.fillRect(122, y, 12, 16); }
	// costelas
	g.lineWidth = 11;
	for (let i = 0; i < 6; i++) {
		const y = 22 + i * 30; const w = 98 - i * 4;
		for (const s of [-1, 1]) {
			g.beginPath();
			g.moveTo(128 + s * 10, y);
			g.bezierCurveTo(128 + s * (w * 0.7), y - 14, 128 + s * w, y + 6, 128 + s * (w - 8), y + 26);
			g.stroke();
		}
	}
	// pelve
	g.lineWidth = 12;
	for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 40, 272, 30, 22, 0, 0, Math.PI * 2); g.stroke(); }
	return toTex(c);
});

type FaceOpts = {kind: string; expr: string; tears?: string | null};
export const faceTex = ({kind, expr, tears}: FaceOpts) => cached(`face${kind}${expr}${tears}`, () => {
	const {c, g} = mk(256, 256);
	g.clearRect(0, 0, 256, 256);
	const glowEye = (x: number, y: number, col: string, rx: number, ry: number, rot = 0) => {
		const gr = g.createRadialGradient(x, y, 0, x, y, rx * 2.4);
		gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx * 2.4, ry * 2.4, rot, 0, 7); g.fill();
		g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill();
		g.fillStyle = 'rgba(255,240,240,0.95)'; g.beginPath(); g.ellipse(x, y, rx * 0.45, ry * 0.45, rot, 0, 7); g.fill();
	};
	const tearLines = (xs: number[], y: number, col: string, len = 70) => {
		g.strokeStyle = col; g.lineWidth = 9; g.lineCap = 'round';
		for (const x of xs) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + len); g.stroke(); }
	};
	if (kind === 'green') {
		glowEye(82, 108, '#ff2a2a', 15, 15);
		glowEye(174, 108, '#ff2a2a', 15, 15);
		if (tears) tearLines([82, 174], 128, tears === 'faint' ? 'rgba(80,150,255,0.55)' : '#3d8bff');
		g.lineWidth = 8; g.lineCap = 'round'; g.lineJoin = 'round';
		if (expr === 'grin') { g.strokeStyle = '#c0283a'; g.beginPath(); g.moveTo(88, 168); g.quadraticCurveTo(128, 196, 170, 166); g.stroke(); }
		if (expr === 'flat') { g.strokeStyle = '#c9c9d4'; g.beginPath(); g.moveTo(100, 178); g.lineTo(156, 178); g.stroke(); }
		if (expr === 'sad') { g.strokeStyle = '#c9c9d4'; g.beginPath(); g.moveTo(96, 190); g.quadraticCurveTo(128, 162, 160, 190); g.stroke(); }
		if (expr === 'open') { g.fillStyle = '#e8d9e6'; g.beginPath(); g.ellipse(128, 182, 18, 13, 0, 0, 7); g.fill(); }
		if (expr === 'zigzag' || expr === 'zigzag2') {
			g.strokeStyle = '#f4d2ea'; g.lineWidth = 7;
			const a = expr === 'zigzag' ? 0 : 6;
			g.beginPath(); g.moveTo(92, 176);
			for (let i = 1; i <= 6; i++) g.lineTo(92 + i * 12, 176 + (i % 2 ? -10 - a : 0));
			g.stroke();
		}
	} else if (kind === 'blue' || kind === 'blueDesat') {
		const ec = kind === 'blue' ? '#3fe3ff' : '#cfe3e4';
		glowEye(84, 108, ec, 22, 7, 0.25);
		glowEye(172, 108, ec, 22, 7, -0.25);
		if (tears) tearLines([84, 172], 120, kind === 'blue' ? '#7fd8ff' : 'rgba(230,240,240,0.9)', 80);
		g.lineCap = 'round';
		if (expr === 'flat') { g.strokeStyle = '#e8f4f6'; g.lineWidth = 8; g.beginPath(); g.moveTo(104, 176); g.lineTo(152, 176); g.stroke(); }
		if (expr === 'smile' || expr === 'grin') {
			g.fillStyle = '#f4f4f0';
			g.beginPath(); g.moveTo(58, 150); g.quadraticCurveTo(128, 236, 198, 150); g.quadraticCurveTo(128, 182, 58, 150); g.fill();
			g.strokeStyle = '#05070a'; g.lineWidth = 5;
			for (let i = 1; i < 8; i++) { const x = 58 + i * 17.5; g.beginPath(); g.moveTo(x, 150); g.lineTo(x, 210); g.stroke(); }
		}
		if (expr === 'smallOpen') { g.fillStyle = '#d8b0b0'; g.beginPath(); g.ellipse(128, 182, 14, 11, 0, 0, 7); g.fill(); }
	} else if (kind === 'villager') {
		if (expr === 'happy') {
			g.strokeStyle = '#111'; g.lineWidth = 8; g.lineCap = 'round';
			for (const x of [100, 156]) { g.beginPath(); g.moveTo(x - 12, 118); g.lineTo(x, 104); g.lineTo(x + 12, 118); g.stroke(); }
			g.fillStyle = '#3a0d0d'; g.beginPath(); g.moveTo(100, 140); g.quadraticCurveTo(128, 190, 156, 140); g.closePath(); g.fill();
			g.fillStyle = '#d94a4a'; g.beginPath(); g.ellipse(128, 162, 12, 6, 0, 0, 7); g.fill();
			return toTex(c);
		}
		if (expr === 'angry') {
			g.fillStyle = '#111'; g.beginPath(); g.ellipse(100, 114, 7, 10, 0, 0, 7); g.ellipse(156, 114, 7, 10, 0, 0, 7); g.fill();
			g.strokeStyle = '#111'; g.lineWidth = 8; g.lineCap = 'round';
			g.beginPath(); g.moveTo(80, 86); g.lineTo(114, 98); g.moveTo(176, 86); g.lineTo(142, 98); g.stroke();
			g.beginPath(); g.moveTo(108, 160); g.lineTo(148, 156); g.stroke();
			return toTex(c);
		}
		if (expr === 'oh') {
			g.fillStyle = '#111'; g.beginPath(); g.ellipse(100, 112, 8, 12, 0, 0, 7); g.ellipse(156, 112, 8, 12, 0, 0, 7); g.fill();
			g.strokeStyle = '#111'; g.lineWidth = 6; g.lineCap = 'round';
			g.beginPath(); g.moveTo(86, 86); g.lineTo(112, 82); g.moveTo(144, 80); g.lineTo(170, 90); g.stroke();
			g.fillStyle = '#3a0d0d'; g.beginPath(); g.ellipse(128, 160, 11, 13, 0, 0, 7); g.fill();
			return toTex(c);
		}
		const big = expr === 'shout' || expr === 'fear';
		g.fillStyle = '#111'; g.beginPath(); g.ellipse(100, 112, big ? 9 : 7, big ? 14 : 11, 0, 0, 7); g.ellipse(156, 112, big ? 9 : 7, big ? 14 : 11, 0, 0, 7); g.fill();
		g.strokeStyle = '#111'; g.lineWidth = 6; g.lineCap = 'round';
		if (big) { g.beginPath(); g.moveTo(84, expr === 'fear' ? 84 : 92); g.lineTo(114, expr === 'fear' ? 92 : 84); g.moveTo(172, expr === 'fear' ? 84 : 92); g.lineTo(142, expr === 'fear' ? 92 : 84); g.stroke(); }
		if (expr === 'shout') { g.fillStyle = '#3a0d0d'; g.beginPath(); g.ellipse(128, 165, 30, 24, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(104, 146, 48, 9); g.fillStyle = '#d94a4a'; g.beginPath(); g.ellipse(128, 178, 16, 8, 0, 0, 7); g.fill(); }
		else if (expr === 'fear') { g.beginPath(); g.moveTo(104, 168); for (let i = 1; i <= 6; i++) g.lineTo(104 + i * 8, 168 + (i % 2 ? -7 : 0)); g.stroke(); }
		else { g.beginPath(); g.arc(128, 150, 30, 0.25 * Math.PI, 0.75 * Math.PI); g.stroke(); }
	} else if (kind === 'adult') {
		g.fillStyle = '#111'; g.beginPath(); g.ellipse(100, 118, 7, 10, 0, 0, 7); g.ellipse(156, 118, 7, 10, 0, 0, 7); g.fill();
		g.strokeStyle = '#111'; g.lineWidth = 7; g.lineCap = 'round';
		g.beginPath(); g.moveTo(80, 96); g.lineTo(112, 88); g.stroke();
		g.beginPath(); g.moveTo(176, 96); g.lineTo(144, 88); g.stroke();
		g.beginPath(); g.arc(128, 196, 30, 1.2 * Math.PI, 1.8 * Math.PI); g.stroke();
	} else if (kind === 'baby') {
		g.fillStyle = '#111'; g.fillRect(96, 104, 10, 14); g.fillRect(150, 104, 10, 14);
		g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.arc(128, 140, 24, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
	}
	return toTex(c);
});

// rosto da criatura sobre madeira rosada
export const creatureFaceTex = (expr: string) => cached(`cface${expr}`, () => {
	const {c, g} = mk(512, 512);
	const wood = pinkWood().image as HTMLCanvasElement;
	g.drawImage(wood, 0, 0, 512, 512);
	g.fillStyle = 'rgba(255,220,225,0.15)'; g.fillRect(0, 0, 512, 512);
	const amberEye = (x: number, y: number, sad: boolean) => {
		g.fillStyle = '#2a0e06'; g.beginPath();
		if (!sad) { g.ellipse(x, y, 52, 44, 0, Math.PI, 2 * Math.PI); g.lineTo(x + 52, y + 8); g.lineTo(x - 52, y + 8); }
		else { g.ellipse(x, y, 38, 30, 0, 0, Math.PI); }
		g.fill();
		g.fillStyle = '#ffa21a';
		g.beginPath(); g.ellipse(x, y + (sad ? 8 : -10), 28, 19, 0, 0, 7); g.fill();
		g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(x, y + (sad ? 8 : -10), 11, 8, 0, 0, 7); g.fill();
	};
	if (expr === 'smile') {
		amberEye(170, 200, false); amberEye(342, 200, false);
		g.fillStyle = '#1a0a08';
		g.beginPath(); g.moveTo(110, 300); g.quadraticCurveTo(256, 470, 402, 300); g.quadraticCurveTo(256, 360, 110, 300); g.fill();
		g.fillStyle = '#f2ece0';
		for (let i = 0; i < 10; i++) { const x = 128 + i * 26; const y = 316 + Math.sin((i / 9) * Math.PI) * 38; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 13, y + 22); g.lineTo(x + 26, y); g.fill(); }
	} else if (expr === 'sad') {
		amberEye(170, 210, true); amberEye(342, 210, true);
		g.strokeStyle = '#ffb21a'; g.lineWidth = 16; g.lineCap = 'round';
		for (const x of [170, 342]) { g.beginPath(); g.moveTo(x, 240); g.lineTo(x - 4, 390); g.stroke(); }
		g.fillStyle = '#1a0a08';
		g.beginPath(); g.moveTo(170, 400); g.quadraticCurveTo(256, 300, 342, 400); g.quadraticCurveTo(256, 360, 170, 400); g.fill();
		g.fillStyle = '#f2ece0';
		for (let i = 0; i < 5; i++) { const x = 200 + i * 23; g.beginPath(); g.moveTo(x, 360 - Math.sin((i / 4) * Math.PI) * 10); g.lineTo(x + 11, 376); g.lineTo(x + 22, 360 - Math.sin((i / 4) * Math.PI) * 10); g.fill(); }
	} else {
		// neutro: olhos fechados em fenda e boca reta
		g.fillStyle = '#2a0e06';
		for (const x of [170, 342]) { g.beginPath(); g.ellipse(x, 215, 20, 22, 0, 0, 7); g.fill(); }
		g.fillRect(206, 350, 100, 14);
	}
	return toTex(c);
});

export const photoTex = () => cached('photo', () => {
	const {c, g} = mk(512, 384);
	g.fillStyle = '#c99a63'; g.fillRect(0, 0, 512, 384);
	const gr = g.createRadialGradient(256, 192, 60, 256, 192, 320);
	gr.addColorStop(0, 'rgba(255,235,190,0.6)'); gr.addColorStop(1, 'rgba(90,50,20,0.5)');
	g.fillStyle = gr; g.fillRect(0, 0, 512, 384);
	g.fillStyle = 'rgba(70,40,15,0.35)';
	for (let i = 0; i < 18; i++) g.fillRect(40 + i * 24, 300, 10, 10);
	const fig = (x: number) => {
		g.fillStyle = '#20150c';
		g.fillRect(x - 30, 150, 60, 80); // tronco
		g.fillRect(x - 48, 150, 16, 70); g.fillRect(x + 32, 150, 16, 70); // braços
		g.fillRect(x - 28, 232, 26, 60); g.fillRect(x + 2, 232, 26, 60); // pernas
		g.fillStyle = '#e8c79a'; g.fillRect(x - 22, 100, 44, 44); // cabeça
		g.fillStyle = '#20150c'; g.fillRect(x - 24, 92, 48, 14); // cabelo
		g.fillRect(x - 12, 115, 6, 8); g.fillRect(x + 6, 115, 6, 8);
	};
	fig(190); fig(322);
	// rabisco sobre o rosto direito
	g.strokeStyle = '#050302'; g.lineWidth = 7;
	const r = rng(77);
	g.beginPath(); g.moveTo(290, 95);
	for (let i = 0; i < 40; i++) g.lineTo(290 + r() * 64, 82 + r() * 70);
	g.stroke();
	return toTex(c);
});

export const cloudyTex = () => cached('cloudy', () => {
	const {c, g} = mk(512, 256);
	const gr = g.createLinearGradient(0, 0, 0, 256);
	gr.addColorStop(0, '#7f93ab'); gr.addColorStop(1, '#c7d0d8');
	g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
	const r = rng(91);
	for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(230,236,242,0.18)'; g.beginPath(); g.ellipse(r() * 512, 60 + r() * 140, 60 + r() * 80, 12 + r() * 16, 0, 0, 7); g.fill(); }
	return toTex(c);
});
