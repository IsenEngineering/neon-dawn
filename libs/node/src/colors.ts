import type { EventName, ColorInput, Rgb } from "./types";

/** Convertit n'importe quelle `ColorInput` en `[r, g, b]`. */
export function toRgb(color: ColorInput): Rgb {
	if (Array.isArray(color)) return color;
	if (typeof color === "number") {
		return [(color >> 16) & 255, (color >> 8) & 255, color & 255];
	}
	let hex = color.trim().replace(/^#/, "");
	if (hex.length === 3)
		hex = hex
			.split("")
			.map((c) => c + c)
			.join("");
	if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
		throw new Error(`Couleur invalide : "${color}"`);
	}
	return [
		parseInt(hex.slice(0, 2), 16),
		parseInt(hex.slice(2, 4), 16),
		parseInt(hex.slice(4, 6), 16),
	];
}

export function hexToRgb(hex: string): Rgb {
	return toRgb(hex);
}
