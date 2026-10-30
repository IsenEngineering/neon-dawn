import { createSignal, For, onSettled, Show } from "solid-js"
import { basculerParametre, charger, erreur, parametres, type Parametres } from "./api"
import Defis from "./defis"
import Inscrits from "./inscrits"
import Validation from "./validation"

type Onglet = "pilotage" | "inscrits" | "validation" | "defis"

const ONGLETS: { id: Onglet, label: string }[] = [
	{ id: "pilotage", label: "Pilotage" },
	{ id: "inscrits", label: "Inscrits" },
	{ id: "validation", label: "Validation" },
	{ id: "defis", label: "Défis" },
]

const INTERRUPTEURS: { cle: keyof Parametres, titre: string, description: string, libelleActif: string, libelleInactif: string }[] = [
	{
		cle: "inscriptions",
		titre: "Inscriptions",
		description: "Permet aux participants de s'inscrire et d'obtenir leur billet.",
		libelleActif: "Inscriptions ouvertes",
		libelleInactif: "Inscriptions fermées",
	},
	{
		cle: "creation_equipes",
		titre: "Création d'équipes",
		description: "Permet de créer de nouvelles équipes depuis le site.",
		libelleActif: "Création ouverte",
		libelleInactif: "Création fermée",
	},
	{
		cle: "endpoint_equipes",
		titre: "Endpoint équipes",
		description: "Active l'endpoint des équipes et démarre le hackathon.",
		libelleActif: "Hackathon démarré",
		libelleInactif: "Hackathon non démarré",
	},
]

export default () => {
	const [onglet, setOnglet] = createSignal<Onglet>("pilotage")

	onSettled(() => {
		charger()
	})

	return <main class="min-h-dvh w-dvw bg-black/80 backdrop-blur-xs text-white px-5 md:px-20 py-10 overflow-y-auto">
		<header class="flex flex-col gap-1 border-b border-white pb-6">
			<p class="text-violet-500 font-black text-sm">ADMINISTRATION</p>
			<h1 class="text-5xl md:text-6xl font-bold">NEON-DAWN</h1>
		</header>

		<Show when={erreur()}>
			<p class="mt-6 text-sm border border-rose-500 text-rose-400 px-3 py-2">{erreur()}</p>
		</Show>

		<nav class="flex flex-wrap gap-2 py-6">
			<For each={ONGLETS}>
				{o => <button type="button" onClick={() => setOnglet(o.id)}
					class={["px-5 py-2 border font-semibold uppercase transition-colors",
						onglet() === o.id ? "bg-white text-black border-white" : "border-white/40 hover:bg-white/10"]}>
					{o.label}
				</button>}
			</For>
		</nav>

		<Show when={onglet() === "pilotage"}>
			<Show when={parametres()} fallback={<p class="text-white/60">Chargement des paramètres…</p>}>
				<section class="grid md:grid-cols-3 gap-4">
					<For each={INTERRUPTEURS}>
						{it => {
							const actif = () => parametres()![it.cle]
							return <div class="flex flex-col justify-between gap-6 border border-white p-6">
								<div class="flex flex-col gap-3">
									<p class="text-violet-500 font-bold text-xs uppercase">{it.titre}</p>
									<p class="flex items-center gap-3 text-2xl font-bold">
										<span class={["w-3 h-3 rounded-full", actif() ? "bg-emerald-400" : "bg-rose-500"]} />
										{actif() ? it.libelleActif : it.libelleInactif}
									</p>
									<p class="text-white/70 text-sm">{it.description}</p>
								</div>
								<button type="button" role="switch"
									aria-checked={actif() ? "true" : "false"}
									onClick={() => { basculerParametre(it.cle) }}
									class={["p-3 border font-semibold transition-colors",
										actif()
											? "border-rose-500 text-rose-400 hover:bg-rose-500 hover:text-white"
											: "border-white bg-white text-black hover:bg-black hover:text-white"]}>
									{actif() ? "Désactiver" : "Activer"}
								</button>
							</div>
						}}
					</For>
				</section>
			</Show>
		</Show>

		<Show when={onglet() === "inscrits"}>
			<Inscrits />
		</Show>

		<Show when={onglet() === "validation"}>
			<Validation />
		</Show>

		<Show when={onglet() === "defis"}>
			<Defis />
		</Show>
	</main>
}
