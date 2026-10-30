import type { Campus } from "./api"
import { equipes } from "./api"

export const campusLabel = (campus: Campus) => (campus === "toulon" ? "Toulon" : "Marseille")

export const nomEquipe = (equipeId: string | null) =>
	equipes().find(e => e.id === equipeId)?.nom ?? "Sans équipe"

export const formaterDate = (secondes: number | null) =>
	secondes ? new Date(secondes * 1000).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—"
