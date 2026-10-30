import { createMemo, createSignal, For, Show } from "solid-js"
import { definirDefi, equipes, lireDefis } from "./api"

const NOMBRE_DEFIS = 64

const DEFIS = Array.from({ length: NOMBRE_DEFIS }, (_, i) => i)

export default () => {
	const [equipeId, setEquipeId] = createSignal("")
	const [coches, setCoches] = createSignal<number[]>([])
	const [chargement, setChargement] = createSignal(false)
	const [erreur, setErreur] = createSignal<string | null>(null)

	const equipe = createMemo(() => equipes().find(e => e.id === equipeId()))

	const charger = async (id: string) => {
		setChargement(true)
		try {
			const liste = await lireDefis(id)
			// ignore la réponse si une autre équipe a été sélectionnée entre-temps
			if (equipeId() === id) setCoches(liste)
			setErreur(null)
		} catch (e) {
			setErreur(`Impossible de charger les défis (${e})`)
		} finally {
			setChargement(false)
		}
	}

	const choisir = (e: Event) => {
		const id = (e.currentTarget as HTMLSelectElement).value
		setEquipeId(id)
		setCoches([])
		if (id) charger(id)
	}

	const basculer = async (defi: number) => {
		const id = equipeId()
		if (!id) return
		try {
			await definirDefi(id, defi, !coches().includes(defi))
			setErreur(null)
		} catch (e) {
			setErreur(`Action impossible (${e})`)
			return
		}
		await charger(id)
	}

	return <div class="flex flex-col gap-10">
		<section class="grid md:grid-cols-12 gap-6 items-end">
			<div class="md:col-span-5 flex flex-col gap-3">
				<label for="equipe-defis" class="text-xs font-bold uppercase text-violet-500">Équipe</label>
				<select id="equipe-defis" class="bg-black border border-white p-3 outline-none" onChange={choisir}>
					<option value="">Sélectionnez une équipe</option>
					<For each={equipes()}>
						{e => <option value={e.id} selected={equipeId() === e.id}>{e.nom}</option>}
					</For>
				</select>
			</div>
			<Show when={equipe()}>
				<p class="md:col-span-7 text-2xl font-bold">
					{coches().length} / {NOMBRE_DEFIS} <span class="text-sm text-white/50">défis complétés</span>
				</p>
			</Show>
		</section>

		<Show when={erreur()}>
			<p class="text-sm border border-rose-500 text-rose-400 px-3 py-2">{erreur()}</p>
		</Show>

		<Show when={equipe()} fallback={<p class="text-white/60">Sélectionnez une équipe pour gérer ses défis.</p>}>
			<section class="flex flex-col gap-4">
				<p class="text-white/70 text-sm">
					Cliquez sur un défi pour le cocher ou le décocher pour <span class="font-semibold">{equipe()!.nom}</span>.
					{chargement() && " Chargement…"}
				</p>
				<div class="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-16 gap-2">
					<For each={DEFIS}>
						{defi => {
							const coche = () => coches().includes(defi)
							return <button type="button" aria-pressed={coche() ? "true" : "false"}
								onClick={() => basculer(defi)}
								class={["p-3 border text-sm font-semibold transition-colors",
									coche()
										? "bg-emerald-400 text-black border-emerald-400 hover:bg-emerald-300"
										: "border-white/40 hover:bg-white/10"]}>
								{defi}
							</button>
						}}
					</For>
				</div>
			</section>
		</Show>
	</div>
}
