import type NeonDawn from "./client";
import { toRgb } from "./colors";
import type { ColorInput, Vector3, LaserResult } from "./types";

/**
 * Représente un de vos satellites. Obtenu via `nd.create()`, `nd.satellite()`
 * ou `nd.list()`. Le nom est mis à jour automatiquement après un `rename()`.
 */
export default class Satellite {
	constructor(
		private readonly client: NeonDawn,
		public name: string,
	) {}

	/** Déplace le satellite à la position donnée. */
	setPosition(position: Vector3): Promise<void> {
		return this.set(position, undefined);
	}

	/** Oriente le satellite (radians). */
	setRotation(rotation: Vector3): Promise<void> {
		return this.set(undefined, rotation);
	}

	/** Position et/ou rotation en une commande WebSocket. */
	set(position?: Vector3, rotation?: Vector3): Promise<void> {
		return this.client.send({
			action: "controller",
			name: this.name,
			data: { position, rotation },
		});
	}

	/** Change la couleur. Accepte `[r,g,b]`, `"#ff0000"`, `0xff0000`... */
	setColor(color: ColorInput): Promise<void> {
		return this.client.request("PATCH", `/${this.name}/customize`, {
			color: toRgb(color),
		});
	}

	/** Renomme le satellite. */
	async setName(newName: string): Promise<void> {
		await this.client.request("PATCH", `/${this.name}/customize`, {
			name: newName,
		});
		this.name = newName;
	}

	/** Fait pulser la LED du satellite. */
	ping(): Promise<void> {
		return this.client.request("GET", `/${this.name}/ping`);
	}

	/**
	 * Tire un laser droit devant. Renvoie ce qui a été touché, avec une réponse textuelle
	 * de la cible (`message`). Le `message` optionnel est transmis au serveur.
	 */
	fire(message?: string): Promise<LaserResult> {
		return this.client.request("POST", `/${this.name}/laser`, message !== undefined ? { message } : undefined);
	}

	/** Supprime définitivement le satellite. */
	delete(): Promise<void> {
		return this.client.request("DELETE", `/${this.name}`);
	}
}
