import { hexToRgb } from "./colors";
import NeonDawnError from "./errors";
import Satellite from "./satellite";
import type { EventName, TransformUpdate, NeonDawnEvents, SatelliteData, LiveSatellite, WsRequest } from "./types";

type Handler<K extends EventName> = (payload: NeonDawnEvents[K]) => void;

const RECONNECT_DELAY_MS = 1000;

export interface NeonDawnOptions {
	/** Token secret de votre équipe. */
	token: string;
	/** URL de base du serveur. Défaut : `""` (même origine, routes sous `/api`). */
	baseUrl?: string;
	/** Implémentation de fetch personnalisée (tests, vieux Node...). */
	fetch?: typeof fetch;
	/** Constructeur WebSocket personnalisé (ex. package `ws` sur Node < 22). */
	WebSocket?: typeof WebSocket;
}

export default class NeonDawn {
	private readonly token: string;
	private readonly base: string;
	private readonly fetchFn: typeof fetch;
	private readonly WS: typeof WebSocket | undefined;

	private socket?: WebSocket;
	private connecting?: Promise<WebSocket>;
	private retryTimer?: ReturnType<typeof setTimeout>;
	private readonly handlers = new Map<EventName, Set<Handler<any>>>();

	constructor(options: NeonDawnOptions) {
		this.token = options.token;
		this.base = (options.baseUrl ?? "").replace(/\/$/, "");
		this.fetchFn = options.fetch ?? globalThis.fetch.bind(globalThis);
		this.WS = options.WebSocket ?? (globalThis as any).WebSocket;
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
	 * Déplace/oriente plusieurs satellites en une seule commande WebSocket.
	 * Tout ou rien : si un satellite n'existe pas, aucun n'est modifié.
	 * Aucune réponse n'est renvoyée : le résultat se lit dans les évènements `update`.
	 */
	bulkSet(updates: Record<string, TransformUpdate>): Promise<void> {
		return this.send({ action: "controllers", data: updates });
	}

	// -------------------------------- Évènements ------------------------------

	/**
	 * Écoute un évènement de la simulation via le WebSocket. La connexion s'ouvre au premier
	 * abonnement et se ferme quand il n'y a plus d'abonné (elle se rouvre à la demande).
	 * Renvoie une fonction pour se désabonner.
	 *
	 * ```ts
	 * const off = nd.on("laser", (e) => console.log(e.name));
	 * off();
	 * ```
	 */
	addEventListener<K extends EventName>(event: K, handler: Handler<K>): () => void {
		if (!this.WS) throw new Error("WebSocket indisponible : fournissez-le via l'option `WebSocket`.");
		const wasIdle = !this.hasListeners();
		let set = this.handlers.get(event);
		if (!set) this.handlers.set(event, (set = new Set()));
		set.add(handler);
		// Une connexion déjà ouverte (pour envoyer des positions) ne renverrait pas le `sync` : on la rouvre.
		if (wasIdle && this.socket) this.stop_listening();
		this.connect().catch(() => {});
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
		if (!this.hasListeners()) this.stop_listening();
	}

	/** Ferme la connexion WebSocket. Les abonnements sont conservés. */
	stop_listening(): void {
		clearTimeout(this.retryTimer);
		const socket = this.socket;
		this.socket = undefined;
		this.connecting = undefined;
		socket?.close();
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

	/** @internal Envoie une commande sur le WebSocket. Le token est ajouté automatiquement. */
	async send(request: WsRequest): Promise<void> {
		const socket = await this.connect();
		socket.send(JSON.stringify({ ...request, token: this.token }));
	}

	private hasListeners(): boolean {
		return [...this.handlers.values()].some((s) => s.size > 0);
	}

	private _emit<K extends EventName>(event: K, payload: NeonDawnEvents[K]) {
		this.handlers.get(event)?.forEach((h) => h(payload));
	}

	private wsUrl(): string {
		const url = new URL(`${this.base}/ws`, (globalThis as any).location?.href);
		url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
		return url.href;
	}

	private connect(): Promise<WebSocket> {
		const WS = this.WS;
		if (!WS) throw new Error("WebSocket indisponible : fournissez-le via l'option `WebSocket`.");

		if (!this.connecting) {
			const opening = new Promise<WebSocket>((resolve, reject) => {
				const socket = new WS(this.wsUrl());
				this.socket = socket;
				socket.onopen = () => {
					resolve(socket);
					this._emit("open", undefined);
				};
				socket.onerror = (e) => this._emit("error", e);
				socket.onmessage = (msg) => this._onMessage(msg.data);
				socket.onclose = () => {
					reject(new Error("Connexion WebSocket fermée"));
					if (this.socket !== socket) return;
					this.socket = undefined;
					this.connecting = undefined;
					if (this.hasListeners())
						this.retryTimer = setTimeout(() => this.connect().catch(() => {}), RECONNECT_DELAY_MS);
				};
			});
			opening.catch(() => {
				if (this.connecting === opening) this.connecting = undefined;
			});
			this.connecting = opening;
		}
		return this.connecting;
	}

	private _onMessage(data: unknown) {
		// Personne n'écoute : inutile de décoder le batch (ex. le `sync` initial, potentiellement volumineux).
		if (!this.hasListeners()) return;
		let batch: unknown[][];
		try {
			batch = JSON.parse(String(data));
		} catch {
			return;
		}
		for (const ev of batch) this._dispatch(ev as unknown[]);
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
