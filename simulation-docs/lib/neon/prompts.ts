const FENCE = '```';

export interface PromptExample {
	id: string;
	label: string;
	/** La demande, en langage courant. */
	request: string;
	/** Ajoute automatiquement le code actuel au prompt. */
	usesCode?: boolean;
	/** Remarque affichée sous l'exemple. */
	note?: string;
}

export const PROMPT_EXAMPLES: PromptExample[] = [
	{
		id: 'orbit',
		label: 'Orbite circulaire',
		request:
			'Fais tourner mon satellite en cercle autour de la Terre, à une distance de 2, avec un tour complet toutes les 20 secondes.',
	},
	{
		id: 'tilted-orbit',
		label: 'Orbite inclinée',
		request:
			"Fais tourner mon satellite sur une orbite circulaire inclinée de 45° par rapport au plan horizontal XZ, à une distance de 1.8, avec un tour toutes les 15 secondes.",
	},
	{
		id: 'eight',
		label: 'Dessiner un huit',
		request:
			'Fais dessiner un huit (lemniscate) à mon satellite autour de la Terre en 12 secondes, en restant toujours à plus de 1.3 du centre.',
	},
	{
		id: 'breathing',
		label: 'Respiration',
		request:
			"Le satellite s'éloigne et se rapproche de la Terre en douceur, entre 1.3 et 2.5 de distance, sur une période de 8 secondes, tout en tournant lentement sur lui-même.",
	},
	{
		id: 'laser-center',
		label: 'Laser vers la Terre',
		request:
			"Mon satellite tourne en orbite à une distance de 2 et sa rotation doit toujours pointer son laser vers le centre de la Terre. Rappel : sans rotation, le laser part vers l'axe X négatif. Explique l'hypothèse que tu fais sur l'ordre des angles de rotation.",
		note: "La convention des angles de rotation n'est pas documentée : vérifie avec quelques tirs de laser de test.",
	},
	{
		id: 'modify',
		label: 'Modifier mon code',
		request:
			'Modifie mon code pour que le mouvement soit deux fois plus rapide et que le satellite soit à une distance de 2.5 de la Terre.',
		usesCode: true,
	},
	{
		id: 'explain',
		label: 'Expliquer mon code',
		request: 'Explique-moi simplement, étape par étape, ce que fait mon code actuel et quelles valeurs je peux modifier.',
		usesCode: true,
	},
];

export const FIX_REQUEST =
	"Mon programme s'arrête avec l'erreur ci-dessous. Explique-moi simplement la cause, puis donne-moi le code corrigé.";

/** Explique à une IA le contrat de la fonction, le repère et les contraintes. */
export function buildContext(intervalMs: number): string {
	return `Tu es un assistant qui m'aide à piloter un satellite dans une simulation 3D (projet NEON-DAWN). Je ne sais pas forcément programmer : explique simplement et réponds en français.

## Ce que tu dois écrire
Uniquement le CORPS d'une fonction JavaScript. Elle est appelée toutes les ${intervalMs} ms avec ces paramètres :
- t : secondes écoulées depuis le lancement du programme (nombre)
- dt : secondes écoulées depuis l'appel précédent (nombre)
- sat : dernier état connu du satellite { name, position: [x, y, z], rotation: [x, y, z], color: [r, g, b] }
- state : objet vide au départ, conservé d'un appel à l'autre (pour garder une mémoire)

Elle doit renvoyer (return) un objet : { position: [x, y, z], rotation: [x, y, z] }
- position et rotation sont facultatives, mais il faut au moins l'une des deux ;
- tous les nombres doivent être finis (pas de NaN ni d'Infinity) ;
- les rotations sont en RADIANS (pas en degrés).

## La simulation
- Repère 3D : X horizontal, Y vertical, Z profondeur. Le centre (0, 0, 0) est le centre de la Terre.
- La Terre est une sphère de rayon 1 : pour être visible, le satellite doit rester à plus de 1 du centre (par exemple entre 1.2 et 3).
- Les positions sont en unités de la scène (pas en mètres).
- Un satellite sans rotation tire son laser vers l'axe X négatif.
- À chaque appel, la position renvoyée devient la nouvelle position du satellite. Pour un mouvement fluide, évite les sauts de plus de 0.1 unité entre deux appels (l'objectif « trajectoire circulaire » exige moins de 0.125).

## Contraintes techniques
- JavaScript pur exécuté dans un Web Worker : pas de document, window, fetch, import, require ni await.
- Pas de boucle infinie ni de calcul long : la fonction doit répondre en moins d'une seconde (idéalement quelques millisecondes).
- Tu peux utiliser Math (Math.sin, Math.cos, Math.PI...).
- Mets des commentaires en français et des constantes nommées en haut du code pour que je puisse ajuster facilement (rayon, vitesse...).

## Format de ta réponse
1. Un bloc de code unique contenant UNIQUEMENT le corps de la fonction (sans la ligne « function (...) { » ni l'accolade finale).
2. Ensuite, 2 à 3 phrases simples expliquant quelles valeurs je peux modifier.`;
}

export interface BuildPromptOptions {
	intervalMs: number;
	request: string;
	code?: string;
	error?: string | null;
}

/** Prompt complet, prêt à coller dans une IA : contexte, demande, et éventuellement code et erreur. */
export function buildPrompt({ intervalMs, request, code, error }: BuildPromptOptions): string {
	const parts = [buildContext(intervalMs), `## Ma demande\n${request.trim()}`];
	if (code !== undefined) parts.push(`## Mon code actuel (corps de la fonction)\n${FENCE}js\n${code.trim()}\n${FENCE}`);
	if (error) parts.push(`## Erreur affichée\n${FENCE}\n${error.trim()}\n${FENCE}`);
	return parts.join('\n\n');
}
