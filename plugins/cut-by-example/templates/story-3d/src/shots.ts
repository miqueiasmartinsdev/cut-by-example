// As 21 tomadas de timeline.json (30 fps), sincronizadas com narracao-completa.mp3.
// Paredão: parede de gelo em z = 0, escaladores de costas para ela olhando +z.
import * as THREE from 'three';
import {World, EnvName} from './engine/world';
import {Avatar, idle, Pose} from './engine/cast';
import {KAI_POS, RUI_POS, CRACK, ROCK_X, footageTex, LODGE, HOSP, STATION, CELL} from './engine/sets';
import timeline from './timeline.json';

export const FPS = 30;
export const TOTAL = 1160;
export type Ctx = {w: World; f: number; n: number; p: number; g: number};
type ShotDef = {env: EnvName; run: (c: Ctx) => void};
export type Shot = ShotDef & {id: number; a: number; b: number};

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const cl = (t: number) => Math.min(1, Math.max(0, t));
const ss = (t: number) => { t = cl(t); return t * t * (3 - 2 * t); };
const seg = (p: number, a: number, b: number) => cl((p - a) / (b - a));
const at = (g: number, s0: number, s1: number) => cl((g - s0 * FPS) / ((s1 - s0) * FPS)); // progresso entre dois instantes da fala
const LV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
const PI = Math.PI;
const shake = (v: THREE.Vector3, f: number, amp: number) => (amp > 0 ? v.clone().add(V(Math.sin(f * 2.7) * amp, Math.sin(f * 3.3 + 1) * amp, 0)) : v);
const camMove = (c: Ctx, p0: THREE.Vector3, p1: THREE.Vector3, t0: THREE.Vector3, t1: THREE.Vector3, fov0: number, fov1 = fov0, k = ss(c.p), sh = 0) => c.w.cam(shake(LV(p0, p1, k), c.f, sh), LV(t0, t1, k), lerp(fov0, fov1, k));
const put = (a: Avatar, x: number, y: number, z: number, rotY: number) => a.place(x, z, rotY, y);
const talk = (f: number, a: string, b: string, every = 5) => (Math.floor(f / every) % 2 ? a : b);
const L = (x: number, y: number, z: number) => V(LODGE.x + x, y, z);
const H = (x: number, y: number, z: number) => V(HOSP.x + x, y, z);
const S = (x: number, y: number, z: number) => V(STATION.x + x, y, z);
const C = (x: number, y: number, z: number) => V(CELL.x + x, y, z);

// overlays (HUD da gravação, títulos, flash e tela preta) lidos pelo Film
export type Overlay = {rec: boolean; title: string; flash: number; black: number; tag: string; end: number};
let OV: Overlay = {rec: false, title: '', flash: 0, black: 0, tag: '', end: 0};

// ---------- poses ----------
const SIT: Pose = {hipY: -1.35, legL: 1.5, legR: 1.5};
const wallKai = (f: number, saw = 0): Pose => ({armL: 2.75, armLz: 0.18, armR: 0.95 + saw * 0.18 * Math.sin(f * 1.7), armRz: -0.25, legL: 0.25, legR: -0.08, headX: 0.12, headY: -0.15});
const hangRui = (f: number): Pose => ({armL: 2.85, armR: 2.85, armLz: -0.12, armRz: -0.12, legL: 0.25 + 0.08 * Math.sin(f * 0.2), legR: 0.05 - 0.08 * Math.sin(f * 0.2), headX: -0.25});
const flail = (f: number): Pose => ({armL: 2.6 + 0.4 * Math.sin(f * 0.9), armR: 2.6 - 0.4 * Math.sin(f * 0.9), armLz: 0.5, armRz: 0.5, legL: 0.5 * Math.sin(f * 0.7), legR: -0.5 * Math.sin(f * 0.7), headX: -0.2});
const climb = (f: number, k = 0): Pose => { const s = Math.sin(f * 0.12 + k); return {armL: 2.7 + 0.25 * s, armR: 2.7 - 0.25 * s, armLz: 0.12, armRz: 0.12, legL: 0.35 + 0.25 * s, legR: 0.35 - 0.25 * s}; };

// ---------- montagem do paredão (Kai em cima, Rui pendurado embaixo) ----------
const anchor = V(KAI_POS.x + 0.8, KAI_POS.y + 7.2, 0.25);
const wallBase = (w: World, f: number, cut: number, kaiPose: Pose, ruiY = RUI_POS.y) => {
	put(w.kai, KAI_POS.x, KAI_POS.y, KAI_POS.z, 0).setPose(kaiPose);
	w.inHand(w.axe, w.kai, true, 0, -1.9, 0.2).rotation.x = 0.2;
	w.inHand(w.knife, w.kai, false, 0, -2.0, 0.1).rotation.x = -0.4;
	const kh = w.harnessPt(w.kai);
	w.rope(1, kh, anchor);
	put(w.rui, RUI_POS.x, ruiY, RUI_POS.z, 0.2).setPose(cut ? flail(f) : hangRui(f));
	const rh = w.harnessPt(w.rui);
	if (!cut) w.rope(0, kh, rh);
	else { // pedaços cortados: um balança no Kai, outro acompanha o Rui
		const sw = Math.sin(f * 0.25) * 0.6;
		w.rope(0, kh, kh.clone().add(V(-0.6 + sw, -3.2, 0.4)));
		w.rope(2, rh, rh.clone().add(V(1.2, 3.2 + 2 * Math.min(1, cut), 0.2)));
	}
	return {kh, rh};
};
const rockAt = (w: World, y: number, f: number, z = 6.2, x = ROCK_X) => { const r = w.s.rock; r.visible = true; r.position.set(x, y, z); r.rotation.set(f * 0.11, f * 0.04, f * 0.07); return r; };

// ---------- cabana ----------
const uranoSeat = (w: World, pose: Pose) => put(w.urano, LODGE.x, 1.45, 0, 0).setPose({...SIT, ...pose});
const tableItems = (w: World, mug = true, cam = true) => {
	if (mug) { w.mug.visible = true; w.mug.position.copy(L(3.6, 2.96, 1.45)); w.steamAt(0); }
	if (cam) { w.handCam.visible = true; w.handCam.position.copy(L(4.25, 3.06, 1.0)); w.handCam.rotation.set(0, -0.5, 0); }
};

const DEFS: ShotDef[] = [
	// 1 — Close do Kai no paredão: serra e corta a corda ("cortou a corda")
	{env: 'wall', run: (c) => {
		const {w, f, g} = c; w.snowAt(KAI_POS, f);
		const cut = g >= 52 ? 1 : 0;
		wallBase(w, f, cut, {...wallKai(f, g < 52 ? 1 : 0), headX: g < 40 ? 0.3 : 0.45});
		w.kai.setFace(g < 30 ? '@tenso' : g < 52 ? '@angustia' : '@choro');
		w.rui.setFace('@medo');
		const sh = g >= 52 && g < 62 ? 0.12 * (1 - (g - 52) / 10) : 0;
		camMove(c, V(7.4, 53.6, 15.5), V(6.2, 52.9, 13.2), V(2.4, 50.9, 1.2), V(2.4, 50.7, 1.2), 44, 42, ss(c.p), sh);
		if (g >= 52 && g < 56) OV.flash = 0.5 * (1 - (g - 52) / 4);
	}},
	// 2 — Ângulo alto: Kai em cima, o amigo despenca lá embaixo
	{env: 'wall', run: (c) => {
		const {w, f, p} = c; w.snowAt(RUI_POS, f);
		const y = RUI_POS.y - 9 * p * p;
		wallBase(w, f, 0.2 + p, {...wallKai(f), armR: 0.6, headX: 0.55, headY: -0.35}, y);
		w.kai.setFace('@choro'); w.rui.setFace('@grito');
		camMove(c, V(8.5, 59, 13), V(8, 59.5, 12), V(1, 43, 1.5), V(0.5, 39, 1.8), 50, 54);
	}},
	// 3 — Queda frontal; impacto na neve em "O impacto" (6,16 s)
	{env: 'wall', run: (c) => {
		const {w, f, g} = c;
		const tFall = at(g, 3.70, 6.16);
		const landed = g >= Math.round(6.16 * FPS);
		if (!landed) {
			const y = lerp(29.5, 0.8, tFall * tFall);
			put(w.rui, lerp(-2.2, -2.6, tFall), y, lerp(1.9, 8.5, tFall), 0.2).setPose(flail(f));
			w.rui.root.rotation.x = -0.55 * tFall; w.rui.root.rotation.z = 0.15 * Math.sin(f * 0.15);
			w.rui.setFace('@grito');
			const rh = w.harnessPt(w.rui); w.rope(2, rh, rh.clone().add(V(0.8, 3.4, 0.3)));
			const pos = w.rui.root.position;
			w.snowAt(pos, f, 0.12 - 0.9);
			w.cam(V(pos.x + 3.6, Math.max(2.2, pos.y + 0.6), pos.z + 10.5), V(pos.x, pos.y + 3.4, pos.z), 50 - 6 * tFall);
		} else {
			const k = (g - 6.16 * FPS) / FPS; // segundos depois do impacto
			put(w.rui, -2.6, 0.55, 9.6, 0).setPose({armL: 0.3, armR: 0.3, armLz: 1.25, armRz: 1.1, legL: 0.1, legR: -0.05, headY: 0.15});
			w.rui.root.rotation.x = -PI / 2;
			w.rui.setFace(k < 0.5 ? '@grito' : '@angustia');
			w.rope(2, w.harnessPt(w.rui), w.harnessPt(w.rui).add(V(1.6, 0.05, 2.6)));
			const center = V(-2.6, 0.4, 7.0);
			w.puff(center, k / 1.1, 2.4); w.debris(center, k / 0.9, 7);
			w.snowAt(center, f);
			const sh = k < 0.4 ? 0.35 * (1 - k / 0.4) : 0;
			const m = ss(k / 1.2);
			w.cam(shake(LV(V(3.5, 11, 22), V(1.2, 8.2, 17.5), m), f, sh), V(-2.6, 0.8, 6.8), 44);
			if (k < 0.12) OV.flash = 0.8 * (1 - k / 0.12);
		}
	}},
	// 4 — Close do amigo imóvel na neve, tonto (sem ferimentos)
	{env: 'wall', run: (c) => {
		const {w, f} = c;
		put(w.rui, -2.6, 0.55, 9.6, 0).setPose({armL: 0.3, armR: 0.3, armLz: 1.25, armRz: 1.1, headY: 0.15 + 0.08 * Math.sin(f * 0.1)});
		w.rui.root.rotation.x = -PI / 2;
		w.rui.faceMat.map = w.faceDizzy;
		w.dizzy(V(-2.6, 2.3, 4.9), f, 1.25);
		w.snowAt(V(-2.6, 0, 5), f);
		camMove(c, V(-0.6, 7.6, 8.4), V(-1.4, 6.0, 7.2), V(-2.6, 0.9, 4.7), V(-2.6, 0.9, 4.8), 46, 42);
	}},
	// 5 — Cabana: UranoBlox na poltrona, caneca na mão ("Porém, o homem sobreviveu")
	{env: 'lodge', run: (c) => {
		const {w, f, p} = c;
		const sip = 1 - ss(seg(p, 0.15, 0.45));
		const armR = lerp(1.05, 1.85, sip);
		uranoSeat(w, {armR, armRz: lerp(-0.1, -0.5, sip), armL: lerp(0.55, 1.5 + 0.12 * Math.sin(f * 0.4), ss(seg(p, 0.4, 0.6))), armLz: -0.1, headX: lerp(0.0, -0.12, sip), headY: 0.05 * Math.sin(f * 0.08)});
		w.inHand(w.mug, w.urano, false, 0, -2.1, 0.45).rotation.x = armR; w.steamAt(f);
		w.urano.setFace(p < 0.4 ? 'flat' : p > 0.75 ? 'grin' : talk(f, 'smallOpen', 'grin'));
		tableItems(w, false, true);
		camMove(c, L(1.8, 6.0, 15.2), L(1.2, 5.7, 13.2), L(0.2, 4.3, 0), L(0.2, 4.4, 0), 42);
	}},
	// 6 — Hospital: acorda e não se lembra de nada
	{env: 'hosp', run: (c) => {
		const {w, f, g} = c;
		put(w.rui, HOSP.x, 2.25, -2.6, 0).setPose({...SIT, torsoX: -0.18, armL: 0.25, armLz: -0.1, armR: 0.35, armRz: 0.05, headY: g > 360 ? 0.35 * Math.sin(f * 0.18) : 0, headX: g < 330 ? 0.18 : 0});
		w.sling.visible = true;
		const wake = at(g, 10.6, 11.4);
		if (wake < 0.5) w.rui.faceMat.map = w.faceSleep; else w.rui.setFace(g < 362 ? '@espanto' : '@duvida');
		if (g >= 362) { w.s.qmarks.visible = true; w.s.qmarks.children.forEach((q, i) => { const t = cl((g - 362 - i * 6) / 10); q.visible = t > 0; const s = 0.9 + 0.25 * Math.sin(f * 0.3 + i); q.scale.set(s * t, s * t, 1); q.position.set(-1.2 + i * 1.2, 7.4 + 0.3 * i % 2 + 0.15 * Math.sin(f * 0.2 + i), -2.4); }); }
		camMove(c, H(1.6, 6.3, 8.6), H(1.1, 5.9, 6.6), H(0, 4.7, -2.6), H(0, 4.9, -2.6), 46, 44);
	}},
	// 7 — Delegacia: Kai jura que tentava salvar o amigo
	{env: 'station', run: (c) => {
		const {w, f} = c;
		const s = Math.sin(f * 0.32);
		put(w.kai, STATION.x, 1.45, 3.2, PI).setPose({...SIT, armL: 1.55 + 0.25 * s, armR: 1.55 - 0.25 * s, armLz: -0.18, armRz: -0.18, headX: -0.05, headY: 0.1 * s});
		w.kai.setFace(talk(f, '@angustia', '@grito', 6));
				camMove(c, S(-1.4, 6.0, -3.6), S(-1.0, 5.7, -2.6), S(0, 4.2, 3.2), S(0, 4.2, 3.2), 58, 54);
	}},
	// 8 — Contraplano: investigador cético, Kai em primeiro plano
	{env: 'station', run: (c) => {
		const {w, f} = c;
		put(w.kai, STATION.x, 1.45, 3.2, PI).setPose({...SIT, armL: 1.4 + 0.2 * Math.sin(f * 0.3), armR: 1.4, armLz: -0.15, armRz: -0.15});
		put(w.inv, STATION.x, 1.45, -3.2, 0).setPose({...SIT, armR: 1.25, armRz: -0.62, armL: 1.15, armLz: -0.62, headX: 0.05, headZ: 0.08});
		w.inv.setFace('@cetico');
		camMove(c, S(3.8, 7.6, 9.4), S(3.5, 7.3, 8.6), S(-0.4, 4.9, -3.2), S(-0.4, 4.9, -3.2), 40, 37);
	}},
	// 9 — Cabana: ninguém acreditou nele
	{env: 'lodge', run: (c) => {
		const {w, f, p} = c;
		uranoSeat(w, {armL: 0.6, armR: 1.05, armLz: -0.12, armRz: -0.2, headY: 0.3 * Math.sin(f * 0.28) * (1 - ss(seg(p, 0.6, 0.9))), headX: 0.12});
		w.inHand(w.mug, w.urano, false, 0, -2.1, 0.45).rotation.x = 1.05; w.steamAt(f + 40);
		w.urano.setFace(p < 0.6 ? talk(f, 'sad', 'smallOpen', 6) : 'sad');
		tableItems(w, false, false);
		camMove(c, L(-2.6, 5.6, 12.6), L(-1.8, 5.5, 11.0), L(0, 4.5, 0), L(0, 4.6, 0), 42, 40);
	}},
	// 10 — Cela escura: condenado a 30 anos
	{env: 'cell', run: (c) => {
		const {w, f, g} = c;
		put(w.kai, CELL.x + 1.6, 0, -1.9, 0).setPose({armL: 1.48, armR: 1.48, armLz: -0.04, armRz: -0.04, headX: 0.22 + 0.05 * Math.sin(f * 0.1)});
		w.kai.setFace(g < 560 ? '@triste' : '@choro');
		put(w.guard, CELL.x - 1.5, 0, 2.7, 0.15).setPose({armL: -0.35, armR: -0.35, headY: -0.1});
		camMove(c, C(0.4, 5.5, 14.5), C(0.5, 5.2, 11.6), C(0.2, 4.4, -0.5), C(0.3, 4.3, -0.5), 46);
		if (g >= Math.round(18.76 * FPS)) OV.title = '30 ANOS';
	}},
	// 11 — Seis anos depois: novo grupo pequeno diante do paredão
	{env: 'wall', run: (c) => {
		const {w, f, p} = c; w.snowAt(V(3, 18, 10), f);
		put(w.gA, -5, 8 + 1.2 * p, 1.1, PI).setPose(climb(f));
		put(w.gB, 9.6, 10.2 + 1.0 * p, 1.1, PI).setPose(climb(f, 2));
		put(w.gC, 2, 4.4 + 1.1 * p, 1.1, PI).setPose(climb(f, 4));
		w.rope(3, w.harnessPt(w.gC), w.harnessPt(w.gA)); w.rope(1, w.harnessPt(w.gC), w.harnessPt(w.gB));
		w.ropes[1].material = w.ropes[3].material;
		camMove(c, V(4, 14, 66), V(4, 18, 58), V(4, 24, 0), V(4, 22, 0), 46, 44);
		OV.title = '6 ANOS DEPOIS';
	}},
	// 12 — Cabana: UranoBlox mostra uma câmera igual ("ao mesmo local")
	{env: 'lodge', run: (c) => {
		const {w, f, p} = c;
		const up = ss(seg(p, 0, 0.4));
		uranoSeat(w, {armR: lerp(0.6, 1.45, up), armRz: lerp(0, -0.32, up), armL: 1.0, armLz: -0.1, torsoX: 0.1 * up, headX: 0.05});
		w.inHand(w.mug, w.urano, true, 0, -2.1, 0.45).rotation.x = 1.0; w.steamAt(f + 80);
		const cam = w.inHand(w.handCam, w.urano, false, 0, -2.3, 0.1); cam.rotation.set(PI / 2, 0, 0.1); cam.scale.setScalar(1.25);
		w.urano.setFace(talk(f, 'grin', 'smallOpen', 5));
		tableItems(w, false, false);
		camMove(c, L(1.2, 5.8, 13.0), L(0.8, 5.6, 11.0), L(0, 4.6, 0), L(0, 4.6, 0.4), 42, 38);
	}},
	// 13 — Mais perto: um escalador nota algo na fissura
	{env: 'wall', run: (c) => {
		const {w, f, p} = c; w.snowAt(CRACK, f);
		put(w.gB, 10.4, 10.8, 1.1, PI).setPose({...climb(f * 0.3, 2), headY: lerp(0, -1.5, ss(seg(p, 0.1, 0.45)))});
		w.gB.setFace(p < 0.4 ? '@serio' : '@espanto');
		put(w.gC, 4.2, 6.5, 1.1, PI).setPose(climb(f, 4));
		w.rope(1, w.harnessPt(w.gB), w.harnessPt(w.gC)); w.ropes[1].material = w.ropes[3].material;
		(w.s.gopro.userData.led as THREE.Mesh).visible = Math.floor(f / 8) % 2 === 0;
		camMove(c, V(18.4, 16.2, 5.0), V(17.6, 15.9, 4.4), V(12.0, 14.2, 0.9), V(12.2, 14.2, 0.9), 50, 46);
	}},
	// 14 — Insert: câmera escura presa na fresta
	{env: 'wall', run: (c) => {
		const {w, f} = c; w.snowAt(CRACK, f, 0.06);
		(w.s.gopro.userData.led as THREE.Mesh).visible = Math.floor(f / 8) % 2 === 0;
		camMove(c, V(15.2, 14.6, 4.8), V(14.4, 14.1, 2.9), V(13.5, 13.5, 0.4), V(13.45, 13.5, 0.4), 34, 32);
	}},
	// 15 — Investigador diante do monitor, a câmera ligada no cabo
	{env: 'station', run: (c) => {
		const {w, f} = c;
		put(w.inv, STATION.x + 11.5, 1.45, -2.9, 0).setPose({...SIT, armL: 1.25 + 0.06 * Math.sin(f * 1.3), armR: 1.25 + 0.06 * Math.sin(f * 1.3 + 1.5), armLz: -0.08, armRz: -0.08, headX: 0.05});
		w.inv.setFace('@serio');
		w.s.screen.material.map = footageTex('idle', f);
		camMove(c, S(15.6, 6.0, 5.6), S(15.0, 5.8, 4.4), S(11.6, 4.8, -2.9), S(11.6, 4.8, -2.9), 42, 40);
	}},
	// 16 — De volta à câmera na parede: mergulho na lente
	{env: 'wall', run: (c) => {
		const {w, f, p} = c; w.snowAt(CRACK, f, 0.06);
		(w.s.gopro.userData.led as THREE.Mesh).visible = Math.floor(f / 8) % 2 === 0;
		const k = ss(seg(p, 0.2, 1));
		w.cam(LV(V(14.4, 14.1, 2.9), V(13.4, 13.48, 1.35), k), V(13.33, 13.45, 0.9), lerp(32, 22, k));
		OV.flash = seg(p, 0.75, 1) * 0.95;
	}},
	// 17 — Reação do investigador: choque
	{env: 'station', run: (c) => {
		const {w, f, p} = c;
		const k = ss(seg(p, 0.05, 0.35));
		put(w.inv, STATION.x + 11.5, 1.45, -2.9, 0).setPose({...SIT, armL: lerp(1.25, 2.3, k), armR: lerp(1.25, 2.3, k), armLz: lerp(-0.08, 0.35, k), armRz: lerp(-0.08, 0.35, k), torsoX: -0.12 * k, headX: -0.05 * k});
		w.inv.setFace(k < 0.3 ? '@serio' : '@choque');
		w.s.screen.material.map = footageTex('rock', f);
		camMove(c, S(14.4, 5.6, 3.6), S(13.6, 5.4, 2.4), S(11.5, 4.9, -2.9), S(11.5, 5.0, -2.9), 40, 30, ss(seg(p, 0.15, 0.6)));
		OV.flash = (1 - seg(p, 0, 0.12)) * 0.6;
	}},
	// 18 — A gravação: uma pedra enorme vem na direção dos dois
	{env: 'rec', run: (c) => {
		const {w, f, p, g} = c; w.snowAt(V(0, 50, 6), f);
		const look = ss(seg(p, 0.45, 0.7));
		wallBase(w, f, 0, {...wallKai(f), headX: lerp(0.12, -0.55, look)});
		w.rui.setPose({...hangRui(f), headX: lerp(-0.25, -0.6, look)});
		w.kai.setFace(look < 0.5 ? '@tenso' : '@susto'); w.rui.setFace(look < 0.5 ? '@serio' : '@medo');
		rockAt(w, lerp(88, 66, p * p), f);
		const hand = V(Math.sin(f * 0.21) * 0.25, Math.sin(f * 0.17 + 1) * 0.2, 0);
		w.cam(V(13, 34, 27).add(hand), V(-0.5, 49, 0), 56);
		OV.rec = true;
		if (g < 864) OV.flash = 0.9 * (1 - (g - 860) / 4);
	}},
	// 19 — Mesmo plano do início, agora com a pedra: ele corta a corda
	{env: 'rec', run: (c) => {
		const {w, f, g} = c; w.snowAt(KAI_POS, f);
		const cutG = Math.round(32.3 * FPS);
		const cut = g >= cutG ? 1 : 0;
		wallBase(w, f, cut, {...wallKai(f, cut ? 0 : 1), headX: g < 955 ? -0.5 : 0.4});
		w.kai.setFace(g < 955 ? '@horror' : '@grito');
		rockAt(w, lerp(63, 56, at(g, 31.38, 33.1)), f, 7.5);
		const sh = cut && g < cutG + 10 ? 0.12 : 0.03;
		camMove(c, V(8.6, 52.6, 16.5), V(7.6, 52.2, 14.8), V(0.0, 54.6, 1.2), V(0.2, 54.2, 1.2), 54, 52, ss(c.p), sh);
		if (g >= cutG && g < cutG + 4) OV.flash = 0.5;
		OV.rec = true;
	}},
	// 20 — Plano aberto: a pedra passa raspando onde o amigo estava
	{env: 'rec', run: (c) => {
		const {w, f, p} = c; w.snowAt(V(0, 40, 6), f);
		wallBase(w, f, 1.2 + p, {...wallKai(f), armR: 0.3, armRz: -0.6, torsoZ: -0.12, headX: -0.3, headY: 0.4}, lerp(26, 10, p));
		w.kai.root.position.x += 0.5;
		w.kai.setFace('@horror'); w.rui.setFace('@grito');
		const ry = lerp(59, 22, p * p);
		rockAt(w, ry, f, 5.4);
		w.debris(V(ROCK_X + 1.5, ry - 1, 2), seg(p, 0.2, 0.95), 9);
		camMove(c, V(-16, 26, 34), V(-14, 28, 30), V(-1, 40, 0), V(-1, 38, 0), 54, 56, ss(c.p), 0.1);
		OV.rec = true;
	}},
	// 21 — "E se...": a pedra derrubaria os dois juntos; corte para o preto e cartela final
	{env: 'whatif', run: (c) => {
		const {w, f, g} = c; w.snowAt(V(0, 46, 6), f);
		put(w.kai, 1.9, 45.5, 0.95, -0.12).setPose({armL: 2.8, armR: 2.6, armLz: 0.35, armRz: 0.1, headX: -0.55});
		put(w.rui, -1.9, 44.2, 1.6, 0.15).setPose({...hangRui(f), headX: -0.6});
		w.rope(0, w.harnessPt(w.kai), w.harnessPt(w.rui)); w.rope(1, w.harnessPt(w.kai), anchor);
		w.kai.setFace(talk(f, '@grito', '@horror', 4)); w.rui.setFace(talk(f, '@horror', '@grito', 4));
		const k = at(g, 34.28, 35.15);
		rockAt(w, lerp(62, 54.5, k * k), f, 4.6, 0);
		camMove(c, V(0.6, 45.6, 12.4), V(0.4, 45.8, 11.0), V(0, 50.2, 0), V(0, 51.2, 0), 54, 52, ss(k), 0.06 + 0.2 * k);
		OV.tag = 'E SE ELE NÃO CORTASSE?';
		const tb = Math.round(35.15 * FPS);
		if (g >= tb && g < tb + 4) OV.flash = 1 - (g - tb) / 4;
		if (g >= tb) { // volta à cabana: UranoBlox termina a história tomando chá
			OV.tag = '';
			w.reset(); w.setEnv('lodge', g);
			const e = g - tb, sip = ss(cl((e - 8) / 14)) * (1 - ss(cl((e - 44) / 14)));
			const armR = lerp(1.0, 1.85, sip);
			uranoSeat(w, {armR, armRz: lerp(-0.15, -0.5, sip), armL: 0.6, armLz: -0.12, headX: lerp(0.04, -0.12, sip), headY: 0.04 * Math.sin(e * 0.06)});
			w.inHand(w.mug, w.urano, false, 0, -2.1, 0.45).rotation.x = armR; w.steamAt(e);
			w.urano.setFace(sip > 0.5 ? 'flat' : e > 60 ? 'smile' : 'grin');
			tableItems(w, false, true);
			const k = ss(cl(e / 75));
			w.cam(LV(L(2.4, 6.4, 16.5), L(1.1, 5.6, 11.8), k), LV(L(0.2, 4.3, 0), L(0.1, 4.6, 0), k), 42);
			OV.black = ss(cl((g - (TOTAL - 14)) / 13));
		}
	}},
];

const TL = (timeline as any).tomadas as {mp3_s: {inicio: number; fim_exclusivo: number}}[];
export const SHOTS: Shot[] = DEFS.map((d, i) => ({...d, id: i + 1, a: Math.round(TL[i].mp3_s.inicio * FPS), b: i === TL.length - 1 ? TOTAL - 1 : Math.round(TL[i].mp3_s.fim_exclusivo * FPS) - 1}));
const shotAt = (g: number) => SHOTS.find((s) => g >= s.a && g <= s.b) ?? SHOTS[SHOTS.length - 1];

export const applyFrame = (w: World, g: number) => {
	const s = shotAt(g);
	OV = {rec: false, title: '', flash: 0, black: 0, tag: '', end: 0};
	w.reset();
	w.ropes[1].material = w.ropes[0].material;
	w.s.screen.material.map = footageTex('idle', g);
	(w.s.gopro.userData.led as THREE.Mesh).visible = true;
	const n = s.b - s.a + 1, f = g - s.a;
	w.setEnv(s.env, f);
	s.run({w, f, n, p: n > 1 ? f / (n - 1) : 0, g});
	return OV;
};
export {idle};
