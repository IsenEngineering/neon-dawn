/** Titres des défis, indexés par leur numéro (`0x01` de la documentation = `1`). */
export const TITRES_DEFIS: Record<number, string> = {
	1: "S'envoyer en l'air",
	2: 'I like to move it !',
	3: 'Tourner dans le vide !',
	4: 'En orbite !',
	5: "Ping'day!",
	6: "Com' un pro",
	7: '400 km, pas un de plus',
	8: 'Ça tourne pas rond',
	9: '#First constellation',
	10: 'Hello ISS !',
	11: 'Ne me quitte pas',
	12: "De l'amour dans l'air <3",
	13: 'Opérateur spatial',
	14: 'Patriote',
	15: 'Triangle des Bermudes',
	16: 'Communication militaire #1',
	17: 'Docking Station',
	18: 'Mode Arcade',
	19: 'Où est Charlie ?',
	20: 'Centre spatial ISENIEN',
	21: 'Communication militaire #2',
};

/** Libellé court d'un défi, ex: `0x0A — Hello ISS !`. */
export function libelleDefi(numero: number): string {
	const code = `0x${numero.toString(16).toUpperCase().padStart(2, '0')}`;
	const titre = TITRES_DEFIS[numero];
	return titre ? `${code} — ${titre}` : code;
}
