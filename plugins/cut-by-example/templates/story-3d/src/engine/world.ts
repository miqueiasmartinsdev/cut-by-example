// Mundo de "A Corda": elenco, objetos de mão, luz e câmera.
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {Avatar} from './cast';
import {buildSets, Sets, std, rbox, ctex, animFlames, ecgTex} from './sets';

export type EnvName = 'wall' | 'rec' | 'whatif' | 'lodge' | 'hosp' | 'station' | 'cell';
const PI = Math.PI;
const UP = new THREE.Vector3(0, 1, 0);

// rostos desenhados (dormindo e tonto)
const drawFace = (draw: (g: CanvasRenderingContext2D) => void) => ctex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = '#1a1a1a'; g.fillStyle = '#1a1a1a'; g.lineWidth = 9; g.lineCap = 'round'; draw(g); });
const FACE_SLEEP = () => drawFace((g) => { for (const x of [84, 172]) { g.beginPath(); g.arc(x, 112, 20, 0.15 * PI, 0.85 * PI); g.stroke(); } g.beginPath(); g.moveTo(112, 176); g.quadraticCurveTo(128, 182, 144, 176); g.stroke(); });
const FACE_DIZZY = () => drawFace((g) => { g.lineWidth = 6; for (const x of [84, 172]) { g.beginPath(); for (let a = 0; a < 4 * PI; a += 0.2) { const r = 3 + a * 1.9; g.lineTo(x + Math.cos(a) * r, 110 + Math.sin(a) * r); } g.stroke(); } g.lineWidth = 8; g.beginPath(); g.moveTo(100, 180); for (let i = 1; i <= 7; i++) g.lineTo(100 + i * 8, 180 + (i % 2 ? -8 : 0)); g.stroke(); });
const starTex = () => ctex(128, 128, (g) => { g.fillStyle = '#ffe14a'; g.strokeStyle = '#a86a00'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 24 : 56, a = -PI / 2 + i * PI / 5; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); });
const puffTex = () => ctex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
// jaqueta com arnês desenhado
const suitTex = (base: string, stripe: string | null) => ctex(256, 256, (g) => {
	g.fillStyle = base; g.fillRect(0, 0, 256, 256);
	if (stripe) { g.fillStyle = stripe; g.beginPath(); g.moveTo(40, 0); g.lineTo(128, 150); g.lineTo(216, 0); g.lineTo(186, 0); g.lineTo(128, 104); g.lineTo(70, 0); g.fill(); g.fillRect(0, 200, 256, 22); }
	else { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(120, 0, 16, 256); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 210, 256, 46); }
	g.fillStyle = '#23262c'; g.fillRect(58, 0, 26, 256); g.fillRect(172, 0, 26, 256); g.fillRect(40, 176, 176, 28);
	g.fillStyle = '#c8ccd2'; g.fillRect(114, 172, 28, 36);
});
const uniformTex = (base: string) => ctex(256, 256, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(98, 0); g.lineTo(128, 60); g.lineTo(158, 0); g.fill(); g.fillStyle = '#10142a'; g.fillRect(120, 18, 16, 120); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(40, 70, 50, 34); g.fillRect(166, 70, 50, 34); g.fillStyle = '#141414'; g.fillRect(0, 216, 256, 26); g.fillStyle = '#d8b040'; g.fillRect(114, 214, 28, 30); });

export class World {
	renderer: THREE.WebGLRenderer;
	scene = new THREE.Scene();
	camera: THREE.PerspectiveCamera;
	composer: EffectComposer;
	bloom: UnrealBloomPass;
	hemi = new THREE.HemisphereLight();
	sun = new THREE.DirectionalLight();
	s: Sets;
	urano: Avatar; kai: Avatar; rui: Avatar; inv: Avatar; guard: Avatar; gA: Avatar; gB: Avatar; gC: Avatar;
	all: Avatar[] = [];
	pts: THREE.PointLight[] = [];
	cssFilter = 'none';
	ropes: THREE.Mesh[] = [];
	knife = new THREE.Group(); axe = new THREE.Group(); axe2 = new THREE.Group(); mug = new THREE.Group(); handCam: THREE.Group;
	stars = new THREE.Group(); puffs = new THREE.Group();
	snow: THREE.Points;
	sling: THREE.Mesh; wrap: THREE.Mesh;
	faceSleep: THREE.Texture; faceDizzy: THREE.Texture;
	props: THREE.Object3D[] = [];
	steam: THREE.Sprite[] = [];
	steamAt(f: number) { this.steam.forEach((st) => { const i = st.userData.i as number; const t = ((f * 0.025 + i / 3) % 1); st.position.set(-0.1 + i * 0.1 + 0.06 * Math.sin(f * 0.1 + i), 0.45 + t * 0.9, 0); st.material.opacity = Math.sin(t * PI) * 0.8; }); }

	constructor(canvas: HTMLCanvasElement, width: number, height: number) {
		this.renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance'});
		this.renderer.setPixelRatio(1); this.renderer.setSize(width, height, false);
		this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1600);
		this.scene.add(this.hemi, this.sun, this.sun.target);
		this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.03;
		for (let i = 0; i < 4; i++) { const l = new THREE.PointLight('#ffffff', 0, 30, 1.5); this.pts.push(l); this.scene.add(l); }
		this.s = buildSets(this.scene);
		this.faceSleep = FACE_SLEEP(); this.faceDizzy = FACE_DIZZY();

		const add = (a: Avatar) => { this.scene.add(a.root); this.all.push(a); return a; };
		const YEL = '#f3c74a';
		// capacete de escalada: casco arredondado brilhante, aba, frisos de ventilação, lanterna e jugular
		const helmet = (a: Avatar, col: string, lamp = true) => {
			const shell = new THREE.MeshPhysicalMaterial({color: col, roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.15});
			const dark = std({color: '#1c1d22', roughness: 0.6});
			const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, PI * 2, 0, PI / 2), shell); dome.scale.set(0.98, 0.95, 1.04); dome.position.y = 1.02; dome.castShadow = true; a.neck.add(dome);
			const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), dark); rim.rotation.x = PI / 2; rim.scale.set(0.99, 1.05, 1); rim.position.y = 1.03; a.neck.add(rim);
			for (const [x, z, ry] of [[-0.3, 0.25, 0], [0.3, 0.25, 0], [-0.3, -0.3, 0], [0.3, -0.3, 0]] as const) { const v = rbox(0.12, 0.05, 0.38, dark, 0.02); const y = 1.02 + 0.95 * Math.sqrt(Math.max(0, 1 - x * x / 0.96 - z * z / 1.08)); v.position.set(x, y - 0.01, z); v.rotation.set(-z * 0.9, ry, x * 0.9); a.neck.add(v); }
			for (const sx of [-1, 1]) { const st = rbox(0.06, 0.75, 0.08, dark, 0.02); st.position.set(sx * 0.72, 0.78, 0.25); st.rotation.x = -0.25; a.neck.add(st); }
			const chin = rbox(1.0, 0.06, 0.08, dark, 0.02); chin.position.set(0, 0.42, 0.6); a.neck.add(chin);
			if (lamp) { const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 40), std({color: '#2a2a30'})); band.rotation.x = PI / 2; band.scale.set(1.0, 1.06, 1); band.position.y = 1.3; a.neck.add(band);
				const body = rbox(0.42, 0.3, 0.22, std({color: '#2a2a2a', roughness: 0.4}), 0.06); body.position.set(0, 1.32, 1.08); a.neck.add(body);
				const g = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshBasicMaterial({color: '#fff6c8', toneMapped: false})); g.position.set(0, 1.32, 1.195); a.neck.add(g); }
		};
		// quepe de polícia: copa alargada, faixa escura, cordão dourado, pala envernizada e brasão
		const policeCap = (a: Avatar, col: string) => {
			const top = std({color: col, roughness: 0.7});
			const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.84, 0.36, 32), top); crown.position.y = 1.66; crown.scale.z = 1.06; crown.castShadow = true; a.neck.add(crown);
			const band = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.3, 32), std({color: '#0d0f1a', roughness: 0.5})); band.position.y = 1.36; band.scale.z = 1.06; a.neck.add(band);
			const cord = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.035, 6, 32, PI), std({color: '#e0b84a', metalness: 0.8, roughness: 0.3})); cord.rotation.x = PI / 2; cord.scale.y = 1.06; cord.position.y = 1.32; a.neck.add(cord);
			const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 32, 1, false, -PI / 2, PI), new THREE.MeshPhysicalMaterial({color: '#0a0a0c', roughness: 0.15, clearcoat: 1})); visor.scale.set(1, 1, 0.62); visor.position.set(0, 1.23, 0.42); visor.rotation.x = 0.22; a.neck.add(visor);
			const badge = rbox(0.3, 0.34, 0.06, std({color: '#ffd23f', metalness: 0.8, roughness: 0.25}), 0.04); badge.position.set(0, 1.62, 1.02); badge.rotation.x = -0.2; a.neck.add(badge);
		};
		const harness = (a: Avatar) => { const m = std({color: '#23262c'}); for (const x of [-0.45, 0.45]) { const l = rbox(1.02, 0.22, 1.04, m, 0.05); l.position.set(0, -0.55, 0); (x < 0 ? a.legR : a.legL).add(l); } const c = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 14), std({color: '#d0d4da', metalness: 0.8, roughness: 0.3})); c.position.set(0.2, 0.12, 0.56); a.torso.add(c); };
		const shades = (a: Avatar) => { const g = rbox(1.15, 0.28, 0.08, std({color: '#0c0c0e', roughness: 0.15, metalness: 0.5}), 0.05); g.position.set(0, 0.82, 0.74); a.neck.add(g); };
		const pack = (a: Avatar, col: string) => { const p = rbox(1.6, 1.9, 0.8, std({color: col}), 0.2); p.position.set(0, 1.05, -0.88); a.torso.add(p); const r = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 16), std({color: '#ff6a1a'})); r.position.set(0, 1.3, -1.32); a.torso.add(r); };

		this.urano = add(new Avatar({name: 'UranoBlox', style: 'billy', face: {kind: 'toon', expr: 'grin'}}));
		this.kai = add(new Avatar({name: 'Kai', skin: YEL, shirt: suitTex('#1fc8ef', null), pants: '#dff3f7', shoes: '#2a2f38', face: {kind: 'villager', expr: '@tenso'}}));
		helmet(this.kai, '#a9c4d6'); harness(this.kai);
		this.rui = add(new Avatar({name: 'Rui', skin: YEL, shirt: suitTex('#f4f4f4', '#d0202c'), pants: '#eeeeee', shoes: '#2a2f38', face: {kind: 'villager', expr: '@serio'}}));
		helmet(this.rui, '#c81e2a'); harness(this.rui);
		{ const stripe = std({color: '#d0202c'}); for (const lg of [this.rui.legL, this.rui.legR]) { const s = rbox(1.0, 0.3, 1.02, stripe, 0.04); s.position.y = -1.3; lg.add(s); } }
		this.sling = rbox(1.12, 1.4, 1.12, std({color: '#fbfbfb'}), 0.12); this.sling.position.set(0, -1.1, 0); this.rui.armL.add(this.sling);
		this.wrap = rbox(1.06, 0.35, 1.08, std({color: '#fbfbfb'}), 0.06); this.wrap.position.set(0, -1.2, 0); this.rui.legR.add(this.wrap);
		this.inv = add(new Avatar({name: 'Investigador', skin: YEL, shirt: uniformTex('#2346b8'), pants: '#1d2f7a', shoes: '#101010', face: {kind: 'villager', expr: '@serio'}}));
		policeCap(this.inv, '#1b2a8a');
		this.guard = add(new Avatar({name: 'Guarda', skin: '#c98a5a', shirt: uniformTex('#1f3aa0'), pants: '#18266a', shoes: '#101010', face: {kind: 'villager', expr: '@severo'}}));
		policeCap(this.guard, '#16206a');
		for (const a of [this.inv, this.guard]) { const b = rbox(0.36, 0.42, 0.08, std({color: '#ffd23f', metalness: 0.7, roughness: 0.3}), 0.04); b.position.set(-0.5, 1.5, 0.53); a.torso.add(b); }
		this.gA = add(new Avatar({name: 'Escaladora', skin: YEL, shirt: suitTex('#e0408a', null), pants: '#3a2a4a', shoes: '#222', face: {kind: 'villager', expr: '@feliz'}}));
		helmet(this.gA, '#ffffff'); pack(this.gA, '#6a3a9a');
		this.gB = add(new Avatar({name: 'EscaladorLaranja', skin: '#c98a5a', shirt: suitTex('#ff8a1a', null), pants: '#2a2a30', shoes: '#222', face: {kind: 'villager', expr: '@serio'}}));
		helmet(this.gB, '#ffd21a'); pack(this.gB, '#2a4a8a');
		this.gC = add(new Avatar({name: 'EscaladorVerde', skin: YEL, shirt: suitTex('#3ccf6a', null), pants: '#2a3a2a', shoes: '#222', face: {kind: 'villager', expr: '@empolgado'}}));
		helmet(this.gC, '#2a7ae0'); pack(this.gC, '#8a5a2a');

		// cordas
		for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 8), std({color: i === 3 ? '#2ad0a0' : '#ff5a1a', roughness: 0.7})); r.castShadow = true; r.visible = false; this.scene.add(r); this.ropes.push(r); }
		// faca
		{ const h = rbox(0.2, 0.22, 0.55, std({color: '#151515'}), 0.05); this.knife.add(h); const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.75), std({color: '#e8ecf0', metalness: 0.9, roughness: 0.15})); b.position.z = 0.62; this.knife.add(b); }
		// piquetas
		for (const ax of [this.axe, this.axe2]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 8), std({color: '#2a2a30'})); s.position.y = -0.4; ax.add(s); const hd = rbox(0.14, 0.2, 1.1, std({color: '#c8ccd2', metalness: 0.8, roughness: 0.3}), 0.03); hd.position.set(0, -1.3, -0.25); ax.add(hd); }
		// xícara de chá de porcelana com pires e vapor
		{ const por = new THREE.MeshPhysicalMaterial({color: '#fbf8f2', roughness: 0.2, clearcoat: 1});
			const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.42, 24, 1, true), por); cup.castShadow = true; this.mug.add(cup);
			const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), por); bottom.rotation.x = PI / 2; bottom.position.y = -0.21; this.mug.add(bottom);
			const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.23, 0.4, 24, 1, true), new THREE.MeshStandardMaterial({color: '#f0ece4', side: THREE.BackSide})); this.mug.add(inner);
			const tea = new THREE.Mesh(new THREE.CircleGeometry(0.31, 20), std({color: '#a8641e', roughness: 0.15})); tea.rotation.x = -PI / 2; tea.position.y = 0.13; this.mug.add(tea);
			const gold = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.018, 6, 28), std({color: '#d8b048', metalness: 0.8, roughness: 0.3})); gold.rotation.x = PI / 2; gold.position.y = 0.21; this.mug.add(gold);
			const h = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16), por); h.position.set(0.36, 0.02, 0); this.mug.add(h);
			const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.36, 0.06, 28), por); saucer.position.y = -0.24; saucer.castShadow = true; this.mug.add(saucer);
			const steamT = ctex(64, 128, (g) => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(32, 120); g.bezierCurveTo(8, 90, 56, 50, 32, 8); g.stroke(); });
			for (let i = 0; i < 3; i++) { const st = new THREE.Sprite(new THREE.SpriteMaterial({map: steamT, transparent: true, depthWrite: false})); st.scale.set(0.3, 0.6, 1); st.userData.i = i; this.steam.push(st); this.mug.add(st); } }
		this.handCam = this.s.mkGopro(false);
		// estrelinhas da tontura e nuvens de neve
		for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: starTex(), transparent: true, depthWrite: false, toneMapped: false})); this.stars.add(s); }
		const pt = puffTex();
		for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: pt, color: '#ffffff', transparent: true, depthWrite: false})); s.userData.a = (i / 14) * PI * 2; this.puffs.add(s); }
		this.props = [this.knife, this.axe, this.axe2, this.mug, this.handCam, this.stars, this.puffs];
		this.props.forEach((p) => this.scene.add(p));
		// neve caindo
		const N = 1800, pos = new Float32Array(N * 3);
		for (let i = 0; i < N; i++) { pos[i * 3] = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 60; pos[i * 3 + 1] = ((i * 0.6180339) % 1) * 80; pos[i * 3 + 2] = (Math.cos(i * 78.233) * 12345.678 % 1) * 40; }
		const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		this.snow = new THREE.Points(geo, new THREE.PointsMaterial({color: '#ffffff', size: 0.22, transparent: true, opacity: 0.9, depthWrite: false}));
		this.snow.userData.base = pos.slice(); this.scene.add(this.snow);

		this.composer = new EffectComposer(this.renderer);
		this.composer.setPixelRatio(1); this.composer.setSize(width, height);
		this.composer.addPass(new RenderPass(this.scene, this.camera));
		this.bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.3, 0.4, 0.88);
		this.composer.addPass(this.bloom);
		this.composer.addPass(new OutputPass());
	}

	env = 'wall' as EnvName;
	setEnv(name: EnvName, f = 0) {
		this.env = name; this.cssFilter = 'none'; this.scene.fog = null; this.scene.background = new THREE.Color('#0a0c10');
		const set = (hc: string, hg: string, hi: number, sc: string, si: number) => { this.hemi.color.set(hc); this.hemi.groundColor.set(hg); this.hemi.intensity = hi; this.sun.color.set(sc); this.sun.intensity = si; };
		const outdoor = name === 'wall' || name === 'rec' || name === 'whatif';
		this.s.sky.visible = outdoor; this.snow.visible = outdoor;
		if (outdoor) {
			set('#dcefff', '#9fb4c8', 1.55, '#ffe0bc', 2.3);
			this.scene.fog = new THREE.Fog('#e6eef6', 160, 760);
			if (name === 'rec') this.cssFilter = 'saturate(0.78) contrast(1.12) brightness(1.03)';
			if (name === 'whatif') { set('#ffd0c0', '#5a3a3a', 1.2, '#ff9a7a', 2.0); this.cssFilter = 'saturate(0.7) contrast(1.2) sepia(0.22)'; }
		} else if (name === 'lodge') {
			set('#ffe2c0', '#3a2418', 0.75, '#ffcf98', 0.9);
			const fl = 1 + 0.18 * Math.sin(f * 0.7) + 0.1 * Math.sin(f * 1.9);
			this.light(0, new THREE.Vector3(293.6, 2.4, -1.8), '#ff8a3a', 34 * fl, 22);
			this.light(1, new THREE.Vector3(296.2, 6.0, -2.6), '#ffc080', 26, 18);
			this.light(2, new THREE.Vector3(301.5, 7.5, 6), '#ffe8c8', 22, 22);
			animFlames(this.s.flames, f);
		} else if (name === 'hosp') {
			set('#eafcff', '#8ab0b4', 1.7, '#f4fbff', 1.5);
			this.light(0, new THREE.Vector3(596, 8, -4), '#cfeeff', 18, 20);
		} else if (name === 'station') {
			set('#eef2f8', '#555a62', 1.35, '#f6f8ff', 1.2);
			this.light(0, new THREE.Vector3(900, 9.6, 0), '#fff0d0', 40, 16);
			this.light(1, new THREE.Vector3(910.6, 6.5, 2.0), '#bfe0ff', 14, 10);
		} else if (name === 'cell') {
			set('#6a88b0', '#1c2230', 1.0, '#a8d0ff', 1.3);
			this.light(0, new THREE.Vector3(1199, 10, 5), '#ffd8a0', 50, 26);
			this.light(1, new THREE.Vector3(1202, 7.5, 1.5), '#8ab8ff', 30, 14);
		}
		this.s.ecg.material.map = ecgTex(f);
	}

	reset() {
		this.all.forEach((a) => { a.reset(); a.root.scale.setScalar(1); a.root.rotation.set(0, 0, 0); });
		this.pts.forEach((l) => (l.intensity = 0));
		this.ropes.forEach((r) => (r.visible = false));
		this.props.forEach((m) => { m.visible = false; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.setScalar(1); if (m.parent !== this.scene) this.scene.add(m); });
		this.sling.visible = false; this.wrap.visible = false;
		this.s.rock.visible = false; this.s.debris.visible = false; this.s.qmarks.visible = false;
		this.bloom.strength = 0.3;
		this.camera.up.set(0, 1, 0);
	}

	// posição de mundo de um ponto local de uma parte do avatar
	pt(a: Avatar, part: THREE.Object3D, x: number, y: number, z: number) { a.root.updateMatrixWorld(true); return part.localToWorld(new THREE.Vector3(x, y, z)); }
	harnessPt(a: Avatar) { return this.pt(a, a.torso, 0.2, 0.12, 0.62); }
	handPt(a: Avatar, left = false) { return this.pt(a, left ? a.armL : a.armR, 0, -1.95, 0); }
	rope(i: number, a: THREE.Vector3, b: THREE.Vector3) {
		const r = this.ropes[i]; r.visible = true; const d = b.clone().sub(a); const L = d.length();
		r.position.copy(a).addScaledVector(d, 0.5); r.scale.set(1, Math.max(L, 0.01), 1); r.quaternion.setFromUnitVectors(UP, d.normalize());
	}
	inHand(obj: THREE.Object3D, a: Avatar, left = false, x = 0, y = -2.0, z = 0.15) { obj.visible = true; obj.position.set(x, y, z); obj.rotation.set(0, 0, 0); (left ? a.armL : a.armR).add(obj); return obj; }
	snowAt(c: THREE.Vector3, f: number, fall = 0.12) {
		const p = this.snow.geometry.attributes.position as THREE.BufferAttribute; const b = this.snow.userData.base as Float32Array;
		for (let i = 0; i < p.count; i++) { const y = ((b[i * 3 + 1] - f * fall * (0.7 + (i % 5) * 0.12)) % 80 + 80) % 80; p.setXYZ(i, c.x - 30 + b[i * 3] + Math.sin(f * 0.03 + i) * 0.6, c.y - 40 + y, c.z - 20 + b[i * 3 + 2]); }
		p.needsUpdate = true;
	}
	dizzy(center: THREE.Vector3, f: number, r = 1.1) { this.stars.visible = true; this.stars.children.forEach((s, i) => { const a = f * 0.18 + (i / 5) * PI * 2; s.position.set(center.x + Math.cos(a) * r, center.y + 0.25 * Math.sin(a * 2), center.z + Math.sin(a) * r); s.scale.setScalar(0.55); }); }
	puff(center: THREE.Vector3, k: number, size = 3) {
		if (k <= 0 || k >= 1) return; this.puffs.visible = true;
		this.puffs.children.forEach((s, i) => { const a = s.userData.a as number; const d = size * (0.4 + k * 1.4); s.position.set(center.x + Math.cos(a) * d, center.y + 0.4 + k * 1.2 * (0.5 + (i % 3) * 0.3), center.z + Math.sin(a) * d * 0.7); s.scale.setScalar(size * (0.8 + k * 1.6)); (s as THREE.Sprite).material.opacity = 0.9 * (1 - k); });
	}
	debris(center: THREE.Vector3, k: number, spread = 8) {
		const g = this.s.debris; if (k <= 0 || k >= 1) return; g.visible = true;
		g.children.forEach((d) => { const v = d.userData.v as THREE.Vector3; const t = k * (d.userData.s as number); d.position.set(center.x + v.x * spread * t, center.y + v.y * spread * t - 14 * t * t, center.z + Math.abs(v.z) * spread * t); d.rotation.set(t * 7, t * 5, t * 3); });
	}

	cam(pos: THREE.Vector3, target: THREE.Vector3, fov: number, roll = 0) {
		this.camera.position.copy(pos); this.camera.fov = fov; this.camera.lookAt(target);
		if (roll) this.camera.rotateZ(roll);
		this.camera.updateProjectionMatrix();
		this.sun.target.position.copy(target); this.sun.position.set(target.x + 14, target.y + 18, target.z + 26);
		const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
		const r = Math.min(45, Math.max(12, pos.distanceTo(target) * 1.1));
		sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.near = 1; sc.far = 140; sc.updateProjectionMatrix();
	}
	light(i: number, pos: THREE.Vector3, color: string, intensity: number, distance = 30) { const l = this.pts[i]; l.position.copy(pos); l.color.set(color); l.intensity = intensity; l.distance = distance; }
	render() { this.composer.render(); }
}
