export type Vec3 = [number, number, number];
export type Rgb = [number, number, number];

/** Satellite tel que renvoyé par `GET /{token}`. */
export interface Satellite {
	name: string;
	position: Vec3;
	rotation: Vec3;
	color: Rgb;
}

export interface TransformUpdate {
	position?: Vec3;
	rotation?: Vec3;
}

export interface AppearanceUpdate {
	name?: string;
	color?: Rgb;
}

export type LaserHit =
	| { kind: 'none' }
	| { kind: 'iss'; message: string }
	| { kind: 'earth'; lat: number; lng: number; message: string }
	| { kind: 'satellite'; team: string; name: string; message: string };

export interface LaserResponse {
	end: Vec3;
	hit: LaserHit;
}

/** Satellite tel que reçu dans les évènements (couleur en hexadécimal sans `#`). */
export type WireSatellite = [name: string, position: Vec3, rotation: Vec3, color: string];

export type SatelliteEvent =
	| ['s', [string, WireSatellite[]][]]
	| ['a', string, string, Vec3, Vec3, string]
	| ['r', string, string]
	| ['p', string, string]
	| ['l', string, string]
	| ['u', string, string, string | null, string | null, Vec3 | null, Vec3 | null];

export type EventBatch = SatelliteEvent[];

/** Satellite tel qu'observé dans le flux d'évènements. */
export interface FleetSatellite {
	name: string;
	position: Vec3;
	rotation: Vec3;
	/** Hexadécimal sans `#`. */
	color: string;
	/** Horodatage (ms) du dernier ping, pour animer la LED. */
	pingedAt?: number;
	/** Horodatage (ms) du dernier tir laser. */
	laserAt?: number;
}

/** équipe -> nom -> satellite */
export type Fleet = Record<string, Record<string, FleetSatellite>>;

export interface NeonSettings {
	token: string;
	baseUrl: string;
	expert: boolean;
}

export interface RequestLogEntry {
	id: number;
	at: number;
	method: string;
	/** URL avec le token masqué. */
	url: string;
	body?: unknown;
	status?: number;
	response?: string;
	durationMs?: number;
}

export interface EventLogEntry {
	id: number;
	at: number;
	event: SatelliteEvent;
}
