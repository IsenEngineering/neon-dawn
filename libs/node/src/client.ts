import { hexToRgb } from "./colors";
import NeonDawnError from "./errors";
import Satellite from "./satellite";
import type { EventName, ColorInput, Rgb, Vector3, TransformUpdate, NeonDawnEvents, SatelliteData, LiveSatellite } from "./types";

type Handler<K extends EventName> = (payload: NeonDawnEvents[K]) => void;

export interface NeonDawnOptions {
	/** Token secret de votre équipe. */
	token: string;
	/** URL de base du serveur. Défaut : `""` (même origine, routes sous `/api`). */
	baseUrl?: string;
	/** Implémentation de fetch personnalisée (tests, vieux Node...). */
	fetch?: typeof fetch;
	/** Constructeur EventSource personnalisé (ex. package `eventsource` sur Node < 22). */
	EventSource?: typeof EventSource;
}

export default class NeonDawn {
	private readonly token: string;
	private readonly base: string;
	private readonly fetchFn: typeof fetch;
	private readonly ES: typeof EventSource | undefined;

	private source?: EventSource;
	private readonly handlers = new Map<EventName, Set<Handler<any>>>();

	constructor(options: NeonDawnOptions) {
		this.token = options.token;
		this.base = (options.baseUrl ?? "").replace(/\/$/, "") + "/api";
		this.fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);
		this.ES = options.EventSource ?? (globalThis as any).EventSource;
	}

	// ------------------------------- Satellites -------------------------------

	/** Crée un satellite (max 10 par équipe). Position initiale `[0,0,0]`, blanc. */
	async create(name: string): Promise<Satellite> {
		await this.request("POST", `/${name}`);
		return new Satellite(this, name);
	}

	/** Récupère un handle sur un satellite existant (sans appel réseau). */
	satellite(name: string): Satellite {
		return new Satellite(this, name);
	}

	/** Liste les données de tous les satellites de l'équipe. */
	list(): Promise<SatelliteData[]> {
		return this.request("GET", "");
	}

	/** Liste les satellites de l'équipe sous forme de handles utilisables. */
	async satellites(): Promise<Satellite[]> {
		return (await this.list()).map((s) => new Satellite(this, s.name));
	}

	/**
	 * Déplace/oriente plusieurs satellites en une requête.
	 * Tout ou rien : si un satellite n'existe pas, aucun n'est modifié.
	 */
	async bulkSet(updates: Record<string, TransformUpdate>): Promise<void> {
		await this.request("PATCH", "/controller", updates);
	}

	// -------------------------------- Évènements ------------------------------

	/**
	 * Écoute un évènement de la simulation. La connexion SSE s'ouvre au premier
	 * abonnement et se ferme quand il n'y a plus d'abonné.
	 * Renvoie une fonction pour se désabonner.
	 *
	 * ```ts
	 * const off = nd.on("laser", (e) => console.log(e.name));
	 * off();
	 * ```
	 */
	addEventListener<K extends EventName>(event: K, handler: Handler<K>): () => void {
		let set = this.handlers.get(event);
		if (!set) this.handlers.set(event, (set = new Set()));
		set.add(handler);
		this._connect();
		return () => this.removeEventListener(event, handler);
	}

	/** Comme `on`, mais ne se déclenche qu'une fois. */
	addOnceEvent<K extends EventName>(event: K, handler: Handler<K>): () => void {
		const off = this.addEventListener(event, (p) => {
			off();
			handler(p);
		});
		return off;
	}

	/** Se désabonne d'un évènement. */
	removeEventListener<K extends EventName>(event: K, handler: Handler<K>): void {
		this.handlers.get(event)?.delete(handler);
		if (![...this.handlers.values()].some((s) => s.size > 0)) this.stop_listening();
	}

	/** Ferme la connexion SSE et supprime tous les abonnements. */
	stop_listening(): void {
		this.source?.close();
		this.source = undefined;
	}

	/** Ferme tout. */
	dispose(): void {
		this.handlers.clear();
		this.stop_listening();
	}

	// --------------------------------- Interne --------------------------------

	/** @internal */
	async request<T = void>(
		method: string,
		path: string,
		body?: unknown,
	): Promise<T> {
		const res = await this.fetchFn(`${this.base}/${this.token}${path}`, {
			method,
			headers:
				body !== undefined
					? { "Content-Type": "application/json" }
					: {},
			body: body !== undefined ? JSON.stringify(body) : undefined,
		});

		const text = await res.text();
		if (!res.ok)
			throw new NeonDawnError(res.status, text || res.statusText);

		const type = res.headers.get("content-type") ?? "";
		return (
			type.includes("application/json") && text
				? JSON.parse(text)
				: undefined
		) as T;
	}

	private _emit<K extends EventName>(event: K, payload: NeonDawnEvents[K]) {
		this.handlers.get(event)?.forEach((h) => h(payload));
	}

	private _connect() {
		if (this.source) return;
		if (!this.ES) {
			throw new Error(
				"EventSource indisponible : fournissez-le via l'option `EventSource`.",
			);
		}

		// @ts-ignore
		const es = new this.ES(`${this.base}/events`);
		this.source = es;
		es.onopen = () => this._emit("open", undefined);
		es.onerror = (e) => this._emit("error", e);
		es.onmessage = (msg) => {
			let batch: unknown[][];
			try {
				batch = JSON.parse(msg.data);
			} catch {
				return;
			}
			for (const ev of batch) this._dispatch(ev);
		};
	}

	private _dispatch(ev: unknown[]) {
		const [type, ...a] = ev as [string, ...any[]];
		switch (type) {
			case "s": {
				const teams: Record<string, LiveSatellite[]> = {};
				for (const [team, sats] of a[0] as [string, any[]][]) {
					teams[team] = sats.map(
						([name, position, rotation, color]) => ({
							team,
							name,
							position,
							rotation,
							color: hexToRgb(color),
						}),
					);
				}
				this._emit("sync", { teams });
				break;
			}
			case "a": {
				const [team, name, position, rotation, color] = a;
				this._emit("add", {
					team,
					name,
					position,
					rotation,
					color: hexToRgb(color),
				});
				break;
			}
			case "r":
				this._emit("remove", { team: a[0], name: a[1] });
				break;
			case "p":
				this._emit("ping", { team: a[0], name: a[1] });
				break;
			case "l":
				this._emit("laser", { team: a[0], name: a[1] });
				break;
			case "u": {
				const [team, name, newName, color, position, rotation] = a;
				this._emit("update", {
					team,
					name,
					...(newName != null && { newName }),
					...(color != null && { color: hexToRgb(color) }),
					...(position != null && { position }),
					...(rotation != null && { rotation }),
				});
				break;
			}
		}
	}
}
