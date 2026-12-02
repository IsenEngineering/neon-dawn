import type { ApiConfig } from './api';
import { round } from './format';
import { ControlSocket, wsUrl } from './socket';
import type { Satellite, TransformUpdate, Vec3 } from './types';

export const MIN_INTERVAL_MS = 40;
export const MAX_INTERVAL_MS = 5000;
export const DEFAULT_INTERVAL_MS = 100;
/** Temps maximum accordé à la fonction de l'utilisateur pour répondre à un tick. */
const COMPUTE_TIMEOUT_MS = 1000;
/** Temps maximum pour ouvrir (ou rétablir) la connexion WebSocket. */
const OPEN_TIMEOUT_MS = 5000;
/**
 * Si plus de données que ça attendent d'être envoyées, le serveur (ou le réseau) ne suit pas :
 * on saute le tick plutôt que d'empiler les messages.
 */
const MAX_BUFFERED_BYTES = 16 * 1024;

/**
 * Code exécuté dans un Web Worker : le code de l'utilisateur n'a accès ni à la page, ni au token.
 * Les API réseau sont retirées au mieux (best-effort), ce n'est pas une frontière de sécurité stricte.
 */
const WORKER_SOURCE = `
let fn = null;
const state = {};
for (const k of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts']) {
	try { self[k] = undefined; } catch (_) {}
}
self.onmessage = (e) => {
	const m = e.data;
	if (m.type === 'init') {
		try {
			fn = new Function('t', 'dt', 'sat', 'state', m.code);
			self.postMessage({ type: 'ready' });
		} catch (err) {
			self.postMessage({ type: 'error', message: String(err && err.message || err) });
		}
		return;
	}
	try {
		const value = fn(m.t, m.dt, m.sat, state);
		self.postMessage({ type: 'result', value: value === undefined ? null : value });
	} catch (err) {
		self.postMessage({ type: 'error', message: String(err && err.message || err) });
	}
};
`;

type WorkerReply =
	| { type: 'ready' }
	| { type: 'result'; value: unknown }
	| { type: 'error'; message: string };

export type ProgramStatus = 'idle' | 'running' | 'error';

export interface ProgramSnapshot {
	status: ProgramStatus;
	ticks: number;
	/** Ticks dont l'envoi a été sauté parce que la connexion n'arrivait pas à écouler les messages. */
	skipped: number;
	lastOutput: TransformUpdate | null;
	error: string | null;
	intervalMs: number;
}

const isVec3 = (v: unknown): v is Vec3 =>
	Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number' && Number.isFinite(n));

const FORMAT_HELP = 'La fonction doit renvoyer { position: [x, y, z], rotation: [x, y, z] } avec des nombres finis (au moins un des deux champs).';

/** Valide ce que renvoie la fonction de l'utilisateur. `null` = rien à envoyer à ce tick. */
function parseOutput(value: unknown): TransformUpdate | null {
	if (value === null || value === undefined) return null;
	if (typeof value !== 'object' || Array.isArray(value)) throw new Error(FORMAT_HELP);
	const { position, rotation } = value as Record<string, unknown>;
	const update: TransformUpdate = {};
	if (position !== undefined && position !== null) {
		if (!isVec3(position)) throw new Error(`« position » invalide. ${FORMAT_HELP}`);
		update.position = position.map((n) => round(n, 6)) as Vec3;
	}
	if (rotation !== undefined && rotation !== null) {
		if (!isVec3(rotation)) throw new Error(`« rotation » invalide. ${FORMAT_HELP}`);
		update.rotation = rotation.map((n) => round(n, 6)) as Vec3;
	}
	if (!update.position && !update.rotation) throw new Error(FORMAT_HELP);
	return update;
}

/** Exécute périodiquement la fonction de l'utilisateur pour UN satellite et envoie le résultat par WebSocket. */
export class ProgramRunner {
	private snapshot: ProgramSnapshot = {
		status: 'idle',
		ticks: 0,
		skipped: 0,
		lastOutput: null,
		error: null,
		intervalMs: DEFAULT_INTERVAL_MS,
	};
	private listeners = new Set<() => void>();
	private worker: Worker | null = null;
	private workerUrl: string | null = null;
	private holdsSocket = false;
	private timer: ReturnType<typeof setTimeout> | null = null;
	/** Identifie l'exécution courante : un tick d'une exécution arrêtée est ignoré. */
	private runId = 0;

	constructor(
		readonly name: string,
		private getConfig: () => ApiConfig,
		private socket: ControlSocket,
	) {}

	subscribe = (listener: () => void) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	};

	getSnapshot = () => this.snapshot;

	private set(patch: Partial<ProgramSnapshot>) {
		this.snapshot = { ...this.snapshot, ...patch };
		this.listeners.forEach((l) => l());
	}

	setIntervalMs(ms: number) {
		const clamped = Math.min(MAX_INTERVAL_MS, Math.max(MIN_INTERVAL_MS, Math.round(ms) || DEFAULT_INTERVAL_MS));
		this.set({ intervalMs: clamped });
	}

	private teardown() {
		this.runId++;
		if (this.timer) clearTimeout(this.timer);
		this.timer = null;
		this.worker?.terminate();
		this.worker = null;
		if (this.workerUrl) URL.revokeObjectURL(this.workerUrl);
		this.workerUrl = null;
		if (this.holdsSocket) this.socket.release();
		this.holdsSocket = false;
	}

	stop() {
		if (this.snapshot.status !== 'running') return;
		this.teardown();
		this.set({ status: 'idle' });
	}

	private fail(id: number, message: string) {
		if (id !== this.runId) return;
		this.teardown();
		this.set({ status: 'error', error: message });
	}

	/** Arrête le programme en cours sur une erreur détectée de l'extérieur (ex: satellite disparu). */
	abort(message: string) {
		if (this.snapshot.status !== 'running') return;
		this.fail(this.runId, message);
	}

	private call(worker: Worker, message: object): Promise<WorkerReply> {
		return new Promise((resolve, reject) => {
			const cleanup = () => {
				clearTimeout(timer);
				worker.removeEventListener('message', onMessage);
				worker.removeEventListener('error', onError);
			};
			const timer = setTimeout(() => {
				cleanup();
				reject(new Error('Ta fonction met plus d’une seconde à répondre (boucle infinie ?). Programme arrêté.'));
			}, COMPUTE_TIMEOUT_MS);
			const onMessage = (e: MessageEvent<WorkerReply>) => {
				cleanup();
				resolve(e.data);
			};
			const onError = (e: ErrorEvent) => {
				cleanup();
				reject(new Error(e.message || 'Erreur dans le worker.'));
			};
			worker.addEventListener('message', onMessage);
			worker.addEventListener('error', onError);
			try {
				worker.postMessage(message);
			} catch (e) {
				cleanup();
				reject(e instanceof Error ? e : new Error(String(e)));
			}
		});
	}

	async start(code: string, initial: Satellite) {
		if (this.snapshot.status === 'running') return;
		this.teardown();
		const id = this.runId;
		this.set({ status: 'running', ticks: 0, skipped: 0, lastOutput: null, error: null });

		this.socket.acquire();
		this.holdsSocket = true;

		let worker: Worker;
		try {
			this.workerUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
			worker = new Worker(this.workerUrl);
		} catch {
			this.fail(id, 'Impossible de démarrer le worker dans ce navigateur.');
			return;
		}
		this.worker = worker;

		try {
			const reply = await this.call(worker, { type: 'init', code });
			if (id !== this.runId) return;
			if (reply.type === 'error') throw new Error(`Erreur de syntaxe : ${reply.message}`);
		} catch (e) {
			this.fail(id, e instanceof Error ? e.message : String(e));
			return;
		}

		try {
			await this.socket.whenOpen(OPEN_TIMEOUT_MS);
			if (id !== this.runId) return;
		} catch (e) {
			this.fail(id, e instanceof Error ? e.message : String(e));
			return;
		}

		const startedAt = performance.now();
		let lastTick = startedAt;
		let sat: Satellite = { ...initial };

		const tick = async () => {
			if (id !== this.runId) return;
			const tickStart = performance.now();
			const t = (tickStart - startedAt) / 1000;
			const dt = (tickStart - lastTick) / 1000;
			lastTick = tickStart;

			try {
				const reply = await this.call(worker, { type: 'tick', t, dt, sat });
				if (id !== this.runId) return;
				if (reply.type === 'error') throw new Error(`Erreur dans ta fonction : ${reply.message}`);
				if (reply.type === 'result') {
					const update = parseOutput(reply.value);
					if (update) {
						// Reconnexion en cours : on attend le retour de la connexion (ou l'échec après le délai).
						await this.socket.whenOpen(OPEN_TIMEOUT_MS);
						if (id !== this.runId) return;
						if (this.socket.buffered > MAX_BUFFERED_BYTES) {
							this.set({ skipped: this.snapshot.skipped + 1 });
						} else {
							// Le serveur ne répond pas aux commandes WebSocket : le jeton n'est lu qu'ici, jamais dans le worker.
							this.socket.send({ action: 'controller', token: this.getConfig().token, name: this.name, data: update });
							sat = { ...sat, ...update };
							this.set({ ticks: this.snapshot.ticks + 1, lastOutput: update });
						}
					}
				}
			} catch (e) {
				if (id !== this.runId) return;
				this.fail(id, e instanceof Error ? e.message : String(e));
				return;
			}

			const wait = Math.max(0, this.snapshot.intervalMs - (performance.now() - tickStart));
			this.timer = setTimeout(tick, wait);
		};

		void tick();
	}
}

/** Un runner par nom de satellite : les programmes continuent quand on change d'onglet ou de sélection. */
export class ProgramStore {
	private runners = new Map<string, ProgramRunner>();
	private socket: ControlSocket;

	constructor(private getConfig: () => ApiConfig) {
		this.socket = new ControlSocket(() => wsUrl(getConfig().baseUrl));
	}

	get(name: string): ProgramRunner {
		let runner = this.runners.get(name);
		if (!runner) {
			runner = new ProgramRunner(name, this.getConfig, this.socket);
			this.runners.set(name, runner);
		}
		return runner;
	}

	stopAll() {
		this.runners.forEach((r) => r.stop());
	}

	/**
	 * Le WebSocket ne renvoie aucune erreur : un satellite supprimé ou renommé est détecté ici, via la liste de l'équipe.
	 */
	abortMissing(existingNames: Set<string>) {
		this.runners.forEach((r, name) => {
			if (!existingNames.has(name)) r.abort(`Le satellite ${name} n’existe plus (supprimé ou renommé) : programme arrêté.`);
		});
	}
}
