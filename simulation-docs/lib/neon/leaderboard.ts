import { DEFAULT_BASE_URL } from './api';

/** Entrée du classement telle que renvoyée par `GET /leaderboard`. Déjà triée et rangée par le serveur. */
export interface Entree {
	/** Numérotation « en compétition » : 1, 1, 3… */
	rang: number;
	team_id: string;
	completed: number;
	/** Points totaux des défis complétés. */
	points: number;
	/** Horodatage (ms depuis l'epoch Unix) auquel l'équipe a atteint son score actuel. Absent si aucun défi. */
	dernier_temps?: number | null;
	/** Numéros des défis complétés, en ordre croissant. */
	challenges: number[];
}

export type ClassementStatus = 'open' | 'connecting' | 'error';

/**
 * S'abonne au flux SSE du classement. Le serveur envoie l'état courant immédiatement,
 * puis un évènement à chaque changement. Renvoie la fonction de désabonnement.
 */
export function ouvrirClassement(
	onData: (classement: Entree[]) => void,
	onStatus: (status: ClassementStatus) => void,
	baseUrl: string = DEFAULT_BASE_URL,
): () => void {
	const base = baseUrl.replace(/\/+$/, '');
	const source = new EventSource(`${base}/leaderboard/events`);

	source.onopen = () => onStatus('open');
	source.onmessage = (event) => {
		onStatus('open');
		onData(JSON.parse(event.data) as Entree[]);
	};
	source.onerror = () => onStatus(source.readyState === EventSource.CLOSED ? 'error' : 'connecting');

	return () => source.close();
}
