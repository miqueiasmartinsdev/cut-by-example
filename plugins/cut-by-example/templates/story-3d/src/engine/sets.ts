// Cenários de "A Corda": paredão de gelo, cabana do narrador, hospital, delegacia e cela.
// Cada local fica num x próprio. Avatares de frente olham para +z.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const WALL = new THREE.Vector3(0, 0, 0);
export const LODGE = new THREE.Vector3(300, 0, 0);
export const HOSP = new THREE.Vector3(600, 0, 0);
export const STATION = new THREE.Vector3(900, 0, 0);
export const CELL = new THREE.Vector3(1200, 0, 0);
// pontos fixos do paredão
export const KAI_POS = new THREE.Vector3(3, 48, 0.95);
export const RUI_POS = new THREE.Vector3(-2.2, 38.5, 1.7);
export const CRACK = new THREE.Vector3(13.5, 13.5, 0);
export const ROCK_X = -4.6;
export const WALL_TOP = 72;

const PI = Math.PI;
export const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({roughness: 0.8, metalness: 0, ...o});
export const rbox = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], r = 0.08) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), m); b.castShadow = true; b.receiveShadow = true; return b; };
const bx = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.receiveShadow = true; b.castShadow = true; return b; };
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, seg = 20) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); c.castShadow = true; c.receiveShadow = true; return c; };
const at = <T extends THREE.Object3D>(p: THREE.Object3D, o: T, x: number, y: number, z: number, ry = 0): T => { o.position.set(x, y, z); o.rotation.y = ry; p.add(o); return o; };
const floor = (p: THREE.Object3D, w: number, d: number, m: THREE.Material) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); f.rotation.x = -PI / 2; f.receiveShadow = true; p.add(f); return f; };
export const ctex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
	const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
	if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
	return t;
};
const rnd = (() => { let s = 12345; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();

// ---------- texturas ----------
const iceTex = (rep: [number, number]) => ctex(512, 512, (g) => {
	const gr = g.createLinearGradient(0, 0, 512, 512); gr.addColorStop(0, '#d8e8f2'); gr.addColorStop(1, '#b4cfe2'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
	for (let i = 0; i < 2600; i++) { const v = rnd(); g.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.25 * rnd()})` : `rgba(60,100,140,${0.14 * rnd()})`; const s = 2 + rnd() * 10; g.fillRect(rnd() * 512, rnd() * 512, s, s * (0.4 + rnd())); }
	g.strokeStyle = 'rgba(70,110,150,0.35)'; g.lineWidth = 2;
	for (let k = 0; k < 14; k++) { let x = rnd() * 512, y = rnd() * 512; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 8; j++) { x += (rnd() - 0.5) * 50; y += rnd() * 40; g.lineTo(x, y); } g.stroke(); }
}, rep);
const snowTex = (rep: [number, number]) => ctex(256, 256, (g) => { g.fillStyle = '#f4f8fc'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(170,200,225,0.25)' : 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 0, 7); g.fill(); } }, rep);
const skyTex = () => ctex(16, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#2f6fc4'); gr.addColorStop(0.32, '#7fb6e8'); gr.addColorStop(0.48, '#ffd6ae'); gr.addColorStop(0.53, '#ffe8cf'); gr.addColorStop(1, '#f2f2f2'); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); });
const logTex = (rep: [number, number]) => ctex(256, 256, (g) => { for (let y = 0; y < 256; y += 32) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#6b4226'); gr.addColorStop(0.5, '#8a5a34'); gr.addColorStop(1, '#4a2a16'); g.fillStyle = gr; g.fillRect(0, y, 256, 32); } g.strokeStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < 40; i++) { g.beginPath(); const x = rnd() * 256, y = rnd() * 256; g.moveTo(x, y); g.lineTo(x + 30, y + 1); g.stroke(); } }, rep);
const stoneTex = (rep: [number, number]) => ctex(256, 256, (g) => { g.fillStyle = '#4a4038'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { const x = c * 52 + (r % 2) * 26 - 26, y = r * 32; const v = 100 + rnd() * 70; g.fillStyle = `rgb(${v + 20},${v + 8},${v - 6})`; g.beginPath(); (g as any).roundRect(x + 3, y + 3, 46, 26, 8); g.fill(); } }, rep);
const woodTex = (base: string, rep: [number, number]) => ctex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = 2; for (let y = 0; y < 256; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); } for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${0.06 * rnd()})`; g.fillRect(rnd() * 256, rnd() * 256, 20 + rnd() * 30, 2); } }, rep);
const tileTex = (a: string, b: string, rep: [number, number]) => ctex(128, 128, (g) => { g.fillStyle = a; g.fillRect(0, 0, 128, 128); g.strokeStyle = b; g.lineWidth = 3; g.strokeRect(0, 0, 64, 64); g.strokeRect(64, 64, 64, 64); g.strokeRect(64, 0, 64, 64); g.strokeRect(0, 64, 64, 64); }, rep);
const brickTex = (rep: [number, number]) => ctex(256, 256, (g) => { g.fillStyle = '#1c2026'; g.fillRect(0, 0, 256, 256); for (let r = 0; r < 8; r++) for (let c = 0; c < 6; c++) { const v = 44 + rnd() * 22; g.fillStyle = `rgb(${v},${v + 4},${v + 10})`; g.fillRect(c * 56 + (r % 2) * 28 - 28, r * 32 + 2, 52, 28); } }, rep);
const stripeWall = () => ctex(512, 512, (g) => { g.fillStyle = '#eceef0'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#25272c'; g.fillRect(0, 300, 512, 70); g.fillStyle = '#cfd2d6'; g.fillRect(0, 300, 512, 6); g.fillRect(0, 364, 512, 6); g.fillStyle = '#d4d7db'; g.fillRect(0, 370, 512, 142); });
const windowNight = () => ctex(512, 640, (g) => { const gr = g.createLinearGradient(0, 0, 0, 640); gr.addColorStop(0, '#0b1a3a'); gr.addColorStop(1, '#2a4f86'); g.fillStyle = gr; g.fillRect(0, 0, 512, 640); g.fillStyle = '#fff'; for (let i = 0; i < 80; i++) g.fillRect(rnd() * 512, rnd() * 300, 2, 2); g.fillStyle = '#f6f2d8'; g.beginPath(); g.arc(380, 110, 42, 0, 7); g.fill(); g.fillStyle = '#dfeaf6'; g.beginPath(); g.moveTo(-20, 640); g.lineTo(150, 300); g.lineTo(260, 430); g.lineTo(360, 330); g.lineTo(540, 640); g.fill(); g.fillStyle = '#9fb8d6'; g.beginPath(); g.moveTo(150, 300); g.lineTo(190, 640); g.lineTo(-20, 640); g.fill(); g.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd() * 512, rnd() * 640, 2 + rnd() * 3, 0, 7); g.fill(); } });
const windowDay = () => ctex(512, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#9fd0f0'); gr.addColorStop(1, '#e8f4fb'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 512); g.lineTo(140, 280); g.lineTo(260, 400); g.lineTo(380, 250); g.lineTo(512, 512); g.fill(); });
// foto dos dois amigos (porta-retrato da cabana)
const drawClimber = (g: CanvasRenderingContext2D, x: number, y: number, s: number, suit: string, helmet: string) => {
	g.fillStyle = suit; g.fillRect(x - 20 * s, y, 40 * s, 44 * s); g.fillRect(x - 32 * s, y, 12 * s, 40 * s); g.fillRect(x + 20 * s, y, 12 * s, 40 * s);
	g.fillStyle = '#f2f2f2'; g.fillRect(x - 20 * s, y + 44 * s, 19 * s, 40 * s); g.fillRect(x + 1 * s, y + 44 * s, 19 * s, 40 * s);
	g.fillStyle = '#f3c74a'; g.fillRect(x - 14 * s, y - 28 * s, 28 * s, 26 * s);
	g.fillStyle = helmet; g.fillRect(x - 16 * s, y - 34 * s, 32 * s, 12 * s);
	g.fillStyle = '#222'; g.fillRect(x - 7 * s, y - 18 * s, 4 * s, 4 * s); g.fillRect(x + 3 * s, y - 18 * s, 4 * s, 4 * s); g.fillRect(x - 6 * s, y - 9 * s, 12 * s, 2 * s);
};
export const photoTex = () => ctex(320, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#7fb6e8'); gr.addColorStop(0.6, '#ffe0c0'); gr.addColorStop(0.62, '#f4f8fc'); g.fillStyle = gr; g.fillRect(0, 0, 320, 256); g.fillStyle = '#dfeaf6'; g.beginPath(); g.moveTo(0, 160); g.lineTo(90, 60); g.lineTo(170, 150); g.lineTo(250, 70); g.lineTo(320, 160); g.fill(); drawClimber(g, 120, 130, 1.1, '#1fc8ef', '#a9c4d6'); drawClimber(g, 200, 130, 1.1, '#f4f4f4', '#c81e2a'); g.fillStyle = '#c81e2a'; g.fillRect(186, 136, 28, 8); });
// tela do computador com a gravação
const screenCache = new Map<string, THREE.Texture>();
export const footageTex = (kind: 'idle' | 'rock', f = 0) => {
	const blink = Math.floor(f / 8) % 2;
	const key = kind + blink;
	if (!screenCache.has(key)) screenCache.set(key, ctex(512, 320, (g) => {
		const gr = g.createLinearGradient(0, 0, 512, 320); gr.addColorStop(0, '#c9dcea'); gr.addColorStop(1, '#8fb0c8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 320);
		g.strokeStyle = 'rgba(60,90,120,0.4)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * 47, 0); g.lineTo(i * 47 + 20, 320); g.stroke(); }
		g.strokeStyle = '#ff6a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(290, 170); g.lineTo(240, 228); g.stroke();
		drawClimber(g, 292, 130, 0.7, '#1fc8ef', '#a9c4d6'); drawClimber(g, 236, 214, 0.7, '#f4f4f4', '#c81e2a');
		if (kind === 'rock') { g.fillStyle = '#3a3634'; g.beginPath(); g.moveTo(170, 20); g.lineTo(232, -4); g.lineTo(276, 50); g.lineTo(242, 108); g.lineTo(176, 98); g.lineTo(150, 52); g.fill(); g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.moveTo(176, 30); g.lineTo(226, 12); g.lineTo(206, 52); g.fill(); g.strokeStyle = '#ff2a2a'; g.lineWidth = 5; g.beginPath(); g.arc(214, 52, 76, 0, 7); g.stroke(); }
		g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, 0, 512, 34);
		if (blink === 0) { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(24, 17, 9, 0, 7); g.fill(); }
		g.fillStyle = '#fff'; g.font = 'bold 20px Arial'; g.fillText('REC', 40, 25); g.fillText('12/02/2019  14:32', 300, 25);
		g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 3; for (const [x, y, dx, dy] of [[14, 48, 1, 1], [498, 48, -1, 1], [14, 306, 1, -1], [498, 306, -1, -1]]) { g.beginPath(); g.moveTo(x, y + dy * 24); g.lineTo(x, y); g.lineTo(x + dx * 24, y); g.stroke(); }
	}));
	return screenCache.get(key)!;
};
// monitor cardíaco (a linha anda com o quadro)
const ecgCache = new Map<number, THREE.Texture>();
export const ecgTex = (f: number) => {
	const k = ((f % 30) + 30) % 30;
	if (!ecgCache.has(k)) ecgCache.set(k, ctex(256, 160, (g) => {
		g.fillStyle = '#061a14'; g.fillRect(0, 0, 256, 160); g.strokeStyle = 'rgba(40,120,90,0.35)'; for (let x = 0; x < 256; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 160); g.stroke(); }
		g.strokeStyle = '#3cff9a'; g.lineWidth = 4; g.shadowColor = '#3cff9a'; g.shadowBlur = 8; g.beginPath();
		const head = (k / 30) * 256; let pen = false;
		for (let x = 0; x <= 256; x += 2) { const ph = ((x - head + 512) % 128) / 128; let y = 90; if (ph > 0.4 && ph < 0.45) y = 90 - (ph - 0.4) * 1600; else if (ph >= 0.45 && ph < 0.5) y = 10 + (ph - 0.45) * 2600; else if (ph >= 0.5 && ph < 0.55) y = 140 - (ph - 0.5) * 1000; if (x > head && x < head + 18) { pen = false; continue; } if (!pen) { g.moveTo(x, y); pen = true; } else g.lineTo(x, y); }
		g.stroke(); g.shadowBlur = 0; g.fillStyle = '#3cff9a'; g.font = 'bold 26px Arial'; g.fillText('72', 200, 40);
	}));
	return ecgCache.get(k)!;
};
const textTex = (t: string, col: string, size = 120) => ctex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.font = `900 ${size}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = '#2a1206'; g.strokeText(t, 128, 136); g.fillStyle = col; g.fillText(t, 128, 136); });

// ---------- fogo ----------
const flameMat = new THREE.MeshBasicMaterial({color: '#ffb02a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
const flameMat2 = new THREE.MeshBasicMaterial({color: '#ff4a12', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
const mkFlame = (h: number) => { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.ConeGeometry(h * 0.35, h, 7), flameMat2); a.position.y = h / 2; g.add(a); const b = new THREE.Mesh(new THREE.ConeGeometry(h * 0.2, h * 0.7, 7), flameMat); b.position.y = h * 0.35; g.add(b); return g; };
export const animFlames = (g: THREE.Group, f: number) => g.children.forEach((fl, i) => { const k = 1 + 0.25 * Math.sin(f * 0.6 + i * 1.7) + 0.12 * Math.sin(f * 1.3 + i); fl.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k)); });

export type Sets = ReturnType<typeof buildSets>;

export const buildSets = (scene: THREE.Scene) => {
	// ================= PAREDÃO DE GELO =================
	const wall = new THREE.Group(); scene.add(wall);
	const ice = std({map: iceTex([7, 5]), roughness: 0.35, metalness: 0.05});
	at(wall, bx(140, WALL_TOP + 4, 6, ice), 0, WALL_TOP / 2 - 2, -3);
	const snowM = std({map: snowTex([40, 40]), roughness: 0.9});
	at(wall, rbox(140, 2.4, 9, snowM, 0.8), 0, WALL_TOP + 0.6, -2);
	const ice2 = std({map: iceTex([2, 3]), roughness: 0.4, color: '#e6f0f8'});
	for (const [x, y, w, h, d] of [[-34, 30, 12, 50, 5], [-22, 58, 9, 20, 3], [30, 40, 14, 60, 6], [24, 18, 6, 28, 2.5], [-20, 10, 8, 18, 3], [44, 18, 10, 30, 8], [-48, 18, 12, 34, 9]] as const) {
		const b = rbox(w, h, d, ice2, 0.6); b.position.set(x, y, d / 2 - 0.5); b.rotation.z = (rnd() - 0.5) * 0.08; wall.add(b);
	}
	for (const [x, y] of [[8, 44], [-8, 50], [8, 30], [-9, 26], [7, 58], [-10, 62]] as const) { const b = rbox(2.2, 0.9, 1.4, ice2, 0.3); b.position.set(x, y, 0.5); wall.add(b); }
	// fissura com a câmera presa
	const crackM = std({color: '#26394a', roughness: 0.6});
	const crack = new THREE.Group(); wall.add(crack); crack.position.set(CRACK.x, 0, 0);
	for (let i = 0; i < 12; i++) { const b = bx(0.7 + 0.4 * Math.sin(i * 1.7), 2.2, 0.3, crackM); b.position.set(0.25 * Math.sin(i * 2.3), 3 + i * 2, 0.02); b.rotation.z = 0.15 * Math.sin(i * 1.3); crack.add(b); }
	const mkGopro = (frosty: boolean) => {
		const gp = new THREE.Group();
		gp.add(rbox(0.95, 0.72, 0.6, std({color: '#3a3d42', roughness: 0.5}), 0.08));
		const front = bx(0.9, 0.66, 0.04, std({color: '#16181c', roughness: 0.3})); front.position.z = 0.31; gp.add(front);
		const lens = cyl(0.2, 0.22, 0.2, std({color: '#0a0c10', roughness: 0.1, metalness: 0.6})); lens.rotation.x = PI / 2; lens.position.set(-0.18, 0, 0.4); gp.add(lens);
		const glass = new THREE.Mesh(new THREE.CircleGeometry(0.14, 20), new THREE.MeshStandardMaterial({color: '#2a4a7a', roughness: 0.05, metalness: 0.8})); glass.position.set(-0.18, 0, 0.51); gp.add(glass);
		const scr = bx(0.3, 0.22, 0.03, new THREE.MeshBasicMaterial({color: '#7fb6e8'})); scr.position.set(0.24, 0.12, 0.33); gp.add(scr);
		const led = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({color: '#ff2020', toneMapped: false})); led.position.set(0.32, 0.24, 0.33); gp.add(led); gp.userData.led = led;
		if (frosty) { const frost = std({color: '#ffffff', roughness: 0.9}); for (const [x, y, w] of [[0.3, 0.38, 0.45], [-0.32, 0.37, 0.3], [0.45, -0.2, 0.12]] as const) { const s = rbox(w, 0.14, 0.66, frost, 0.06); s.position.set(x, y, 0); gp.add(s); } }
		return gp;
	};
	const gopro = mkGopro(true);
	gopro.position.set(CRACK.x, CRACK.y, 0.42); gopro.rotation.set(-0.1, -0.25, 0.32); wall.add(gopro);
	// neve no chão e montes
	floor(wall, 900, 900, snowM).position.z = 200;
	for (const [x, z, r, h] of [[-80, 60, 40, 50], [90, 90, 55, 70], [-140, 180, 70, 90], [160, 220, 80, 110], [0, 320, 90, 80], [-60, 260, 50, 55]] as const) {
		const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), std({color: '#e8f0f8', roughness: 0.9, flatShading: true})); m.position.set(x, h / 2 - 2, z); m.receiveShadow = true; wall.add(m);
	}
	for (const [x, z, s] of [[-12, 12, 3], [10, 14, 2.4], [-18, 5, 2], [20, 7, 2.6]] as const) { const m = new THREE.Mesh(new THREE.SphereGeometry(s, 12, 8), snowM); m.scale.y = 0.35; m.position.set(x, 0, z); m.receiveShadow = true; wall.add(m); }
	const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 16), new THREE.MeshBasicMaterial({map: skyTex(), side: THREE.BackSide, fog: false, toneMapped: false}));
	scene.add(sky);
	// rocha
	const rockM = std({color: '#4a4440', roughness: 0.95, flatShading: true});
	const rockGeo = new THREE.IcosahedronGeometry(4.2, 1); { const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); v.multiplyScalar(0.82 + 0.3 * Math.abs(Math.sin(v.x * 3.1 + v.y * 1.7 + v.z * 2.3))); p.setXYZ(i, v.x, v.y, v.z); } rockGeo.computeVertexNormals(); }
	const rock = new THREE.Mesh(rockGeo, rockM); rock.castShadow = true; rock.visible = false; scene.add(rock);
	const snowCap = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 6), std({color: '#ffffff', roughness: 0.9, flatShading: true})); snowCap.scale.set(1.3, 0.5, 1.2); snowCap.position.set(0.5, 3.2, 0.4); rock.add(snowCap);
	// estilhaços de neve/gelo
	const debris = new THREE.Group(); scene.add(debris);
	for (let i = 0; i < 40; i++) { const d = rbox(0.3 + rnd() * 0.6, 0.25 + rnd() * 0.45, 0.3 + rnd() * 0.5, i % 3 ? snowM : ice2, 0.08); d.userData.v = new THREE.Vector3(rnd() - 0.5, rnd() * 0.9 + 0.25, rnd() - 0.2).normalize(); d.userData.s = 0.6 + rnd(); debris.add(d); }
	debris.visible = false;

	// ================= CABANA DO NARRADOR =================
	const lodge = new THREE.Group(); lodge.position.copy(LODGE); scene.add(lodge);
	floor(lodge, 30, 30, std({map: woodTex('#7a4e2c', [6, 6])}));
	const logs = std({map: logTex([4, 3])});
	at(lodge, bx(30, 14, 0.6, logs), 0, 7, -5.4);
	at(lodge, bx(0.6, 14, 20, logs), -9.5, 7, 4);
	at(lodge, bx(0.6, 14, 20, logs), 10, 7, 4);
	at(lodge, bx(30, 0.6, 20, logs), 0, 12, 4);
	const rug = cyl(4.6, 4.6, 0.08, std({color: '#2c4a7a'}), 40); rug.position.set(0, 0.04, 1.6); lodge.add(rug);
	const rug2 = cyl(3.6, 3.6, 0.1, std({color: '#d9b25a'}), 40); rug2.position.set(0, 0.05, 1.6); lodge.add(rug2);
	// poltrona azul-marinho — vão interno |x| < 2.05, encosto a partir de z = -0.95
	const velvet = std({color: '#1f3f78', roughness: 0.9});
	const chair = new THREE.Group(); lodge.add(chair);
	at(chair, rbox(4.0, 1.0, 2.9, velvet, 0.3), 0, 1.1, 0.5);
	at(chair, rbox(5.4, 4.6, 1.1, velvet, 0.4), 0, 2.9, -1.5);
	at(chair, rbox(5.6, 0.7, 1.3, velvet, 0.3), 0, 5.0, -1.5);
	for (const x of [-2.45, 2.45]) { at(chair, rbox(0.8, 2.6, 3.6, velvet, 0.3), x, 1.6, 0.1); at(chair, rbox(1.0, 0.5, 3.7, velvet, 0.22), x, 3.0, 0.1); }
	for (const [x, z] of [[-2.2, -1.6], [2.2, -1.6], [-2.2, 1.7], [2.2, 1.7]] as const) at(chair, cyl(0.18, 0.14, 0.6, std({color: '#2a1a10'})), x, 0.3, z);
	// lareira de pedra à esquerda
	const stone = std({map: stoneTex([2, 3])});
	const fp = new THREE.Group(); fp.position.set(-6.4, 0, -4.0); lodge.add(fp);
	at(fp, bx(5, 9, 2, stone), 0, 4.5, 0);
	at(fp, bx(3, 2.6, 0.4, std({color: '#120a06'})), 0, 1.6, 1.0);
	at(fp, bx(6, 0.5, 2.6, std({map: woodTex('#5a3418', [1, 1])})), 0, 5.4, 0.3);
	const flames = new THREE.Group(); fp.add(flames); flames.position.set(0, 0.45, 1.05);
	for (const [x, h] of [[-0.8, 1.2], [-0.2, 1.7], [0.4, 1.4], [0.9, 1.0]] as const) { const fl = mkFlame(h); fl.position.x = x; flames.add(fl); }
	for (const x of [-0.6, 0.4]) { const l = cyl(0.2, 0.2, 1.6, std({color: '#3a2212'})); l.rotation.z = PI / 2; l.position.set(x, 0.5, 1.0); fp.add(l); }
	at(fp, cyl(0.18, 0.18, 0.7, std({color: '#f2ead8'})), -2.0, 6.0, 0.6);
	const candle = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({color: '#ffcf6a', toneMapped: false})); candle.position.set(-2.0, 6.45, 0.6); fp.add(candle);
	const photoFrame = new THREE.Group(); at(fp, photoFrame, 1.2, 6.6, 0.75); photoFrame.rotation.set(-0.12, 0.2, 0);
	photoFrame.add(rbox(1.9, 1.6, 0.15, std({color: '#c89a4a', metalness: 0.4, roughness: 0.4}), 0.05));
	{ const p = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.28), new THREE.MeshStandardMaterial({map: photoTex(), roughness: 0.5})); p.position.z = 0.09; photoFrame.add(p); }
	// estante à direita
	const shelf = new THREE.Group(); shelf.position.set(7.0, 0, -4.4); lodge.add(shelf);
	at(shelf, bx(4, 9, 1.4, std({map: woodTex('#3a2414', [1, 2])})), 0, 4.5, 0);
	const bookCols = ['#b8322a', '#2a6ab8', '#e0b030', '#3a8a4a', '#7a3ab0', '#e07a2a', '#f0f0f0'];
	for (let r = 0; r < 4; r++) { at(shelf, bx(3.6, 0.15, 1.2, std({color: '#2a1a0e'})), 0, 1.4 + r * 2.1, 0.15); let x = -1.6; let i = r * 3; while (x < 1.5) { const w = 0.22 + ((i * 7) % 5) * 0.05; const h = 1.2 + ((i * 3) % 4) * 0.15; at(shelf, bx(w, h, 1.0, std({color: bookCols[i % bookCols.length]})), x + w / 2, 1.48 + r * 2.1 + h / 2, 0.2); x += w + 0.03; i++; } }
	// janela com montanhas à noite
	const win = new THREE.Group(); win.position.set(2.6, 7.6, -5.05); lodge.add(win);
	win.add(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 4.4), new THREE.MeshBasicMaterial({map: windowNight(), toneMapped: false})));
	for (const [x, y, w, h] of [[0, 2.3, 4.1, 0.35], [0, -2.3, 4.3, 0.45], [-1.95, 0, 0.35, 4.6], [1.95, 0, 0.35, 4.6], [0, 0, 0.18, 4.4], [0, 0, 3.6, 0.18]] as const) at(win, bx(w, h, 0.3, std({color: '#2a1a0e'})), x, y, 0.12);
	// mesinha (caneca e câmera ficam aqui quando não estão na mão)
	const table = new THREE.Group(); table.position.set(3.9, 0, 1.2); lodge.add(table);
	at(table, cyl(1.0, 1.0, 0.18, std({color: '#5a3418'})), 0, 2.6, 0);
	at(table, cyl(0.15, 0.2, 2.5, std({color: '#3a2212'})), 0, 1.3, 0);
	at(lodge, cyl(0.08, 0.08, 6.5, std({color: '#222'})), -3.8, 3.25, -3.4);
	at(lodge, cyl(0.5, 0.9, 1.0, std({color: '#f2d59a', emissive: '#ffb04a', emissiveIntensity: 0.9})), -3.8, 6.8, -3.4);

	// ================= HOSPITAL =================
	const hosp = new THREE.Group(); hosp.position.copy(HOSP); scene.add(hosp);
	floor(hosp, 30, 30, std({map: tileTex('#d6e4e6', '#b8cacc', [8, 8])}));
	const hw = std({color: '#cfe6e8'});
	at(hosp, bx(30, 14, 0.5, hw), 0, 7, -6.5); at(hosp, bx(0.5, 14, 20, hw), -8, 7, 3); at(hosp, bx(0.5, 14, 20, hw), 8, 7, 3); at(hosp, bx(30, 0.5, 20, std({color: '#eef6f6'})), 0, 12.5, 3);
	at(hosp, bx(30, 1.2, 0.55, std({color: '#7fb8bc'})), 0, 3.2, -6.4);
	const hwin = new THREE.Group(); hwin.position.set(-3.8, 7.4, -6.2); hosp.add(hwin);
	hwin.add(new THREE.Mesh(new THREE.PlaneGeometry(4, 3.6), new THREE.MeshBasicMaterial({map: windowDay(), toneMapped: false})));
	for (const [x, y, w, h] of [[0, 1.9, 4.4, 0.3], [0, -1.9, 4.4, 0.3], [-2.1, 0, 0.3, 4], [2.1, 0, 0.3, 4], [0, 0, 0.15, 3.6]] as const) at(hwin, bx(w, h, 0.25, std({color: '#f4f4f4'})), x, y, 0.1);
	const metal = std({color: '#c8ccd0', metalness: 0.6, roughness: 0.35});
	const bed = new THREE.Group(); hosp.add(bed);
	at(bed, bx(4.4, 0.4, 6.4, metal), 0, 1.3, -1.6);
	at(bed, rbox(4.2, 0.9, 6.2, std({color: '#f4f6f8'}), 0.2), 0, 1.95, -1.6);
	at(bed, bx(4.6, 4.2, 0.3, metal), 0, 2.4, -4.95);
	at(bed, bx(4.6, 2.2, 0.3, metal), 0, 1.4, 1.75);
	for (const [x, z] of [[-2, -4.6], [2, -4.6], [-2, 1.5], [2, 1.5]] as const) at(bed, cyl(0.1, 0.1, 1.2, metal), x, 0.6, z);
	for (const x of [-2.35, 2.35]) at(bed, bx(0.12, 0.9, 3.0, metal), x, 3.0, -3.0);
	const pillow = rbox(3.4, 2.2, 1.0, std({color: '#ffffff'}), 0.4); pillow.position.set(0, 3.4, -4.25); pillow.rotation.x = -0.3; bed.add(pillow);
	const blanket = rbox(3.0, 1.4, 4.0, std({color: '#8ec8e0'}), 0.3); blanket.position.set(0, 3.1, -0.8); bed.add(blanket);
	const fold = rbox(3.1, 0.3, 0.6, std({color: '#ffffff'}), 0.12); fold.position.set(0, 3.9, -1.6); bed.add(fold);
	const mon = new THREE.Group(); mon.position.set(3.9, 0, -3.6); mon.rotation.y = -0.5; hosp.add(mon);
	at(mon, cyl(0.1, 0.1, 5.6, metal), 0, 2.8, 0);
	at(mon, rbox(2.2, 1.6, 0.6, std({color: '#e8ecee'}), 0.1), 0, 6.0, 0);
	const ecg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.25), new THREE.MeshBasicMaterial({map: ecgTex(0), toneMapped: false})); ecg.position.set(0, 6.0, 0.31); mon.add(ecg);
	const drip = new THREE.Group(); drip.position.set(-3.6, 0, -2.6); hosp.add(drip);
	at(drip, cyl(0.07, 0.07, 7, metal), 0, 3.5, 0); at(drip, rbox(0.8, 1.2, 0.3, std({color: '#cfeefa', transparent: true, opacity: 0.8}), 0.1), 0.4, 6.4, 0);
	const qmarks = new THREE.Group(); hosp.add(qmarks);
	for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: textTex('?', '#ffd84a', 200), transparent: true, depthWrite: false})); qmarks.add(s); }

	// ================= DELEGACIA =================
	const st = new THREE.Group(); st.position.copy(STATION); scene.add(st);
	floor(st, 40, 30, std({map: tileTex('#8a8f96', '#6a6f76', [10, 8])}));
	const sw = std({map: stripeWall()});
	at(st, bx(40, 13, 0.5, sw), 0, 6.5, -7.5); at(st, bx(0.5, 13, 24, sw), -8, 6.5, 2); at(st, bx(0.5, 13, 24, sw), 17, 6.5, 2); at(st, bx(40, 0.5, 24, std({color: '#dfe2e6'})), 0, 13, 2);
	at(st, bx(0.4, 13, 9, sw), 6, 6.5, -3); at(st, bx(40, 13, 0.5, sw), 0, 6.5, 9.5);
	at(st, bx(6, 3.4, 0.1, std({color: '#2a3038', roughness: 0.1, metalness: 0.7})), -3.0, 7.2, -7.2);
	const tbl = std({color: '#3a3f48', roughness: 0.5, metalness: 0.3});
	at(st, bx(6, 0.3, 3.0, tbl), 0, 3.0, 0);
	for (const [x, z] of [[-2.8, -1.3], [2.8, -1.3], [-2.8, 1.3], [2.8, 1.3]] as const) at(st, cyl(0.1, 0.1, 2.9, tbl), x, 1.45, z);
	const chairM = std({color: '#22252a'});
	const mkChair = (p: THREE.Object3D, x: number, z: number, ry: number) => { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; p.add(c); at(c, bx(2.4, 0.25, 2.2, chairM), 0, 1.47, 0); at(c, bx(2.4, 3.0, 0.25, chairM), 0, 2.9, -1.2); for (const [a, b] of [[-1.05, -0.95], [1.05, -0.95], [-1.05, 0.95], [1.05, 0.95]] as const) at(c, cyl(0.07, 0.07, 1.4, chairM), a, 0.7, b); return c; };
	mkChair(st, 0, 3.2, PI); mkChair(st, 0, -3.2, 0);
	const lampSt = new THREE.Group(); lampSt.position.set(0, 10.5, 0); st.add(lampSt);
	at(lampSt, cyl(0.04, 0.04, 2.5, std({color: '#111'})), 0, 1.25, 0);
	at(lampSt, cyl(0.3, 1.2, 0.8, std({color: '#2a2d33', side: THREE.DoubleSide})), 0, 0, 0);
	at(lampSt, new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({color: '#fff6d8', toneMapped: false})), 0, -0.3, 0);
	at(st, bx(0.9, 0.06, 1.2, std({color: '#f4f2ea'})), 1.2, 3.18, 0.1, 0.2);
	// mesa do computador (à direita da divisória)
	const desk = new THREE.Group(); desk.position.set(11.5, 0, 0); st.add(desk);
	at(desk, bx(7, 0.3, 3.2, std({map: woodTex('#9a8a72', [1, 1])})), 0, 3.0, 0);
	for (const [x, z] of [[-3.2, -1.4], [3.2, -1.4], [-3.2, 1.4], [3.2, 1.4]] as const) at(desk, cyl(0.1, 0.1, 2.9, tbl), x, 1.45, z);
	const monitor = new THREE.Group(); monitor.position.set(-0.9, 3.15, 0.7); monitor.rotation.y = PI - 0.3; desk.add(monitor);
	at(monitor, bx(0.5, 0.15, 0.5, std({color: '#111'})), 0, 0.07, 0);
	at(monitor, bx(0.2, 1.0, 0.2, std({color: '#111'})), 0, 0.6, 0);
	at(monitor, rbox(3.6, 2.3, 0.25, std({color: '#16181c', roughness: 0.4}), 0.06), 0, 2.1, 0);
	const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 2.08), new THREE.MeshBasicMaterial({map: footageTex('idle'), toneMapped: false})); screen.position.set(0, 2.1, 0.13); monitor.add(screen);
	const deskCam = mkGopro(false); deskCam.position.set(1.7, 3.55, 0.5); deskCam.rotation.y = -0.5; desk.add(deskCam);
	at(desk, bx(2.4, 0.12, 0.8, std({color: '#22252a'})), -0.6, 3.21, -0.5);
	mkChair(desk, 0, -2.9, 0);
	const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(1.7, 3.3, 0.5), new THREE.Vector3(1.0, 3.17, 0.9), new THREE.Vector3(0.0, 3.17, 1.0), new THREE.Vector3(-0.7, 3.4, 0.9)]), 12, 0.04, 6), std({color: '#111'})); desk.add(cable);
	const pin = new THREE.Group(); pin.position.set(0.5, 7, -7.2); desk.add(pin);
	{ pin.add(bx(5, 3.4, 0.15, std({color: '#a8784a'}))); const ph = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.28), new THREE.MeshStandardMaterial({map: photoTex()})); ph.position.set(-1.2, 0.4, 0.09); pin.add(ph); const ph2 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshStandardMaterial({map: footageTex('idle')})); ph2.position.set(1.0, -0.4, 0.09); pin.add(ph2); }

	// ================= CELA =================
	const cell = new THREE.Group(); cell.position.copy(CELL); scene.add(cell);
	floor(cell, 40, 30, std({color: '#2a2e34', roughness: 0.95}));
	const brick = std({map: brickTex([4, 3])});
	at(cell, bx(30, 13, 0.5, brick), 0, 6.5, -5); at(cell, bx(0.5, 13, 30, brick), -7, 6.5, 2); at(cell, bx(0.5, 13, 30, brick), 7, 6.5, 2); at(cell, bx(30, 0.5, 30, std({color: '#15181c'})), 0, 13, 2);
	const barM = std({color: '#4a5058', metalness: 0.7, roughness: 0.35});
	for (let x = -6.65; x <= 6.7; x += 0.95) at(cell, cyl(0.11, 0.11, 12, barM, 10), x, 6, 0.3);
	for (const y of [0.3, 6.4, 11.8]) at(cell, bx(13.6, 0.3, 0.3, barM), 0, y, 0.3);
	const cwin = new THREE.Group(); cwin.position.set(2.5, 9.6, -4.7); cell.add(cwin);
	cwin.add(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({color: '#9cc8ff', toneMapped: false})));
	for (let i = -1; i <= 1; i++) at(cwin, cyl(0.07, 0.07, 1.6, barM), i * 0.6, 0, 0.1);
	at(cell, rbox(4.5, 0.5, 2, std({color: '#5a6068'}), 0.1), -4.0, 1.8, -3.8);
	at(cell, rbox(4.0, 0.3, 1.8, std({color: '#c8c2b0'}), 0.1), -4.0, 2.2, -3.8);
	const tally = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), new THREE.MeshBasicMaterial({map: ctex(256, 128, (g) => { g.strokeStyle = 'rgba(230,230,220,0.75)'; g.lineWidth = 5; for (let k = 0; k < 4; k++) { const x0 = 10 + k * 62; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x0 + i * 11, 20); g.lineTo(x0 + i * 11 + 3, 100); g.stroke(); } g.beginPath(); g.moveTo(x0 - 6, 80); g.lineTo(x0 + 44, 40); g.stroke(); } }), transparent: true}));
	tally.position.set(4.2, 5.6, -4.74); cell.add(tally);
	const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({color: '#ffe0a0', toneMapped: false})); bulb.position.set(-2, 11.6, 4); cell.add(bulb);

	return {wall, lodge, hosp, st, cell, sky, rock, debris, gopro, flames, table, ecg, qmarks, screen, deskCam, mkGopro};
};
