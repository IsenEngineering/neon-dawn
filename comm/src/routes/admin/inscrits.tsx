import { createMemo, createSignal, For, Show } from "solid-js"
import { changerEquipe, creerEquipe, equipes, participants, type Campus, type Participant } from "./api"
import { campusLabel, formaterDate, nomEquipe } from "./format"

const Stat = (props: { label: string, valeur: string | number }) => (
	<div class="flex flex-col gap-2 border border-white p-5">
		<p class="text-xs font-bold uppercase text-white/50">{props.label}</p>
		<p class="text-3xl font-bold">{props.valeur}</p>
	</div>
)

const Champ = (props: { label: string, valeur: string | number }) => (
	<div>
		<dt class="text-xs font-bold uppercase text-white/50">{props.label}</dt>
		<dd class="break-all">{props.valeur}</dd>
	</div>
)

export default () => {
	const [recherche, setRecherche] = createSignal("")
	const [selectionId, setSelectionId] = createSignal<string | null>(null)
	const [equipeChoisie, setEquipeChoisie] = createSignal("")
	const [confirmation, setConfirmation] = createSignal<string | null>(null)
	const [nouvelleEquipe, setNouvelleEquipe] = createSignal("")

	const resultats = createMemo(() => {
		const q = recherche().trim().toLowerCase()
		if (!q) return participants()
		return participants().filter(i => `${i.nom} ${i.prenom} ${i.email} ${i.id}`.toLowerCase().includes(q))
	})

	const stats = createMemo(() => {
		const liste = participants()
		const count = (campus: Campus) => liste.filter(i => i.campus === campus).length
		return {
			total: liste.length,
			toulon: count("toulon"),
			marseille: count("marseille"),
			sansEquipe: liste.filter(i => !i.equipe_id).length,
			equipesFormees: equipes().filter(e => liste.some(i => i.equipe_id === e.id)).length,
		}
	})

	const selection = createMemo(() => participants().find(i => i.id === selectionId()))
	const equipeModifiee = createMemo(() => (selection()?.equipe_id ?? "") !== equipeChoisie())

	const choisir = (i: Participant) => {
		setSelectionId(i.id)
		setEquipeChoisie(i.equipe_id ?? "")
		setConfirmation(null)
	}

	const enregistrerEquipe = async () => {
		const i = selection()
		if (!i) return
		const nouvelle = equipeChoisie() || null
		if (await changerEquipe(i.id, nouvelle)) {
			setConfirmation(`Équipe mise à jour : ${nomEquipe(nouvelle)}`)
		}
	}

	const ajouterEquipe = async (e: SubmitEvent) => {
		e.preventDefault()
		const nom = nouvelleEquipe().trim()
		if (!nom) return
		if (await creerEquipe(nom)) setNouvelleEquipe("")
	}

	return <div class="flex flex-col gap-10">
		<section class="grid grid-cols-2 lg:grid-cols-4 gap-4">
			<Stat label="Inscrits" valeur={stats().total} />
			<Stat label="Toulon / Marseille" valeur={`${stats().toulon} / ${stats().marseille}`} />
			<Stat label="Équipes formées" valeur={`${stats().equipesFormees} / ${equipes().length}`} />
			<Stat label="Sans équipe" valeur={stats().sansEquipe} />
		</section>

		<div class="grid lg:grid-cols-12 gap-10 items-start">
			<section class="lg:col-span-8 flex flex-col gap-4 min-w-0">
				<input type="search" placeholder="RECHERCHER (NOM, E-MAIL, ID)"
					class="border-b border-white bg-transparent p-3 outline-none placeholder:text-white/50"
					onInput={e => setRecherche(e.currentTarget.value)} />
				<div class="overflow-x-auto border border-white/30">
					<table class="w-full text-left text-sm">
						<thead class="uppercase text-white/50 border-b border-white/30">
							<tr>
								<th class="p-3 font-bold">Participant</th>
								<th class="p-3 font-bold">Promo</th>
								<th class="p-3 font-bold">Campus</th>
								<th class="p-3 font-bold">Équipe</th>
							</tr>
						</thead>
						<tbody>
							<For each={resultats()} fallback={<tr><td colspan={4} class="p-3 text-white/50">Aucun inscrit trouvé</td></tr>}>
								{i => <tr onClick={() => choisir(i)}
									class={["cursor-pointer border-b border-white/10 hover:bg-white/10 transition-colors",
										selectionId() === i.id ? "bg-violet-600/40" : ""]}>
									<td class="p-3">
										<p class="font-semibold capitalize">{i.prenom} {i.nom}</p>
										<p class="text-white/50 text-xs break-all">{i.id}</p>
									</td>
									<td class="p-3">{i.promotion}</td>
									<td class="p-3">{campusLabel(i.campus)}</td>
									<td class="p-3">{nomEquipe(i.equipe_id)}</td>
								</tr>}
							</For>
						</tbody>
					</table>
				</div>

				<form class="flex gap-3 border-t border-white/30 pt-6" onSubmit={ajouterEquipe}>
					<input type="text" placeholder="NOM DE LA NOUVELLE ÉQUIPE" value={nouvelleEquipe()}
						onInput={e => setNouvelleEquipe(e.currentTarget.value)}
						class="flex-1 min-w-0 border-b border-white bg-transparent p-3 outline-none placeholder:text-white/50" />
					<button type="submit" class="px-5 border border-white bg-white text-black font-semibold hover:bg-black hover:text-white transition">
						Créer l'équipe
					</button>
				</form>
			</section>

			<aside class="lg:col-span-4 border border-white p-6 flex flex-col gap-6">
				<Show when={selection()} fallback={<p class="text-white/60">Sélectionnez un participant pour voir ses détails.</p>}>
					<div class="flex flex-col gap-1">
						<p class="text-violet-500 font-bold text-xs uppercase">Participant</p>
						<p class="text-2xl font-bold capitalize">{selection()!.prenom} {selection()!.nom}</p>
						<p class="text-white/70 break-all">{selection()!.email}</p>
					</div>

					<dl class="grid grid-cols-2 gap-4 text-sm">
						<Champ label="Promotion" valeur={selection()!.promotion || "—"} />
						<Champ label="Campus" valeur={campusLabel(selection()!.campus)} />
						<Champ label="Affinité prog." valeur={selection()!.affinite_programmation > 0 ? `${selection()!.affinite_programmation} / 4` : "N/A"} />
						<Champ label="Règlement" valeur={selection()!.engagement_reglement ? "Accepté" : "Non accepté"} />
						<Champ label="Inscrit le" valeur={formaterDate(selection()!.inscrit_le)} />
						<Champ label="Billet" valeur={selection()!.valide ? `Validé le ${formaterDate(selection()!.billet_valide_le)}` : "Non validé"} />
					</dl>

					<div class="flex flex-col gap-3 border-t border-white/30 pt-6">
						<label for="equipe-admin" class="text-xs font-bold uppercase text-violet-500">Changer d'équipe</label>
						<select id="equipe-admin" class="bg-black border border-white p-2 outline-none"
							onChange={e => setEquipeChoisie(e.currentTarget.value)}>
							<option value="" selected={equipeChoisie() === ""}>Sans équipe</option>
							<For each={equipes()}>
								{e => <option value={e.id} selected={equipeChoisie() === e.id}>{e.nom}</option>}
							</For>
						</select>
						<p class="text-xs text-white/50">
							Le participant ne peut pas changer d'équipe lui-même : seule une modification administrateur est possible.
						</p>
						<button type="button" disabled={!equipeModifiee()} onClick={enregistrerEquipe}
							class="p-3 border border-white bg-white text-black font-semibold transition
							hover:bg-black hover:text-white disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-black">
							Enregistrer l'équipe
						</button>
						<Show when={confirmation()}>
							<p class="text-sm text-emerald-400">{confirmation()}</p>
						</Show>
					</div>
				</Show>
			</aside>
		</div>
	</div>
}
