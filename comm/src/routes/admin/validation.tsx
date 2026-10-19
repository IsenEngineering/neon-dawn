import { createMemo, createSignal, For, Show } from "solid-js"
import Ticket from "~/components/Ticket"
import { campusLabel, definirBilletValide, formaterDate, inscrits, type Inscrit } from "./mock"

type Filtre = "tous" | "attente" | "valides"

const DATE_EVENEMENT = new Date(2026, 4, 11, 14, 0)

const FILTRES: { id: Filtre, label: string }[] = [
	{ id: "tous", label: "Tous" },
	{ id: "attente", label: "En attente" },
	{ id: "valides", label: "Validés" },
]

export default () => {
	const [saisie, setSaisie] = createSignal("")
	const [erreur, setErreur] = createSignal<string | null>(null)
	const [billetId, setBilletId] = createSignal<string | null>(null)
	const [filtre, setFiltre] = createSignal<Filtre>("tous")

	const billet = createMemo(() => inscrits().find(i => i.id === billetId()))
	const nbValides = createMemo(() => inscrits().filter(i => i.billet_valide).length)
	const pourcentage = createMemo(() => {
		const total = inscrits().length
		return total ? Math.round((nbValides() / total) * 100) : 0
	})
	const listeFiltree = createMemo(() => {
		switch (filtre()) {
			case "attente": return inscrits().filter(i => !i.billet_valide)
			case "valides": return inscrits().filter(i => i.billet_valide)
			default: return inscrits()
		}
	})

	const rechercher = (e: SubmitEvent) => {
		e.preventDefault()
		const q = saisie().trim().toLowerCase()
		const trouve = inscrits().find(i => i.id.toLowerCase() === q || i.email === q)
		if (!trouve) {
			setBilletId(null)
			setErreur(`Aucun billet ne correspond à « ${saisie().trim()} »`)
			return
		}
		setErreur(null)
		setBilletId(trouve.id)
	}

	const afficher = (i: Inscrit) => {
		setErreur(null)
		setBilletId(i.id)
	}

	const basculerValidation = (i: Inscrit) => definirBilletValide(i.id, !i.billet_valide)

	return <div class="grid lg:grid-cols-12 gap-10 items-start">
		<section class="lg:col-span-5 flex flex-col gap-6">
			<div class="flex flex-col gap-1">
				<p class="text-violet-500 font-bold text-xs uppercase">Billet unique</p>
				<p class="text-white/70 text-sm">Saisissez l'ID du billet ou l'e-mail du participant pour l'afficher et le valider à l'entrée.</p>
			</div>
			<form class="flex gap-3" onSubmit={rechercher}>
				<input type="text" placeholder="NDW-0001 OU E-MAIL" value={saisie()}
					onInput={e => setSaisie(e.currentTarget.value)}
					class="flex-1 min-w-0 border-b border-white bg-transparent p-3 outline-none placeholder:text-white/50" />
				<button type="submit" class="px-5 border border-white bg-white text-black font-semibold hover:bg-black hover:text-white transition">
					Rechercher
				</button>
			</form>
			<Show when={erreur()}>
				<p class="text-sm text-rose-400">{erreur()}</p>
			</Show>

			<Show when={billet()}>
				<div class={["flex flex-col gap-3 p-4 border",
					billet()!.billet_valide ? "border-emerald-400 text-emerald-400" : "border-violet-500 text-violet-400"]}>
					<p class="font-black uppercase">
						{billet()!.billet_valide ? "Billet validé" : "Billet en attente de validation"}
					</p>
					<p class="text-xs text-white/70">
						{billet()!.billet_valide ? `Validé le ${formaterDate(billet()!.billet_valide_le)}` : `Campus ${campusLabel(billet()!.campus)}`}
					</p>
					<button type="button" onClick={() => basculerValidation(billet()!)}
						class={["p-3 border font-semibold transition",
							billet()!.billet_valide
								? "border-rose-500 text-rose-400 hover:bg-rose-500 hover:text-white"
								: "border-white bg-white text-black hover:bg-black hover:text-white"]}>
						{billet()!.billet_valide ? "Annuler la validation" : "Valider l'entrée"}
					</button>
				</div>

				<Ticket
					evenement="Neon-Dawn"
					id={billet()!.id}
					date={DATE_EVENEMENT}
					lieu="SUD"
					nom={billet()!.nom}
					prenom={billet()!.prenom}
					promotion={billet()!.promotion}
					affinite_prog={billet()!.affinite_programmation} />
			</Show>
		</section>

		<section class="lg:col-span-7 flex flex-col gap-6 min-w-0">
			<div class="flex flex-col gap-3">
				<div class="flex justify-between items-end">
					<p class="text-violet-500 font-bold text-xs uppercase">Vue globale</p>
					<p class="text-2xl font-bold">{nbValides()} / {inscrits().length} <span class="text-sm text-white/50">validés</span></p>
				</div>
				<div class="h-3 border border-white">
					<div class="h-full bg-emerald-400 transition-[width] duration-500" style={{ width: `${pourcentage()}%` }} />
				</div>
			</div>

			<div class="flex gap-2">
				<For each={FILTRES}>
					{f => <button type="button" onClick={() => setFiltre(f.id)}
						class={["px-3 py-1.5 border text-sm transition-colors",
							filtre() === f.id ? "bg-white text-black border-white" : "border-white/30 hover:bg-white/10"]}>
						{f.label}
					</button>}
				</For>
			</div>

			<div class="overflow-x-auto border border-white/30">
				<table class="w-full text-left text-sm">
					<thead class="uppercase text-white/50 border-b border-white/30">
						<tr>
							<th class="p-3 font-bold">Participant</th>
							<th class="p-3 font-bold">Statut</th>
							<th class="p-3 font-bold">Validé le</th>
							<th class="p-3 font-bold"><span class="sr-only">Action</span></th>
						</tr>
					</thead>
					<tbody>
						<For each={listeFiltree()} fallback={<tr><td colSpan={4} class="p-3 text-white/50">Aucun billet dans cette catégorie</td></tr>}>
							{i => <tr onClick={() => afficher(i)}
								class={["cursor-pointer border-b border-white/10 hover:bg-white/10 transition-colors",
									billetId() === i.id ? "bg-violet-600/40" : ""]}>
								<td class="p-3">
									<p class="font-semibold capitalize">{i.prenom} {i.nom}</p>
									<p class="text-white/50 text-xs">{i.id}</p>
								</td>
								<td class="p-3">
									<span class={["inline-flex items-center gap-2 text-xs font-bold uppercase",
										i.billet_valide ? "text-emerald-400" : "text-white/50"]}>
										<span class={["w-2 h-2 rounded-full", i.billet_valide ? "bg-emerald-400" : "bg-white/30"]} />
										{i.billet_valide ? "Validé" : "En attente"}
									</span>
								</td>
								<td class="p-3 text-white/70">{formaterDate(i.billet_valide_le)}</td>
								<td class="p-3 text-right">
									<button type="button" onClick={e => { e.stopPropagation(); basculerValidation(i) }}
										class={["px-3 py-1.5 border text-xs font-semibold transition-colors whitespace-nowrap",
											i.billet_valide
												? "border-rose-500 text-rose-400 hover:bg-rose-500 hover:text-white"
												: "border-white bg-white text-black hover:bg-black hover:text-white"]}>
										{i.billet_valide ? "Annuler" : "Valider"}
									</button>
								</td>
							</tr>}
						</For>
					</tbody>
				</table>
			</div>
		</section>
	</div>
}
