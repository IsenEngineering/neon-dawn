export default class NeonDawnError extends Error {
	constructor(
		/** Code HTTP renvoyé par le serveur. */
		public readonly status: number,
		/** Message du serveur (texte brut, en français). */
		message: string,
	) {
		super(message);
		this.name = "NeonDawnError";
	}

	/** Token d'équipe inconnu (401). */
	get isInvalidTeam() {
		return this.status === 401;
	}
	/** Satellite introuvable (404). */
	get isNotFound() {
		return this.status === 404;
	}
	/** Nom déjà pris (400 à la création, 409 au renommage). */
	get isNameTaken() {
		return this.status === 409 || /déjà ce nom/.test(this.message);
	}
	/** Équipe pleine (10 satellites max). */
	get isTeamFull() {
		return /limite de 10/.test(this.message);
	}
}
