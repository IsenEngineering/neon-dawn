import { createSignal } from "solid-js"

// Données factices : la section admin n'est pas encore branchée au backend.
// L'état vit en mémoire et se réinitialise au rechargement de la page.

export type Campus = "toulon" | "marseille"

export interface Equipe {
	id: string
	nom: string
}

export interface Inscrit {
	id: string
	nom: string
	prenom: string
	email: string
	promotion: string
	campus: Campus
	affinite_programmation: number
	engagement_reglement: boolean
	inscrit_le: string
	equipe_id: string | null
	billet_valide: boolean
	billet_valide_le: string | null
}

export interface Parametres {
	inscriptions: boolean
	creation_equipes: boolean
	endpoint_equipes: boolean
}

export const equipes: Equipe[] = [
	{ id: "e1", nom: "Les Pionniers" },
	{ id: "e2", nom: "Orbital Zero" },
	{ id: "e3", nom: "Nébuleuse" },
	{ id: "e4", nom: "Gravité Douce" },
]

type LigneMock = [nom: string, prenom: string, promotion: string, campus: Campus, affinite: number, equipe: string | null, valide: boolean]

const LIGNES_MOCK: LigneMock[] = [
	["Trounoir", "Justin", "CIN1", "toulon", 4, "e1", true],
	["Lambert", "Camille", "CIN1", "marseille", 3, "e1", true],
	["Moreau", "Hugo", "CIN2", "toulon", 2, "e2", false],
	["Lefevre", "Ines", "CIN2", "toulon", 4, "e2", true],
	["Bernard", "Theo", "CIN3", "marseille", 1, "e3", false],
	["Petit", "Lea", "CIN1", "toulon", 3, "e3", false],
	["Roux", "Nathan", "CIN2", "marseille", 4, null, false],
	["Garcia", "Manon", "CIN3", "toulon", 2, "e4", true],
	["Faure", "Louis", "CIN1", "marseille", 3, null, false],
	["Girard", "Chloe", "CIN2", "toulon", 1, "e1", false],
	["Mercier", "Enzo", "CIN3", "toulon", 4, "e4", false],
	["Blanc", "Jade", "CIN1", "marseille", 2, null, true],
	["Henry", "Arthur", "CIN2", "toulon", 3, "e2", false],
	["Renard", "Sarah", "CIN3", "marseille", 4, "e3", true],
	["Chevalier", "Noah", "CIN1", "toulon", 2, null, false],
	["Dupuis", "Lucas", "CIN2", "marseille", 1, "e4", false],
]

const depuisLigne = ([nom, prenom, promotion, campus, affinite, equipe, valide]: LigneMock, index: number): Inscrit => ({
	id: `NDW-${String(index + 1).padStart(4, "0")}`,
	nom,
	prenom,
	email: `${prenom}.${nom}@isen.yncrea.fr`.toLowerCase(),
	promotion,
	campus,
	affinite_programmation: affinite,
	engagement_reglement: true,
	inscrit_le: new Date(Date.UTC(2026, 3, 1 + index)).toISOString(),
	equipe_id: equipe,
	billet_valide: valide,
	billet_valide_le: valide ? new Date(Date.UTC(2026, 4, 11, 13, index)).toISOString() : null,
})

export const [inscrits, setInscrits] = createSignal<Inscrit[]>(LIGNES_MOCK.map(depuisLigne))

const mettreAJour = (id: string, changements: Partial<Inscrit>) =>
	setInscrits(liste => liste.map(i => (i.id === id ? { ...i, ...changements } : i)))

export const changerEquipe = (id: string, equipeId: string | null) =>
	mettreAJour(id, { equipe_id: equipeId })

export const definirBilletValide = (id: string, valide: boolean) =>
	mettreAJour(id, { billet_valide: valide, billet_valide_le: valide ? new Date().toISOString() : null })

export const [parametres, setParametres] = createSignal<Parametres>({
	inscriptions: true,
	creation_equipes: true,
	endpoint_equipes: false,
})

export const basculer = (cle: keyof Parametres) =>
	setParametres(p => ({ ...p, [cle]: !p[cle] }))

export const campusLabel = (campus: Campus) => (campus === "toulon" ? "Toulon" : "Marseille")

export const nomEquipe = (equipeId: string | null) =>
	equipes.find(e => e.id === equipeId)?.nom ?? "Sans équipe"

export const formaterDate = (iso: string | null) =>
	iso ? new Date(iso).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—"
