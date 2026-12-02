// Visual dos gêmeos: Billy (azul) e Cronos (vermelho).
// Cabeça branca, moletom preto com chamas, calça preta com faixa, tênis brancos e coroa de cristais.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type TwinStyle = 'billy' | 'cronos';
export const SKIN = '#f4f4f6';

const PAL = {
	billy: {main: '#1f6dff', light: '#28d4ff', glow: '#3aa8ff'},
	cronos: {main: '#ff1717', light: '#ff4a4a', glow: '#ff2a2a'},
};
const BLACK = '#111113';

const cache = new Map<string, THREE.Texture>();
const tex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
	if (cache.has(key)) return cache.get(key)!;
	const c = document.createElement('canvas'); c.width = w; c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
	cache.set(key, t);
	return t;
};

// versão dessaturada de uma textura (quarto final)
export const desatTex = (t: THREE.Texture) => {
	const key = `desat${t.uuid}`;
	if (cache.has(key)) return cache.get(key)!;
	const src = t.image as HTMLCanvasElement;
	const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
	const g = c.getContext('2d')!;
	g.filter = 'saturate(0.2) brightness(0.95)';
	g.drawImage(src, 0, 0);
	const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace;
	cache.set(key, d);
	return d;
};

// chama estilizada (três línguas), base em (x, y), largura w, altura h
const flame = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string) => {
	g.fillStyle = col;
	g.beginPath();
	g.moveTo(x - w / 2, y);
	g.quadraticCurveTo(x - w / 2 - w * 0.1, y - h * 0.45, x - w * 0.3, y - h * 0.7);
	g.quadraticCurveTo(x - w * 0.18, y - h * 0.45, x - w * 0.1, y - h * 0.5);
	g.quadraticCurveTo(x - w * 0.12, y - h * 0.85, x + w * 0.05, y - h);
	g.quadraticCurveTo(x + w * 0.02, y - h * 0.62, x + w * 0.2, y - h * 0.55);
	g.quadraticCurveTo(x + w * 0.28, y - h * 0.72, x + w * 0.38, y - h * 0.78);
	g.quadraticCurveTo(x + w * 0.6, y - h * 0.35, x + w / 2, y);
	g.closePath(); g.fill();
};

const shade = (g: CanvasRenderingContext2D, w: number, h: number) => {
	const gr = g.createLinearGradient(0, 0, 0, h);
	gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.1)');
	g.fillStyle = gr; g.fillRect(0, 0, w, h);
};

const torsoFront = (s: TwinStyle) => tex(`tf2${s}`, 256, 256, (g) => {
	const p = PAL[s];
	g.fillStyle = BLACK; g.fillRect(0, 0, 256, 256);
	// gola do capuz
	g.strokeStyle = '#26262a'; g.lineWidth = 8; g.beginPath(); g.moveTo(66, 0); g.quadraticCurveTo(128, 64, 190, 0); g.stroke();
	g.fillStyle = p.main; g.beginPath(); g.moveTo(112, 26); g.lineTo(128, 50); g.lineTo(144, 26); g.fill();
	// cordões coloridos com ponteiras brancas
	g.strokeStyle = p.main; g.lineWidth = 9; g.lineCap = 'round';
	g.beginPath(); g.moveTo(104, 22); g.lineTo(100, 92); g.moveTo(152, 22); g.lineTo(156, 92); g.stroke();
	g.fillStyle = '#ffffff'; g.fillRect(94, 88, 12, 18); g.fillRect(150, 88, 12, 18);
	// chama no peito
	flame(g, 160, 182, 52, 74, p.main);
	g.fillStyle = BLACK; g.beginPath(); g.ellipse(162, 168, 9, 13, 0, 0, 7); g.fill();
	// barra
	g.fillStyle = '#0a0a0b'; g.fillRect(0, 230, 256, 26);
	shade(g, 256, 256);
});

const torsoPlain = (s: TwinStyle, back: boolean) => tex(`tp2${s}${back}`, 256, 256, (g) => {
	g.fillStyle = BLACK; g.fillRect(0, 0, 256, 256);
	if (back) { g.strokeStyle = '#26262a'; g.lineWidth = 6; g.beginPath(); g.moveTo(40, 0); g.quadraticCurveTo(128, 110, 216, 0); g.stroke(); }
	g.fillStyle = '#0a0a0b'; g.fillRect(0, 230, 256, 26);
	shade(g, 256, 256);
});

// manga preta com chamas, punho colorido e mão branca
const sleeve = (s: TwinStyle) => tex(`sl2${s}`, 128, 256, (g) => {
	const p = PAL[s];
	g.fillStyle = BLACK; g.fillRect(0, 0, 128, 256);
	flame(g, 50, 178, 90, 96, p.main);
	flame(g, 100, 178, 50, 56, p.light);
	g.fillStyle = '#0a0a0b'; g.fillRect(0, 178, 128, 14);
	g.fillStyle = p.main; g.fillRect(0, 186, 128, 6);
	g.fillStyle = SKIN; g.fillRect(0, 192, 128, 64);
	shade(g, 128, 256);
});

// calça preta com faixa diagonal colorida na lateral
const pants = (s: TwinStyle, outer: boolean) => tex(`pa2${s}${outer}`, 128, 256, (g) => {
	const p = PAL[s];
	g.fillStyle = BLACK; g.fillRect(0, 0, 128, 256);
	if (outer) {
		g.fillStyle = p.main;
		g.beginPath(); g.moveTo(96, 40); g.lineTo(120, 40); g.lineTo(60, 230); g.lineTo(40, 230); g.closePath(); g.fill();
	}
	shade(g, 128, 256);
});

// rosto: olhos coloridos brilhantes e boca preta, com as variações da folha de personagem
export const toonFace = (expr: string, tears: string | null, s: TwinStyle = 'billy') => tex(`face2${s}${expr}${tears}`, 256, 256, (g) => {
	const p = PAL[s];
	g.clearRect(0, 0, 256, 256);
	const glowFill = (draw: () => void) => {
		g.save(); g.shadowColor = p.glow; g.shadowBlur = 18; g.fillStyle = p.main; draw(); g.fill(); g.restore();
		g.fillStyle = p.light; draw(); g.fill();
	};
	const eye = (side: number) => {
		const x = 128 + side * 46;
		if (expr === 'smile') {
			// olhos felizes ^ ^
			g.save(); g.shadowColor = p.glow; g.shadowBlur = 14; g.strokeStyle = p.main; g.lineWidth = 12; g.lineCap = 'round';
			g.beginPath(); g.moveTo(x - 20, 124); g.lineTo(x, 104); g.lineTo(x + 20, 124); g.stroke(); g.restore();
			return;
		}
		if (expr === 'flat') { glowFill(() => { g.beginPath(); g.rect(x - 24, 110, 48, 10); }); return; }
		if (expr === 'open' || expr === 'zigzag' || expr === 'zigzag2' || expr === 'shout') {
			glowFill(() => { g.beginPath(); g.ellipse(x, 116, 17, 20, 0, 0, 7); });
			g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - 4, 110, 5, 6, 0, 0, 7); g.fill();
			return;
		}
		if (expr === 'sad' || expr === 'smallOpen') {
			// olhos caídos (canto externo para baixo)
			glowFill(() => { g.beginPath(); g.moveTo(x - side * 26, 124); g.lineTo(x + side * 22, 104); g.lineTo(x + side * 22, 118); g.quadraticCurveTo(x, 132, x - side * 26, 124); });
			return;
		}
		// padrão "grin": olhos bravos (canto interno para baixo)
		glowFill(() => { g.beginPath(); g.moveTo(x + side * 26, 102); g.lineTo(x - side * 22, 122); g.quadraticCurveTo(x - side * 2, 134, x + side * 24, 120); g.closePath(); });
	};
	eye(-1); eye(1);
	if (tears) {
		g.strokeStyle = tears === 'pale' ? 'rgba(235,240,245,0.95)' : tears === 'faint' ? 'rgba(120,190,255,0.6)' : '#58b8ff';
		g.lineWidth = 8; g.lineCap = 'round';
		for (const sd of [-1, 1]) { const x = 128 + sd * 46; g.beginPath(); g.moveTo(x, 136); g.lineTo(x, 210); g.stroke(); }
	}
	g.strokeStyle = '#141414'; g.fillStyle = '#141414'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';
	if (expr === 'grin') {
		g.beginPath(); g.moveTo(94, 168); g.quadraticCurveTo(130, 196, 166, 166); g.stroke();
		g.beginPath(); g.moveTo(166, 166); g.lineTo(172, 158); g.stroke();
	} else if (expr === 'smile') {
		g.beginPath(); g.moveTo(98, 160); g.quadraticCurveTo(128, 214, 158, 160); g.closePath(); g.fill();
		g.fillStyle = p.main; g.beginPath(); g.ellipse(128, 188, 14, 7, 0, 0, 7); g.fill();
	} else if (expr === 'flat') {
		g.fillRect(110, 174, 36, 8);
	} else if (expr === 'sad') {
		g.beginPath(); g.moveTo(104, 186); g.quadraticCurveTo(128, 164, 152, 186); g.stroke();
	} else if (expr === 'shout') {
		g.beginPath(); g.moveTo(92, 156); g.quadraticCurveTo(128, 150, 164, 156); g.quadraticCurveTo(170, 214, 128, 220); g.quadraticCurveTo(86, 214, 92, 156); g.fill();
		g.fillStyle = '#ffffff'; g.fillRect(100, 158, 56, 9);
		g.fillStyle = p.main; g.beginPath(); g.ellipse(128, 204, 20, 9, 0, 0, 7); g.fill();
	} else if (expr === 'open' || expr === 'smallOpen') {
		const r = expr === 'open' ? 14 : 10;
		g.beginPath(); g.ellipse(128, 178, r, r * 1.2, 0, 0, 7); g.fill();
	} else {
		const a = expr === 'zigzag2' ? 4 : 0;
		g.beginPath(); g.moveTo(98, 176);
		for (let i = 1; i <= 6; i++) g.lineTo(98 + i * 10, 176 + (i % 2 ? -8 - a : 0));
		g.stroke();
	}
});

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({roughness: 0.7, metalness: 0, ...o});
const rb = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const mk = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };

// materiais por face: [+x, -x, +y, -y, frente(+z), costas(-z)]
export const twinMaterials = (s: TwinStyle) => {
	const plain = std({color: BLACK});
	const skin = std({color: SKIN, roughness: 0.55});
	const side = std({map: torsoPlain(s, false)});
	const torso = [side, side, plain, plain, std({map: torsoFront(s)}), std({map: torsoPlain(s, true)})];
	const sl = std({map: sleeve(s)});
	const arm = [sl, sl, plain, skin, sl, sl];
	const pIn = std({map: pants(s, false)});
	const pOut = std({map: pants(s, true)});
	// perna esquerda (+x) tem a faixa em +x; a direita (-x) em -x
	const legL = [pOut, pIn, plain, plain, pIn, pIn];
	const legR = [pIn, pOut, plain, plain, pIn, pIn];
	return {torso, arm, legL, legR, skin, all: [plain, skin, side, ...torso, sl, pIn, pOut]};
};

// coroa, capuz e tênis presos às juntas
export const addTwinExtras = (s: TwinStyle, neck: THREE.Group, torso: THREE.Group, legs: THREE.Group[], mats: THREE.MeshStandardMaterial[]) => {
	const p = PAL[s];
	const band = std({color: '#141416', roughness: 0.5});
	const crystal = std({color: p.main, emissive: p.main, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.1});
	const crystalDark = std({color: '#1a1a1e', roughness: 0.3});
	const gemLight = std({color: p.light, emissive: p.light, emissiveIntensity: 0.9, roughness: 0.2});
	mats.push(band, crystal, crystalDark, gemLight);
	const crown = new THREE.Group(); crown.position.y = 1.28; neck.add(crown);
	const ring = mk(rb(1.6, 0.4, 1.6, 0.12), band); crown.add(ring);
	// cristais em volta do topo, os da frente maiores
	const spikes: [number, number, number, number][] = [];
	for (let i = 0; i < 12; i++) {
		const a = (i / 12) * Math.PI * 2;
		const front = Math.cos(a);
		spikes.push([Math.sin(a) * 0.66, Math.cos(a) * 0.66, 0.34 + 0.2 * Math.max(0, front) + (i % 2) * 0.08, i]);
	}
	spikes.forEach(([x, z, h, i]) => {
		const c = mk(new THREE.ConeGeometry(0.21, h, 4), i % 3 === 2 ? crystalDark : crystal);
		c.position.set(x, 0.18 + h / 2, z);
		c.rotation.set(z * 0.55, (i * 0.7) % 1, -x * 0.55);
		crown.add(c);
	});
	// gema em losango na frente
	const gemFrame = mk(new THREE.BoxGeometry(0.42, 0.42, 0.08), crystal); gemFrame.rotation.z = Math.PI / 4; gemFrame.position.set(0, 0.05, 0.83); crown.add(gemFrame);
	const gemIn = mk(new THREE.BoxGeometry(0.24, 0.24, 0.1), gemLight); gemIn.rotation.z = Math.PI / 4; gemIn.position.set(0, 0.05, 0.85); crown.add(gemIn);
	// capuz nas costas
	const hood = std({color: '#151517'});
	mats.push(hood);
	const h = mk(rb(1.5, 0.75, 0.5, 0.22), hood); h.position.set(0, 1.72, -0.62); h.rotation.x = 0.3; torso.add(h);
	// tênis brancos grossos
	const groups: THREE.Group[] = [];
	for (const lg of legs) {
		const g = new THREE.Group(); lg.add(g); groups.push(g);
		const sh = std({color: '#f6f6f8', roughness: 0.45});
		mats.push(sh);
		const m = mk(rb(1.08, 0.5, 1.16, 0.14), sh); m.position.set(0, -1.8, 0.06); g.add(m);
		if (s === 'cronos') { const r = std({color: '#e01818'}); mats.push(r); const so = mk(rb(1.1, 0.12, 1.18, 0.05), r); so.position.set(0, -2.0, 0.06); g.add(so); }
	}
	return groups;
};
