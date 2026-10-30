import { createSignal } from "solid-js"

export type Campus = "toulon" | "marseille"

export interface Equipe {
	id: string
	nom: string
}

// Miroir de `Inscription` côté backend (comm-back/src/inscriptions/mod.rs).
// Les dates sont des secondes UNIX.
export interface Inscription {
	email: string
	nom: string
	prenom: string
	promotion: string
	campus: Campus
	affinite_programmation: number
	engagement_reglement: boolean
	valide: boolean
	equipe_id: string | null
	inscrit_le: number | null
	billet_valide_le: number | null
}

// L'identifiant du participant est le token de son inscription.
export interface Participant extends Inscription {
	id: string
}

// Miroir de `Parametres` côté backend (comm-back/src/inscriptions/mod.rs).
export interface Parametres {
	inscriptions: boolean
	creation_equipes: boolean
	endpoint_equipes: boolean
}

export const [participants, setParticipants] = createSignal<Participant[]>([])
export const [equipes, setEquipes] = createSignal<Equipe[]>([])
export const [parametres, setParametres] = createSignal<Parametres | null>(null)
export const [erreur, setErreur] = createSignal<string | null>(null)

const appel = async <T = unknown>(chemin: string, methode = "GET", corps?: unknown): Promise<T> => {
	const options: RequestInit = { method: methode }
	if (corps !== undefined) {
		options.headers = { "Content-Type": "application/json" }
		options.body = JSON.stringify(corps)
	}
	const reponse = await fetch(`/api/admin${chemin}`, options)
	if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`)
	return (reponse.status === 204 ? undefined : await reponse.json()) as T
}

export const charger = async () => {
	try {
		const [inscrits, liste, params] = await Promise.all([
			appel<Record<string, Inscription>>("/inscrits"),
			appel<Equipe[]>("/equipes"),
			appel<Parametres>("/parametres"),
		])
		setParticipants(Object.entries(inscrits).map(([id, i]) => ({ ...i, id })))
		setEquipes(liste)
		setParametres(params)
		setErreur(null)
	} catch (e) {
		setErreur(`Impossible de charger les données (${e})`)
	}
}

const mutation = async (action: () => Promise<unknown>) => {
	try {
		await action()
		await charger()
		return true
	} catch (e) {
		setErreur(`Action impossible (${e})`)
		return false
	}
}

export const changerEquipe = (id: string, equipeId: string | null) =>
	mutation(() => appel(`/inscrits/${id}/equipe`, "PUT", { equipe_id: equipeId }))

export const definirBilletValide = (id: string, valide: boolean) =>
	mutation(() => appel(`/inscrits/${id}/valide`, "PUT", { valide }))

export const creerEquipe = (nom: string) =>
	mutation(() => appel("/equipes", "POST", { nom }))

// Indices des défis complétés par une équipe. Pas de `mutation` : la vue défis se recharge seule.
export const lireDefis = (equipeId: string) => appel<number[]>(`/equipes/${equipeId}/defis`)

export const definirDefi = (equipeId: string, defi: number, coche: boolean) =>
	appel(`/equipes/${equipeId}/defis/${defi}`, "PUT", { coche })

export const basculerParametre = async (cle: keyof Parametres) => {
	const actuels = parametres()
	if (!actuels) return false
	return mutation(() => appel("/parametres", "PUT", { ...actuels, [cle]: !actuels[cle] }))
}
