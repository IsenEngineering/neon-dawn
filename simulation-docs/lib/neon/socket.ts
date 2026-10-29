/** URL du WebSocket à partir de l'URL de base de l'API (relative ou absolue). */
export function wsUrl(baseUrl: string): string {
	const url = new URL(baseUrl.replace(/\/+$/, '') + '/ws', window.location.href);
	url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
	return url.toString();
}

interface Waiter {
	resolve: () => void;
	reject: (error: Error) => void;
	timer: ReturnType<typeof setTimeout>;
}

const INITIAL_BACKOFF_MS = 500;
const MAX_BACKOFF_MS = 5000;

/**
 * Connexion WebSocket partagée, utilisée uniquement pour ENVOYER des commandes de pilotage.
 * Elle reste ouverte tant qu'au moins un utilisateur l'a « acquise », et se reconnecte avec un backoff.
 * Le serveur ne répond à aucune commande : aucune erreur ne peut être lue ici.
 */
export class ControlSocket {
	private ws: WebSocket | null = null;
	private users = 0;
	private retryTimer: ReturnType<typeof setTimeout> | null = null;
	private backoff = INITIAL_BACKOFF_MS;
	private waiters = new Set<Waiter>();

	constructor(private getUrl: () => string) {}

	get isOpen() {
		return this.ws?.readyState === WebSocket.OPEN;
	}

	/** Octets en attente d'envoi : grandit si le serveur (ou le réseau) ne suit pas. */
	get buffered() {
		return this.ws?.bufferedAmount ?? 0;
	}

	acquire() {
		this.users++;
		this.connect();
	}

	release() {
		this.users = Math.max(0, this.users - 1);
		if (this.users === 0) this.close();
	}

	private connect() {
		if (this.ws || this.users === 0) return;
		let ws: WebSocket;
		try {
			ws = new WebSocket(this.getUrl());
		} catch {
			this.scheduleRetry();
			return;
		}
		this.ws = ws;
		ws.onopen = () => {
			this.backoff = INITIAL_BACKOFF_MS;
			this.waiters.forEach((w) => {
				clearTimeout(w.timer);
				w.resolve();
			});
			this.waiters.clear();
		};
		ws.onclose = () => {
			if (this.ws !== ws) return;
			this.ws = null;
			this.scheduleRetry();
		};
		// `onclose` suit toujours `onerror` : la reconnexion y est gérée.
		ws.onerror = () => {};
	}

	private scheduleRetry() {
		if (this.users === 0 || this.retryTimer) return;
		this.retryTimer = setTimeout(() => {
			this.retryTimer = null;
			this.connect();
		}, this.backoff);
		this.backoff = Math.min(this.backoff * 2, MAX_BACKOFF_MS);
	}

	private close() {
		if (this.retryTimer) clearTimeout(this.retryTimer);
		this.retryTimer = null;
		this.backoff = INITIAL_BACKOFF_MS;
		const ws = this.ws;
		this.ws = null;
		if (ws) {
			ws.onclose = null;
			ws.close();
		}
		this.waiters.forEach((w) => {
			clearTimeout(w.timer);
			w.reject(new Error('Connexion WebSocket fermée.'));
		});
		this.waiters.clear();
	}

	/** Résout dès que la connexion est ouverte, rejette après `timeoutMs`. */
	whenOpen(timeoutMs: number): Promise<void> {
		if (this.isOpen) return Promise.resolve();
		return new Promise((resolve, reject) => {
			const waiter: Waiter = {
				resolve,
				reject,
				timer: setTimeout(() => {
					this.waiters.delete(waiter);
					reject(new Error('Connexion WebSocket indisponible. Vérifie l’URL de l’API et que le serveur est joignable.'));
				}, timeoutMs),
			};
			this.waiters.add(waiter);
		});
	}

	send(message: object): boolean {
		if (!this.ws || !this.isOpen) return false;
		this.ws.send(JSON.stringify(message));
		return true;
	}
}
