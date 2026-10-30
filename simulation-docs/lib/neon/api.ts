import type {
	AppearanceUpdate,
	LaserResponse,
	RequestLogEntry,
	Satellite,
	TransformUpdate,
} from './types';

export const DEFAULT_BASE_URL = '/api';

export class ApiError extends Error {
	constructor(
		public status: number,
		/** Message en texte brut renvoyé par le serveur (peut être vide). */
		public serverMessage: string,
		message: string,
	) {
		super(message);
		this.name = 'ApiError';
	}
}

const STATUS_HINTS: Record<number, string> = {
	400: 'Requête invalide',
	401: "Token inconnu : l'équipe n'existe pas",
	404: 'Satellite ou équipe introuvable',
	409: 'Conflit : ce nom est déjà pris',
	415: 'Mauvais Content-Type (JSON attendu)',
	422: 'Le JSON ne respecte pas le format attendu',
};

export type LogFn = (entry: Omit<RequestLogEntry, 'id' | 'at'>) => void;

export interface ApiConfig {
	baseUrl: string;
	token: string;
	onRequest?: LogFn;
}

interface RequestOptions {
	method: string;
	/** Chemin après le token, ex: `/ABCD/ping`. Vide pour la racine de l'équipe. */
	path?: string;
	body?: unknown;
}

async function request<T>(config: ApiConfig, { method, path = '', body }: RequestOptions, parse: 'json' | 'text'): Promise<T> {
	const base = config.baseUrl.replace(/\/+$/, '');
	const url = `${base}/${encodeURIComponent(config.token)}${path}`;
	const masked = `${base}/•••${path}`;
	const started = performance.now();
	const init: RequestInit = { method };
	if (body !== undefined) {
		init.headers = { 'Content-Type': 'application/json' };
		init.body = JSON.stringify(body);
	}

	let res: Response;
	try {
		res = await fetch(url, init);
	} catch {
		config.onRequest?.({ method, url: masked, body, response: 'Erreur réseau' });
		throw new ApiError(0, '', 'Impossible de joindre le serveur. Vérifie l’URL de l’API dans les paramètres.');
	}

	const text = await res.text();
	config.onRequest?.({
		method,
		url: masked,
		body,
		status: res.status,
		response: text,
		durationMs: Math.round(performance.now() - started),
	});

	if (!res.ok) {
		const hint = STATUS_HINTS[res.status] ?? `Erreur ${res.status}`;
		throw new ApiError(res.status, text, text ? `${hint} — ${text}` : hint);
	}
	return (parse === 'json' ? JSON.parse(text) : text) as T;
}

const seg = (name: string) => `/${encodeURIComponent(name)}`;

export const api = {
	list: (c: ApiConfig) => request<Satellite[]>(c, { method: 'GET' }, 'json'),
	create: (c: ApiConfig, name: string) => request<string>(c, { method: 'POST', path: seg(name) }, 'text'),
	remove: (c: ApiConfig, name: string) => request<string>(c, { method: 'DELETE', path: seg(name) }, 'text'),
	customize: (c: ApiConfig, name: string, body: AppearanceUpdate) =>
		request<string>(c, { method: 'PATCH', path: `${seg(name)}/customize`, body }, 'text'),
	transform: (c: ApiConfig, name: string, body: TransformUpdate) =>
		request<string>(c, { method: 'PATCH', path: `${seg(name)}/controller`, body }, 'text'),
	transforms: (c: ApiConfig, body: Record<string, TransformUpdate>) =>
		request<string>(c, { method: 'PATCH', path: '/controller', body }, 'text'),
	ping: (c: ApiConfig, name: string) => request<string>(c, { method: 'GET', path: `${seg(name)}/ping` }, 'text'),
	laser: (c: ApiConfig, name: string, message?: string) =>
		request<LaserResponse>(
			c,
			{ method: 'POST', path: `${seg(name)}/laser`, body: message !== undefined ? { message } : undefined },
			'json',
		),
};
