import type { Rgb, Vec3 } from './types';

export const MAX_SATELLITES = 10;
export const MAX_LETTERS = 4;
export const MAX_DIGITS = 6;

/** Règles de la doc : lettres MAJUSCULES et chiffres, 4 lettres et 6 chiffres au maximum, 1 caractère minimum. */
export function validateName(name: string): string | null {
	if (name.length === 0) return 'Le nom ne peut pas être vide.';
	if (!/^[A-Z0-9]+$/.test(name)) return 'Uniquement des lettres MAJUSCULES (A-Z) et des chiffres (0-9).';
	const letters = (name.match(/[A-Z]/g) ?? []).length;
	const digits = (name.match(/[0-9]/g) ?? []).length;
	if (letters > MAX_LETTERS) return `Maximum ${MAX_LETTERS} lettres.`;
	if (digits > MAX_DIGITS) return `Maximum ${MAX_DIGITS} chiffres.`;
	return null;
}

/** Nettoie une saisie : majuscules, caractères autorisés uniquement. */
export function sanitizeName(input: string): string {
	return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, MAX_LETTERS + MAX_DIGITS);
}

export function rgbToHex([r, g, b]: Rgb): string {
	return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
}

/** Accepte `#rrggbb` ou `rrggbb` (format des évènements). */
export function hexToRgb(hex: string): Rgb {
	const h = hex.replace('#', '');
	return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export const toCssColor = (hex: string) => '#' + hex.replace('#', '');

export const deg2rad = (d: number) => (d * Math.PI) / 180;
export const rad2deg = (r: number) => (r * 180) / Math.PI;

export function round(n: number, digits = 4): number {
	const f = 10 ** digits;
	return Math.round(n * f) / f;
}

export const fmtVec = (v: Vec3, digits = 2) => `[${v.map((n) => round(n, digits)).join(', ')}]`;

export const PALETTE: { label: string; rgb: Rgb }[] = [
	{ label: 'Blanc', rgb: [255, 255, 255] },
	{ label: 'Rouge', rgb: [255, 51, 85] },
	{ label: 'Orange', rgb: [255, 140, 0] },
	{ label: 'Jaune', rgb: [255, 221, 0] },
	{ label: 'Vert', rgb: [0, 255, 136] },
	{ label: 'Cyan', rgb: [0, 229, 255] },
	{ label: 'Bleu', rgb: [51, 102, 255] },
	{ label: 'Violet', rgb: [170, 85, 255] },
	{ label: 'Rose', rgb: [255, 0, 170] },
];

/** Formations : renvoie `n` positions. Le plan est XY (l'ISS orbite aussi dans XY). */
export type Formation = 'circle' | 'line' | 'triangle';

export function formationPositions(kind: Formation, n: number, radius: number): Vec3[] {
	if (n === 0) return [];
	switch (kind) {
		case 'circle':
			return Array.from({ length: n }, (_, i) => {
				const a = (2 * Math.PI * i) / n;
				return [round(radius * Math.cos(a)), round(radius * Math.sin(a)), 0] as Vec3;
			});
		case 'line':
			return Array.from({ length: n }, (_, i) => {
				const t = n === 1 ? 0 : i / (n - 1) - 0.5;
				return [round(radius), round(2 * radius * t), 0] as Vec3;
			});
		case 'triangle': {
			const corners: Vec3[] = [0, 1, 2].map((k) => {
				const a = Math.PI / 2 + (2 * Math.PI * k) / 3;
				return [radius * Math.cos(a), radius * Math.sin(a), 0] as Vec3;
			});
			return Array.from({ length: n }, (_, i) => {
				const p = (i / n) * 3;
				const k = Math.floor(p);
				const t = p - k;
				const a = corners[k % 3];
				const b = corners[(k + 1) % 3];
				return [
					round(a[0] + (b[0] - a[0]) * t),
					round(a[1] + (b[1] - a[1]) * t),
					0,
				] as Vec3;
			});
		}
	}
}
