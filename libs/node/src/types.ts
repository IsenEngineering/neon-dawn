/** Trois nombres [x, y, z] (position, ou rotation en radians). */
export type Vector3 = [number, number, number];

/** Couleur [rouge, vert, bleu], chaque valeur entre 0 et 255. */
export type Rgb = [number, number, number];

/**
 * Couleur acceptée partout dans la lib :
 * - `[255, 0, 0]`
 * - `"#ff0000"`, `"ff0000"`, `"#f00"`
 * - `0xff0000`
 */
export type ColorInput = Rgb | string | number;

export interface SatelliteData {
	name: string;
	position: Vector3;
	rotation: Vector3;
	color: Rgb;
}

export interface TransformUpdate {
	position?: Vector3;
	rotation?: Vector3;
}

/** Commande envoyée sur le WebSocket (le token est ajouté automatiquement). */
export type WsRequest =
	| { action: "controller"; name: string; data: TransformUpdate }
	| { action: "controllers"; data: Record<string, TransformUpdate> };

export type LaserHit =
	| { kind: "none" }
	| { kind: "iss"; message: string }
	| { kind: "earth"; lat: number; lng: number; message: string }
	| { kind: "satellite"; team: string; name: string; message: string };

export interface LaserResult {
	/** Point d'arrivée du laser. */
	end: Vector3;
	/** Ce qui a été touché. */
	hit: LaserHit;
}

/** Satellite tel que vu dans le flux d'évènements (couleur déjà convertie en RGB). */
export interface LiveSatellite extends SatelliteData {
	team: string;
}

export interface NeonDawnEvents {
	/** État complet (envoyé à la connexion, et en cas de retard du client). */
	sync: { teams: Record<string, LiveSatellite[]> };
	/** Un satellite a été créé. */
	add: LiveSatellite;
	/** Un satellite a été supprimé. */
	remove: { team: string; name: string };
	/** Un satellite a été pingué. */
	ping: { team: string; name: string };
	/** Un satellite a tiré un laser. */
	laser: { team: string; name: string };
	/**
	 * Un satellite a changé. Seuls les champs modifiés sont définis.
	 * `name` = ancien nom ; `newName` n'est défini que si renommé.
	 */
	update: {
		team: string;
		name: string;
		newName?: string;
		color?: Rgb;
		position?: Vector3;
		rotation?: Vector3;
	};
	/** Connexion WebSocket établie ou rétablie. */
	open: undefined;
	/** Erreur de connexion WebSocket (reconnexion automatique tant qu'il y a des abonnés). */
	error: Event;
}

export type EventName = keyof NeonDawnEvents;
