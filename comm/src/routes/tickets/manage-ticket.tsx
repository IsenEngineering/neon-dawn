import { useParams } from "@solidjs/router"
import { createSignal, onSettled, Show } from "solid-js"
import type { Inscription } from "../admin/api"
import { campusLabel, formaterDate } from "../admin/format"
import Ticket from "~/components/Ticket"

const DATE_EVENEMENT = new Date(2026, 11, 3, 14, 0)

export default () => {
	const params = useParams()
	const [billet, setBillet] = createSignal<Inscription | null>(null)
	const [erreur, setErreur] = createSignal<string | null>(null)
	const [enCours, setEnCours] = createSignal(false)

	const charger = async () => {
		try {
			const reponse = await fetch(`/api/ticket/${params.id}`)
			if (reponse.status === 404) throw new Error("Ticket introuvable")
			if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`)
			setBillet(await reponse.json())
		} catch (e) {
			setErreur(`Impossible de charger le billet (${e})`)
		}
	}

	onSettled(() => {
		charger()
	})

	const basculerValidation = async () => {
		if (enCours()) return
		setEnCours(true)
		setErreur(null)
		try {
			const reponse = await fetch(`/api/manage/${params.id}/validate`, { method: "POST" })
			if (reponse.status === 401) {
				setErreur("Connexion Google requise pour valider un billet.")
				return
			}
			if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`)
			setBillet(await reponse.json())
		} catch (e) {
			setErreur(`Action impossible (${e})`)
		} finally {
			setEnCours(false)
		}
	}

	return <main class="min-h-dvh w-dvw bg-black/80 backdrop-blur-xs text-white px-5 md:px-20 py-10 overflow-y-auto">
		<header class="flex flex-col gap-1 border-b border-white pb-6">
			<p class="text-violet-500 font-black text-sm">CONTRÔLE D'ENTRÉE</p>
			<h1 class="text-5xl md:text-6xl font-bold">NEON-DAWN</h1>
		</header>

		<Show when={erreur()}>
			<p class="mt-6 text-sm border border-rose-500 text-rose-400 px-3 py-2">{erreur()}</p>
		</Show>

		<Show when={billet()}>
			<section class="mt-10 grid lg:grid-cols-12 gap-10 items-start">
				<div class="lg:col-span-5 flex flex-col gap-6">
					<div class={["flex flex-col gap-3 p-4 border",
						billet()!.valide ? "border-emerald-400 text-emerald-400" : "border-violet-500 text-violet-400"]}>
						<p class="font-black uppercase">
							{billet()!.valide ? "Billet validé" : "Billet en attente de validation"}
						</p>
						<p class="text-xs text-white/70">
							{billet()!.valide ? `Validé le ${formaterDate(billet()!.billet_valide_le)}` : `Campus ${campusLabel(billet()!.campus)}`}
						</p>
						<button type="button" disabled={enCours()} onClick={basculerValidation}
							class={["p-3 border font-semibold transition disabled:opacity-50",
								billet()!.valide
									? "border-rose-500 text-rose-400 hover:bg-rose-500 hover:text-white"
									: "border-white bg-white text-black hover:bg-black hover:text-white"]}>
							{billet()!.valide ? "Annuler la validation" : "Valider l'entrée"}
						</button>
					</div>

					<Ticket
						evenement="Neon-Dawn"
						id={params.id ?? "inconnu"}
						date={DATE_EVENEMENT}
						lieu="LOUNGE"
						nom={billet()!.nom}
						prenom={billet()!.prenom}
						promotion={billet()!.promotion}
						affinite_prog={billet()!.affinite_programmation} />
				</div>
			</section>
		</Show>
	</main>
}
