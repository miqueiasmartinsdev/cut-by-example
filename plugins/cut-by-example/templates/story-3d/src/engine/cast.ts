// Elenco: avatares blocados com juntas e a criatura da mata.
import {libFace} from './faces';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import * as T from './textures';
import {TwinStyle, twinMaterials, addTwinExtras, toonFace, desatTex, SKIN} from './twins';

const box = (w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], r = 0.06) => {
	const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat);
	m.castShadow = true; m.receiveShadow = true;
	return m;
};
const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({roughness: 0.8, metalness: 0, ...o});

export type AvatarOpts = {
	name: string;
	skin?: string; // cor da cabeça/mãos; 'black' para os gêmeos
	shirt?: string | THREE.Texture;
	pants?: string;
	shoes?: string;
	soles?: string | null;
	face: {kind: string; expr: string};
	hat?: 'green' | 'blue' | null;
	ribs?: string | null; // cor emissiva
	hair?: string | null;
	scale?: number;
	style?: TwinStyle; // Billy (azul) ou Cronos (vermelho)
	cap?: {color: string; brim: string} | null;
};

// Pose em radianos. Braços e pernas giram no eixo X (positivo = para frente).
export type Pose = {
	armL?: number; armR?: number; armLz?: number; armRz?: number;
	legL?: number; legR?: number;
	headX?: number; headY?: number; headZ?: number;
	torsoX?: number; torsoZ?: number;
	hipY?: number; // deslocamento vertical do quadril (sentar/agachar)
};

export class Avatar {
	root = new THREE.Group();
	hips = new THREE.Group();
	torso = new THREE.Group();
	neck = new THREE.Group();
	head!: THREE.Mesh;
	faceMat: THREE.MeshBasicMaterial;
	armL = new THREE.Group(); armR = new THREE.Group();
	legL = new THREE.Group(); legR = new THREE.Group();
	ribsMat?: THREE.MeshBasicMaterial;
	hatMats: THREE.MeshStandardMaterial[] = [];
	hat?: THREE.Group;
	bodyMats: THREE.MeshStandardMaterial[] = [];
	opts: AvatarOpts;
	faceKind: string;
	ribsBase = new THREE.Color();
	hatBase = new THREE.Color();

	constructor(o: AvatarOpts) {
		this.opts = o;
		this.faceKind = o.face.kind;
		this.root.name = o.name;
		const skinCol = o.skin ?? '#f2c27a';
		const isTwin = skinCol === 'black';
		const skin = std({color: isTwin ? '#0b0b0d' : skinCol, roughness: isTwin ? 0.55 : 0.7});
		const shirtMat = typeof o.shirt === 'string' || !o.shirt
			? std({color: (o.shirt as string) ?? '#222', roughness: isTwin ? 0.55 : 0.8})
			: std({map: o.shirt as THREE.Texture});
		const pants = std({color: o.pants ?? '#2a3d8f', roughness: isTwin ? 0.55 : 0.8});
		this.bodyMats.push(skin, shirtMat as THREE.MeshStandardMaterial, pants);

		this.root.add(this.hips);
		this.hips.position.y = 2;
		if (o.style) { this.buildTwin(o.style); return; }
		// pernas (pivô no quadril)
		for (const [g, x] of [[this.legL, 0.5], [this.legR, -0.5]] as const) {
			g.position.set(x, 0, 0);
			const leg = box(0.98, 2, 1, pants); leg.position.y = -1; g.add(leg);
			const shoe = new THREE.Group(); g.add(shoe); this.shoes.push(shoe);
			if (o.shoes) { const s = box(1.04, 0.4, 1.12, std({color: o.shoes}), 0.12); s.position.set(0, -1.8, 0.05); shoe.add(s); }
			if (o.soles) { const s = box(1.08, 0.12, 1.16, std({color: o.soles}), 0.05); s.position.set(0, -1.98, 0.05); shoe.add(s); }
			this.hips.add(g);
		}
		// tronco
		this.hips.add(this.torso);
		const torsoMesh = box(2, 2, 1, shirtMat); torsoMesh.position.y = 1; this.torso.add(torsoMesh);
		if (o.ribs) {
			this.ribsBase.set(o.ribs);
			this.ribsMat = new THREE.MeshBasicMaterial({map: T.ribsTex('#ffffff', 'w'), color: this.ribsBase.clone().multiplyScalar(1.1), transparent: true, depthWrite: false, toneMapped: false});
			const ribs = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.15), this.ribsMat);
			ribs.position.set(0, 0.98, 0.515);
			this.torso.add(ribs);
		}
		// braços (pivô no ombro)
		for (const [g, x] of [[this.armL, 1.5], [this.armR, -1.5]] as const) {
			g.position.set(x, 1.85, 0);
			const arm = box(0.98, 2, 1, isTwin ? shirtMat : shirtMat); arm.position.y = -0.85; g.add(arm);
			if (!isTwin && o.skin) { const hand = box(0.9, 0.45, 0.9, skin); hand.position.y = -1.75; g.add(hand); }
			this.torso.add(g);
		}
		// cabeça (pivô no pescoço)
		this.neck.position.y = 2;
		this.torso.add(this.neck);
		this.head = box(1.4, 1.3, 1.4, skin, 0.16); this.head.position.y = 0.68; this.neck.add(this.head);
		this.faceMat = new THREE.MeshBasicMaterial({map: T.faceTex({kind: o.face.kind, expr: o.face.expr}), transparent: true, depthWrite: false, toneMapped: false});
		const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.2), this.faceMat);
		face.position.set(0, 0.68, 0.708);
		this.neck.add(face);
		if (o.hair) { const h = box(1.46, 0.4, 1.46, std({color: o.hair})); h.position.y = 1.26; this.neck.add(h); }
		if (o.cap) {
			const c = box(1.5, 0.45, 1.5, std({color: o.cap.color}), 0.18); c.position.y = 1.38; this.neck.add(c);
			const b = box(1.3, 0.1, 0.8, std({color: o.cap.brim}), 0.04); b.position.set(0, 1.22, 1.0); this.neck.add(b);
		}
		if (o.hat) this.buildHat(o.hat);
		this.root.scale.setScalar(o.scale ?? 1);
		this.reset();
	}

	twinMats: THREE.MeshStandardMaterial[] = [];
	shoes: THREE.Group[] = [];
	buildTwin(st: TwinStyle) {
		const m = twinMaterials(st);
		for (const [g, x, lm] of [[this.legL, 0.5, m.legL], [this.legR, -0.5, m.legR]] as const) {
			g.position.set(x, 0, 0);
			const leg = box(0.98, 2, 1, lm as THREE.Material[]); leg.position.y = -1; g.add(leg);
			this.hips.add(g);
		}
		this.hips.add(this.torso);
		const t = box(2, 2, 1, m.torso); t.position.y = 1; this.torso.add(t);
		for (const [g, x] of [[this.armL, 1.5], [this.armR, -1.5]] as const) {
			g.position.set(x, 1.85, 0);
			const arm = box(0.98, 2, 1, m.arm); arm.position.y = -0.85; g.add(arm);
			this.torso.add(g);
		}
		this.neck.position.y = 2;
		this.torso.add(this.neck);
		this.head = box(1.4, 1.3, 1.4, m.skin, 0.16); this.head.position.y = 0.68; this.neck.add(this.head);
		this.faceMat = new THREE.MeshBasicMaterial({map: toonFace('grin', null, st), transparent: true, depthWrite: false, toneMapped: false});
		const face = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.2), this.faceMat);
		face.position.set(0, 0.62, 0.708);
		this.neck.add(face);
		const extra: THREE.MeshStandardMaterial[] = [];
		this.shoes = addTwinExtras(st, this.neck, this.torso, [this.legL, this.legR], extra);
		this.twinMats = [...new Set([...(m.all as THREE.MeshStandardMaterial[]), ...extra])];
		this.twinMats.forEach((mt) => { mt.userData.map = mt.map; mt.userData.color = mt.color.clone(); });
		this.root.traverse((ob) => { if ((ob as THREE.Mesh).isMesh && ob !== face) { ob.castShadow = true; ob.receiveShadow = true; } });
		this.reset();
	}

	buildHat(kind: 'green' | 'blue') {
		const col = kind === 'green' ? '#62e83c' : '#2a8fe8';
		this.hatBase.set(col);
		const hat = new THREE.Group();
		const baseMat = std({color: col, roughness: 0.6, emissive: col, emissiveIntensity: 0.18});
		this.hatMats.push(baseMat);
		const base = box(1.62, 0.46, 1.62, baseMat, 0.22); base.position.y = 0; hat.add(base);
		const tiles: [number, number, number, number, number][] = [ // x, z, altura, rotZ, rotY
			[-0.46, 0.3, 0.82, 0.3, 0.1], [0, 0.34, 1.05, 0, 0], [0.46, 0.3, 0.82, -0.3, -0.1],
			[-0.28, -0.3, 0.9, 0.16, 0.3], [0.3, -0.26, 0.95, -0.18, -0.25],
		];
		tiles.forEach(([x, z, h, rz, ry], i) => {
			const m = std({map: T.dominoTex(col, kind, i + 1), roughness: 0.6, emissive: col, emissiveIntensity: 0.12});
			this.hatMats.push(m);
			const t = box(0.42, h, 0.16, m, 0.04);
			t.position.set(x, 0.2 + h / 2, z); t.rotation.set(0, ry, rz);
			hat.add(t);
		});
		hat.position.y = 1.45;
		this.hat = hat;
		this.neck.add(hat);
	}

	setFace(expr: string, tears: string | null = null, kind?: string) {
		if (expr.startsWith('@')) { this.faceMat.map = libFace(expr.slice(1)); return; }
		if (this.opts.style) { this.faceMat.map = toonFace(expr === 'fear' ? 'zigzag' : expr, tears, this.opts.style); return; }
		this.faceMat.map = T.faceTex({kind: kind ?? this.faceKind, expr, tears});
	}

	// intensidade das costelas e saturação de chapéu (para o quarto final)
	setGlow(k: number, desat = 0) {
		if (this.opts.style) {
			const grey = new THREE.Color('#b9b4ae');
			this.twinMats.forEach((mt) => {
				const orig = mt.userData.map as THREE.Texture | null;
				mt.map = desat && orig ? desatTex(orig) : orig;
				mt.color.copy(mt.userData.color);
				if (desat && !orig) { const hsl = {h: 0, s: 0, l: 0}; mt.color.getHSL(hsl); mt.color.setHSL(hsl.h, hsl.s * (1 - desat * 0.8), hsl.l); }
				mt.needsUpdate = true;
			});
			this.faceMat.color.copy(desat ? grey.clone().lerp(new THREE.Color('#ffffff'), 0.5) : new THREE.Color('#ffffff'));
			return;
		}
		if (this.ribsMat) {
			const c = this.ribsBase.clone();
			if (desat) c.lerp(new THREE.Color('#9fb0a8'), desat);
			this.ribsMat.color.copy(c.multiplyScalar(1.1 * (0.75 + 0.25 * k)));
		}
		this.hatMats.forEach((m) => { const c = this.hatBase.clone(); if (desat) c.lerp(new THREE.Color('#6f8f80'), desat); m.color.copy(c); m.emissive.copy(c); m.emissiveIntensity = desat ? 0.02 : 0.15; });
	}

	reset() {
		this.root.visible = false;
		this.root.position.set(0, 0, 0);
		this.root.rotation.set(0, 0, 0);
		this.shoes.forEach((sh) => (sh.visible = true));
		this.setPose({});
		this.setFace(this.opts.face.expr);
		this.setGlow(1);
	}

	place(x: number, z: number, rotY = 0, y = 0) {
		this.root.visible = true;
		this.root.position.set(x, y, z);
		this.root.rotation.y = rotY;
		return this;
	}

	setPose(p: Pose) {
		this.armL.rotation.set(-(p.armL ?? 0), 0, p.armLz ?? 0);
		this.armR.rotation.set(-(p.armR ?? 0), 0, -(p.armRz ?? 0));
		this.legL.rotation.set(-(p.legL ?? 0), 0, 0);
		this.legR.rotation.set(-(p.legR ?? 0), 0, 0);
		this.neck.rotation.set(p.headX ?? 0, p.headY ?? 0, p.headZ ?? 0);
		this.torso.rotation.set(p.torsoX ?? 0, 0, p.torsoZ ?? 0);
		this.hips.position.y = 2 + (p.hipY ?? 0);
		return this;
	}
}

// Ciclo de caminhada blocado: ângulo amplo nas juntas.
export const walk = (phase: number, amp = 0.75): Pose => {
	const s = Math.sin(phase * Math.PI * 2);
	return {legL: s * amp, legR: -s * amp, armL: -s * amp * 0.9, armR: s * amp * 0.9};
};
// Respiração/idle discreto
export const idle = (f: number, seed = 0): Pose => ({
	armL: 0.03 * Math.sin(f * 0.07 + seed), armR: 0.03 * Math.sin(f * 0.07 + seed + 1),
	headY: 0.04 * Math.sin(f * 0.035 + seed), headX: 0.015 * Math.sin(f * 0.05 + seed),
});

// ---------- Criatura ----------
export class Creature {
	root = new THREE.Group();
	hips = new THREE.Group();
	torso = new THREE.Group();
	neck = new THREE.Group();
	head = new THREE.Group();
	armL = new THREE.Group(); armR = new THREE.Group();
	foreL = new THREE.Group(); foreR = new THREE.Group();
	legL = new THREE.Group(); legR = new THREE.Group();
	shinL = new THREE.Group(); shinR = new THREE.Group();
	frontFace: THREE.MeshStandardMaterial;
	sideFace: THREE.MeshStandardMaterial;
	backFace: THREE.MeshStandardMaterial;

	constructor() {
		const dark = std({map: T.darkWood(), roughness: 0.85});
		const pink = std({map: T.pinkWood(), roughness: 0.85});
		const grey = std({map: T.greyRockTex(), roughness: 0.95});
		const black = std({color: '#121010'});
		this.root.name = 'Criatura';
		this.root.add(this.hips);
		this.hips.position.y = 8;
		// pernas robustas (coxa + canela)
		for (const [g, sh, x] of [[this.legL, this.shinL, 1.05], [this.legR, this.shinR, -1.05]] as const) {
			g.position.set(x, 0, 0);
			const thigh = box(1.7, 4.2, 1.8, dark, 0.1); thigh.position.y = -2.1; g.add(thigh);
			sh.position.y = -4.1; g.add(sh);
			const shin = box(1.6, 4.0, 1.7, dark, 0.1); shin.position.y = -2.0; sh.add(shin);
			this.hips.add(g);
		}
		this.hips.add(this.torso);
		const t = box(3.7, 8, 2.4, pink, 0.12); t.position.y = 4; this.torso.add(t);
		// três marcas pretas diagonais no peito
		[[0.8, 4.6], [1.1, 3.6], [0.9, 2.6]].forEach(([x, y], i) => {
			const m = box(1.2, 0.35, 0.1, black, 0.03); m.position.set(x - 0.2 * i, y, 1.23); m.rotation.z = 0.35; this.torso.add(m);
		});
		// ombros cinza
		for (const x of [2.05, -2.05]) { const s = box(1.6, 1.4, 2.2, grey, 0.5); s.position.set(x, 7.5, 0); this.torso.add(s); }
		// braços longos com cotovelo
		for (const [g, fo, x] of [[this.armL, this.foreL, 2.45], [this.armR, this.foreR, -2.45]] as const) {
			g.position.set(x, 7.3, 0);
			const up = box(1.0, 4.6, 1.0, pink, 0.08); up.position.y = -2.3; g.add(up);
			fo.position.y = -4.5; g.add(fo);
			const lo = box(0.9, 4.8, 0.9, pink, 0.08); lo.position.y = -2.4; fo.add(lo);
			this.torso.add(g);
		}
		// cabeça: cubo de madeira escura, placas rosadas com rostos
		this.neck.position.y = 8;
		this.torso.add(this.neck);
		this.neck.add(this.head);
		const hb = box(3.6, 3.6, 3.6, dark, 0.12); hb.position.y = 1.9; this.head.add(hb);
		this.frontFace = std({map: T.creatureFaceTex('smile'), roughness: 0.8});
		this.sideFace = std({map: T.creatureFaceTex('sad'), roughness: 0.8});
		this.backFace = std({map: T.pinkWood(), roughness: 0.8});
		const plate = (mat: THREE.Material) => { const p = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.0, 0.12), mat); p.castShadow = true; return p; };
		const pf = plate(this.frontFace); pf.position.set(0, 1.85, 1.82); this.head.add(pf);
		const ps = plate(this.sideFace); ps.rotation.y = -Math.PI / 2; ps.position.set(-1.82, 1.85, 0); this.head.add(ps);
		const pb = plate(this.backFace); pb.rotation.y = Math.PI / 2; pb.position.set(1.82, 1.85, 0); this.head.add(pb);
		// três saliências irregulares no topo
		[[-1.0, 1.5, 0.25, 0.2], [0.1, 1.9, -0.1, -0.1], [1.1, 1.4, -0.3, 0.15]].forEach(([x, h, rz, rx]) => {
			const b = box(0.9, h, 1.0, dark, 0.06); b.position.set(x, 3.7 + h / 2, 0.4); b.rotation.set(rx, 0, rz); this.head.add(b);
		});
		this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
		this.reset();
	}

	setFaces(front: string, side: string) {
		this.frontFace.map = T.creatureFaceTex(front);
		this.sideFace.map = T.creatureFaceTex(side);
	}

	reset() {
		this.root.visible = false;
		this.root.position.set(0, 0, 0);
		this.root.rotation.set(0, 0, 0);
		this.setFaces('smile', 'sad');
		this.pose({});
	}

	place(x: number, z: number, rotY = 0, y = 0) {
		this.root.visible = true;
		this.root.position.set(x, y, z);
		this.root.rotation.y = rotY;
		return this;
	}

	// sit: 0 em pé .. 1 sentada. armR/armL: elevação do ombro (rad, para frente). headY: giro da cabeça.
	pose(p: {sit?: number; armL?: number; armR?: number; armLz?: number; armRz?: number; elbowL?: number; elbowR?: number; headY?: number; headZ?: number; headX?: number; lean?: number; leanZ?: number}) {
		const sit = p.sit ?? 0;
		this.hips.position.y = 8 - sit * 6.6;
		this.legL.rotation.set(-sit * 1.45, 0, 0.04 * sit);
		this.legR.rotation.set(-sit * 1.45, 0, -0.04 * sit);
		this.shinL.rotation.x = sit * 0.35; this.shinR.rotation.x = sit * 0.35;
		this.torso.rotation.set((p.lean ?? 0), 0, p.leanZ ?? 0);
		this.armL.rotation.set(-(p.armL ?? 0), 0, p.armLz ?? 0.06);
		this.armR.rotation.set(-(p.armR ?? 0), 0, -(p.armRz ?? 0.06));
		this.foreL.rotation.x = -(p.elbowL ?? 0); this.foreR.rotation.x = -(p.elbowR ?? 0);
		this.neck.rotation.set(p.headX ?? 0, p.headY ?? 0, p.headZ ?? 0);
	}
}
