import type { EventBatch, Fleet, FleetSatellite, SatelliteEvent } from './types';

function setSatellite(fleet: Fleet, team: string, sat: FleetSatellite): Fleet {
	return { ...fleet, [team]: { ...fleet[team], [sat.name]: sat } };
}

/** Applique un évènement sur l'état de la flotte. Les noms sont les identifiants. */
export function applyEvent(fleet: Fleet, event: SatelliteEvent, now = Date.now()): Fleet {
	switch (event[0]) {
		case 's': {
			// Synchronisation complète : on remplace tout l'état.
			const next: Fleet = {};
			for (const [team, sats] of event[1]) {
				next[team] = {};
				for (const [name, position, rotation, color] of sats) {
					next[team][name] = { name, position, rotation, color };
				}
			}
			return next;
		}
		case 'a': {
			const [, team, name, position, rotation, color] = event;
			return setSatellite(fleet, team, { name, position, rotation, color });
		}
		case 'r': {
			const [, team, name] = event;
			const { [name]: _removed, ...rest } = fleet[team] ?? {};
			return { ...fleet, [team]: rest };
		}
		case 'p': {
			const [, team, name] = event;
			const sat = fleet[team]?.[name];
			return sat ? setSatellite(fleet, team, { ...sat, pingedAt: now }) : fleet;
		}
		case 'l': {
			const [, team, name] = event;
			const sat = fleet[team]?.[name];
			return sat ? setSatellite(fleet, team, { ...sat, laserAt: now }) : fleet;
		}
		case 'u': {
			// `name` est l'ANCIEN nom ; `newName` n'est renseigné qu'en cas de renommage.
			const [, team, name, newName, color, position, rotation] = event;
			const sat = fleet[team]?.[name];
			if (!sat) return fleet;
			const updated: FleetSatellite = {
				...sat,
				name: newName ?? sat.name,
				color: color ?? sat.color,
				position: position ?? sat.position,
				rotation: rotation ?? sat.rotation,
			};
			if (newName && newName !== name) {
				const { [name]: _old, ...rest } = fleet[team];
				return { ...fleet, [team]: { ...rest, [updated.name]: updated } };
			}
			return setSatellite(fleet, team, updated);
		}
	}
}

export function applyBatch(fleet: Fleet, batch: EventBatch): Fleet {
	const now = Date.now();
	return batch.reduce((acc, event) => applyEvent(acc, event, now), fleet);
}

export const EVENT_LABELS: Record<SatelliteEvent[0], { label: string; className: string }> = {
	s: { label: 'sync', className: 'bg-slate-500/20 text-slate-400' },
	a: { label: 'ajouté', className: 'bg-emerald-500/20 text-emerald-400' },
	r: { label: 'supprimé', className: 'bg-red-500/20 text-red-400' },
	p: { label: 'ping', className: 'bg-cyan-500/20 text-cyan-400' },
	l: { label: 'laser', className: 'bg-pink-500/20 text-pink-400' },
	u: { label: 'maj', className: 'bg-amber-500/20 text-amber-400' },
};

/** Résumé lisible d'un évènement. */
export function describeEvent(event: SatelliteEvent): string {
	switch (event[0]) {
		case 's': {
			const teams = event[1];
			const count = teams.reduce((n, [, sats]) => n + sats.length, 0);
			return `État complet : ${count} satellite(s), ${teams.length} équipe(s)`;
		}
		case 'a':
			return `${event[2]} (${event[1]}) apparaît`;
		case 'r':
			return `${event[2]} (${event[1]}) supprimé`;
		case 'p':
			return `${event[2]} (${event[1]}) clignote`;
		case 'l':
			return `${event[2]} (${event[1]}) tire un laser`;
		case 'u': {
			const [, team, name, newName, color, position, rotation] = event;
			const changes = [
				newName && `renommé en ${newName}`,
				color && `couleur #${color}`,
				position && `position [${position.join(', ')}]`,
				rotation && `rotation [${rotation.join(', ')}]`,
			].filter(Boolean);
			return `${name} (${team}) : ${changes.join(', ') || 'mise à jour'}`;
		}
	}
}
