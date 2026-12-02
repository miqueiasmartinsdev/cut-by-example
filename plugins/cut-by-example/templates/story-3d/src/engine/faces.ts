// Rostos da biblioteca local (D:\Samuel - Videos\Biblioteca-Rostos-Roblox), copiados para public/rostos.
// Carregados uma vez antes do primeiro quadro; usados com avatar.setFace('@nome').
import * as THREE from 'three';
import {staticFile} from 'remotion';

export const FACE_NAMES = ['feliz', 'euforia', 'festa', 'risada', 'gargalhada', 'espanto', 'choque', 'susto', 'horror', 'medo', 'tenso', 'grito', 'angustia', 'choro', 'triste', 'cetico', 'piscada', 'malandro', 'serio', 'assobio', 'bronca', 'bravo', 'duvida', 'enjoo', 'empolgado', 'surpresaazul', 'desconforto', 'barba', 'cicatriz', 'severo'] as const;
const TEX = new Map<string, THREE.Texture>();
let ready: Promise<void> | null = null;

export const loadFaces = () => {
	if (!ready) ready = Promise.all(FACE_NAMES.map((n) => new Promise<void>((res) => {
		const img = new Image();
		img.onload = () => {
			// amplia para 512 px em canvas (bordas nítidas) e cria a textura
			const c = document.createElement('canvas'); c.width = 512; c.height = 512;
			const g = c.getContext('2d')!; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
			g.drawImage(img, 0, 0, 512, 512);
			const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
			TEX.set(n, t); res();
		};
		img.onerror = () => res();
		img.src = staticFile(`rostos/${n}.png`);
	}))).then(() => undefined);
	return ready;
};
// Without a face library in public/rostos, a simple drawn face is used instead.
let FALLBACK: THREE.Texture | null = null;
const fallback = () => { if (!FALLBACK) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#1a1a1a'; for (const x of [88, 168]) { g.beginPath(); g.ellipse(x, 112, 14, 20, 0, 0, 7); g.fill(); } g.strokeStyle = '#1a1a1a'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(96, 170); g.quadraticCurveTo(128, 196, 160, 170); g.stroke(); FALLBACK = new THREE.CanvasTexture(c); FALLBACK.colorSpace = THREE.SRGBColorSpace; } return FALLBACK; };
export const libFace = (name: string) => TEX.get(name) ?? TEX.get('feliz') ?? fallback();
