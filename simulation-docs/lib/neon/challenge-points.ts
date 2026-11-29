/**
 * Points attribués à chaque défi, indexés par son numéro (`0` = `0x00`).
 * Modifiez une valeur ici, par exemple `4: 5` pour donner 5 points au défi `0x04`.
 */
export const POINTS_PAR_DEFI: Readonly<Record<number, number>> = {
	0x01: 1, // S'envoyer en l'air
	0x02: 1, // I like to move it !
	0x03: 1, // Tourner dans le vide !
	0x04: 2, // En orbite !
	0x05: 2, // Ping'day!
	0x06: 2, // Com' un pro
	0x07: 2, // 400 km, pas un de plus
	0x08: 3, // Ça tourne pas rond
	0x09: 3, // #First constellation
	0x0A: 4, // Hello ISS !
	0x0B: 4, // Ne me quitte pas
	0x0C: 4, // De l'amour dans l'air <3
	0x0D: 4, // Opérateur spatial
	0x0E: 4, // Patriote
	0x0F: 6, // Triangle des Bermudes
	0x10: 5, // Communication militaire #1
	0x11: 4, // Docking Station
	0x12: 4, // Mode Arcade
	0x13: 5, // Où est Charlie ?
	0x14: 7, // Centre spatial ISENIEN
	0x15: 0, // Communication militaire #2 (trophée, pas de points XP)
};
