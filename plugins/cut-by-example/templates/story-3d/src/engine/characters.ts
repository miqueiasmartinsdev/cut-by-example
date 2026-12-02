// Elenco do vídeo do basquete: acessórios aplicados sobre o Avatar e cachorros blocados.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Avatar} from './cast';

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial({roughness: 0.75, metalness: 0, ...o});
const RB = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const mk = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
	const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.position.set(x, y, z); parent.add(m); return m;
};
const tex = (draw: (g: CanvasRenderingContext2D) => void, w = 256, h = 256) => {
	const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// camisetas com textura (frente/costas iguais)
export const shirts = {
	apron: () => tex((g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e9dcc0'; g.fillRect(48, 40, 160, 216); g.fillStyle = '#d8c8a8'; g.fillRect(48, 40, 160, 10); }),
	priest: () => tex((g) => { g.fillStyle = '#1d1d22'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; g.fillRect(104, 0, 48, 22); g.fillStyle = '#f2c23a'; g.fillRect(120, 70, 16, 70); g.fillRect(100, 92, 56, 14); }),
	mayor: () => tex((g) => { g.fillStyle = '#3c3f48'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(98, 0); g.lineTo(128, 60); g.lineTo(158, 0); g.fill(); g.strokeStyle = '#d0262a'; g.lineWidth = 46; g.beginPath(); g.moveTo(20, 0); g.lineTo(236, 256); g.stroke(); g.strokeStyle = '#f2c23a'; g.lineWidth = 4; g.beginPath(); g.moveTo(4, 6); g.lineTo(220, 262); g.stroke(); }),
	hoodie: (c: string, s: string) => tex((g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.strokeStyle = s; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(104, 10); g.lineTo(100, 90); g.moveTo(152, 10); g.lineTo(156, 90); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.15)'; g.beginPath(); (g as any).roundRect(70, 150, 116, 60, 12); g.fill(); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 232, 256, 24); }),
	striped: (a: string, b: string) => tex((g) => { g.fillStyle = a; g.fillRect(0, 0, 256, 256); g.fillStyle = b; for (let y = 0; y < 256; y += 40) g.fillRect(0, y, 256, 18); }),
	tie: (c: string) => tex((g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(98, 0); g.lineTo(128, 70); g.lineTo(158, 0); g.fill(); g.fillStyle = '#1d1d22'; g.fillRect(120, 20, 16, 120); }),
	dress: (c: string) => tex((g) => { g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc((i * 53) % 256, (i * 97) % 256, 6, 0, 7); g.fill(); } }),
};

export const addChefHat = (a: Avatar) => {
	const w = std({color: '#ffffff'});
	mk(new THREE.CylinderGeometry(0.62, 0.62, 1.2, 20), w, a.neck, 0, 1.85, 0);
	mk(new THREE.SphereGeometry(0.9, 16, 10), w, a.neck, 0, 2.55, 0).scale.set(1, 0.6, 1);
};
export const addTopHat = (a: Avatar) => {
	const b = std({color: '#141416'});
	mk(new THREE.CylinderGeometry(1.05, 1.05, 0.12, 24), b, a.neck, 0, 1.38, 0);
	mk(new THREE.CylinderGeometry(0.7, 0.72, 1.5, 24), b, a.neck, 0, 2.1, 0);
	mk(new THREE.CylinderGeometry(0.73, 0.73, 0.25, 24), std({color: '#b01c22'}), a.neck, 0, 1.6, 0);
};
export const addGlasses = (a: Avatar) => {
	const m = std({color: '#141416'});
	for (const x of [-0.3, 0.3]) { const t = mk(new THREE.TorusGeometry(0.2, 0.045, 8, 20), m, a.neck, x, 0.8, 0.73); t.rotation.set(0, 0, 0); }
	mk(new THREE.BoxGeometry(0.2, 0.04, 0.04), m, a.neck, 0, 0.82, 0.73);
};
export const addHeadphones = (a: Avatar) => {
	const m = std({color: '#141416'});
	for (const x of [-0.78, 0.78]) { const c = mk(new THREE.CylinderGeometry(0.38, 0.38, 0.25, 18), m, a.neck, x, 0.75, 0); c.rotation.z = Math.PI / 2; }
	const band = mk(new THREE.TorusGeometry(0.8, 0.08, 8, 24, Math.PI), m, a.neck, 0, 0.8, 0);
};
export const addGrannyHair = (a: Avatar) => {
	const w = std({color: '#f2f2f2'});
	mk(RB(1.5, 0.45, 1.5, 0.2), w, a.neck, 0, 1.4, -0.02);
	mk(RB(1.5, 1.0, 0.35, 0.15), w, a.neck, 0, 0.85, -0.6);
	mk(new THREE.SphereGeometry(0.42, 14, 10), w, a.neck, 0, 1.75, -0.35);
};
export const addLongHair = (a: Avatar, c: string) => {
	const m = std({color: c});
	mk(RB(1.5, 0.45, 1.5, 0.2), m, a.neck, 0, 1.4, -0.02);
	mk(RB(1.5, 1.8, 0.4, 0.15), m, a.neck, 0, 0.45, -0.62);
};
export const addVeil = (a: Avatar) => {
	mk(RB(1.6, 2.2, 0.15, 0.06), std({color: '#ffffff', transparent: true, opacity: 0.85}), a.neck, 0, 0.3, -0.85);
};
export const addBun = (a: Avatar, c: string) => {
	const m = std({color: c});
	mk(RB(1.5, 0.4, 1.5, 0.2), m, a.neck, 0, 1.4, -0.02);
	mk(new THREE.SphereGeometry(0.4, 14, 10), m, a.neck, 0, 1.55, -0.65);
};

// ---------- cachorro blocado ----------
export class Dog {
	root = new THREE.Group();
	head = new THREE.Group();
	legs: THREE.Group[] = [];
	mouth: THREE.Mesh;
	tail = new THREE.Group();
	constructor(color: string, dark: string) {
		const body = std({color}); const d = std({color: dark}); const black = std({color: '#141414'});
		mk(RB(1.6, 1.4, 2.6, 0.3), body, this.root, 0, 1.6, 0);
		for (const [x, z] of [[-0.5, 0.9], [0.5, 0.9], [-0.5, -0.9], [0.5, -0.9]]) {
			const g = new THREE.Group(); g.position.set(x, 1.1, z); this.root.add(g); this.legs.push(g);
			mk(RB(0.5, 1.1, 0.5, 0.12), body, g, 0, -0.55, 0);
			mk(RB(0.55, 0.2, 0.62, 0.08), d, g, 0, -1.05, 0.05);
		}
		this.head.position.set(0, 2.5, 1.4); this.root.add(this.head);
		mk(RB(1.5, 1.4, 1.4, 0.35), body, this.head, 0, 0.3, 0.2);
		mk(RB(0.9, 0.6, 0.6, 0.2), body, this.head, 0, 0.0, 1.0);
		mk(RB(0.4, 0.3, 0.2, 0.1), black, this.head, 0, 0.18, 1.32);
		for (const x of [-0.38, 0.38]) {
			mk(new THREE.SphereGeometry(0.2, 12, 8), std({color: '#ffffff'}), this.head, x, 0.6, 0.86);
			mk(new THREE.SphereGeometry(0.12, 10, 8), black, this.head, x, 0.6, 1.02);
			const ear = mk(RB(0.35, 0.8, 0.25, 0.1), d, this.head, x * 2.2, 0.55, 0.1); ear.rotation.z = x > 0 ? -0.3 : 0.3;
		}
		this.mouth = mk(RB(0.6, 0.25, 0.3, 0.08), std({color: '#5a1a1a'}), this.head, 0, -0.25, 1.05);
		this.tail.position.set(0, 2.0, -1.3); this.root.add(this.tail);
		mk(RB(0.25, 0.25, 0.9, 0.1), body, this.tail, 0, 0.2, -0.35).rotation.x = -0.6;
		this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
		this.reset();
	}
	reset() { this.root.visible = false; this.pose(0, 0); }
	place(x: number, z: number, rotY = 0) { this.root.visible = true; this.root.position.set(x, 0, z); this.root.rotation.y = rotY; return this; }
	pose(bark: number, f: number) {
		this.mouth.scale.y = 1 + bark * 1.5; this.mouth.position.y = -0.25 - bark * 0.15;
		this.head.rotation.x = -0.15 * bark;
		this.tail.rotation.y = Math.sin(f * 0.6) * 0.5;
	}
}
