export interface ProgramTemplate {
	id: string;
	label: string;
	description: string;
	code: string;
}

export const PROGRAM_TEMPLATES: ProgramTemplate[] = [
	{
		id: 'orbit',
		label: 'Orbite circulaire',
		description: 'Tourne autour de la Terre dans le plan XY.',
		code: `// Orbite circulaire autour de la Terre
const rayon = 1.5;      // distance au centre (la Terre a un rayon de 1)
const vitesse = 0.5;    // radians par seconde

return {
  position: [
    rayon * Math.cos(vitesse * t),
    rayon * Math.sin(vitesse * t),
    0,
  ],
  rotation: [0, 0, vitesse * t],
};`,
	},
	{
		id: 'oscillation',
		label: 'Va-et-vient',
		description: 'Oscille sur l’axe Z en tournant sur lui-même.',
		code: `// Va-et-vient le long de l'axe Z, en tournant autour de Y
const amplitude = 1;
const periode = 6; // secondes pour un aller-retour complet

return {
  position: [1.6, 0, amplitude * Math.sin((2 * Math.PI * t) / periode)],
  rotation: [0, t, 0],
};`,
	},
	{
		id: 'spiral',
		label: 'Spirale',
		description: 'S’éloigne progressivement de la Terre puis se stabilise.',
		code: `// Spirale qui s'éloigne, puis reste à 3 de distance
const rayon = Math.min(1.2 + 0.1 * t, 3);

return {
  position: [rayon * Math.cos(t * 0.6), rayon * Math.sin(t * 0.6), 0],
};`,
	},
	{
		id: 'state',
		label: 'Avec mémoire (state)',
		description: 'Utilise dt, sat et state pour avancer à vitesse constante.',
		code: `// "state" est un objet conservé d'un tick à l'autre.
// "sat" contient le dernier état envoyé, "dt" le temps écoulé depuis le tick précédent.
state.direction ??= 1;

const vitesse = 0.3; // unités par seconde
let x = sat.position[0] + state.direction * vitesse * dt;

// Rebondit entre 1.3 et 3
if (x > 3) state.direction = -1;
if (x < 1.3) state.direction = 1;
x = Math.min(3, Math.max(1.3, x));

return { position: [x, 0, 0] };`,
	},
];

export const DEFAULT_PROGRAM = `

return {
position: [
  Math.cos(t) * 1.1,
  0,
  0,
],
rotation: [0, 0, 2 * t],
};`;
