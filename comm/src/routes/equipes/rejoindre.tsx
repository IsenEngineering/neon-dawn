import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import env from "@config"
import ArrowRight from "~/components/icon/ArrowRight"
import { createMemo, createSignal, For, Show } from "solid-js"

interface Equipe {
    id: string
    nom: string
    pin_requis: boolean
}

export default () => {
    const nav = useNavigate()
    const [chargementEquipes, setChargementEquipes] = createSignal(true)
    const [enCours, setEnCours] = createSignal(false)
    const [erreur, setErreur] = createSignal<string | null>(null)
    const [succes, setSucces] = createSignal<string | null>(null)

	const equipes = createMemo(async () => {
		try {
            const reponse = await fetch("/api/equipes")
			if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`)
            return (await reponse.json()) as Equipe[]
        } catch (e) {
            setErreur(`Impossible de charger les équipes (${e})`)
        } finally {
            setChargementEquipes(false)
		}
        return []
    })

    const soumettre = async (e: SubmitEvent) => {
        e.preventDefault()
        if (enCours()) return

        const formulaire = new FormData(e.currentTarget as HTMLFormElement)
        const equipeId = String(formulaire.get("equipe") ?? "")
        const email = String(formulaire.get("email") ?? "").trim()
        const pin = String(formulaire.get("pin") ?? "").trim()
        const nomEquipe = equipes().find(equipe => equipe.id === equipeId)?.nom ?? ""

        setEnCours(true)
        setErreur(null)
        setSucces(null)
        try {
            const reponse = await fetch("/api/equipes/rejoindre", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, equipe_id: equipeId, pin: pin || null }),
            })
            if (reponse.status === 204) {
                setSucces(`Vous avez rejoint l'équipe « ${nomEquipe} ».`)
                return
            }
            if (reponse.status === 400) setErreur("Équipe introuvable, ou PIN invalide (4 chiffres maximum). Actualisez la page si besoin.")
            else if (reponse.status === 401) setErreur("PIN incorrect.")
            else if (reponse.status === 403) setErreur("Les inscriptions aux équipes ne sont pas ouvertes pour le moment.")
            else if (reponse.status === 404) setErreur("Aucune inscription trouvée avec cet e-mail.")
            else if (reponse.status === 422) setErreur("Votre billet doit être validé pour rejoindre une équipe.")
            else if (reponse.status === 409) setErreur("Cette inscription est déjà rattachée à une équipe. Seul un administrateur peut la modifier.")
            else setErreur(`Action impossible (HTTP ${reponse.status})`)
        } catch (e) {
            setErreur(`Action impossible (${e})`)
        } finally {
            setEnCours(false)
        }
    }

    return <main data-animation={location.hash.includes("animation")} class="md:h-screen w-screen grid grid-rows-8 md:grid-rows-5 flex-col pl-5 pr-5 md:pl-20 md:pr-20 bg-black/50 backdrop-blur-xs">
        <div class="flex flex-col md:flex-row justify-center md:justify-between row-span-1 border-b border-white md:pt-10">
            <div class="text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold">NEON-DAWN</div>
            <div class="flex flex-row md:w-fit items-center justify-end gap-2 lg:bg-black/10 hover:bg-black text-white group
				cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
                onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
                Accueil
                <ArrowRight/>
            </div>
        </div>
		<div class="grid md:grid-cols-3 grid-rows-3 row-span-7 md:row-span-4">
			<div class="flex flex-col md:col-span-1 row-span-1 gap-5 md:pt-15 pt-10">
                <div class="text-violet-600 font-black">02 / INSCRIPTION</div>
                <div class="font-bold text-4xl md:text-5xl lg:text-6xl xl:text-7xl">REJOINDRE <br />UNE <br /> ÉQUIPE</div>
                <div class="grid grid-cols-2 w-full md:pt-5 md:text-2xl md:items-center md:justify-center font-semibold">
               		<a href={env.base + "/equipes"}
						class="flex items-center justify-center col-span-1 p-5 border transition-colors
						border-white text-white bg-black/50 hover:bg-white/70 hover:text-black">Créer</a>
					<a href={env.base + "/equipes/rejoindre"}
						class="flex items-center justify-center col-span-1 p-5 border
						border-white  bg-white text-black">Rejoindre</a>
                </div>
                <div class="text-white/70">Choisissez votre équipe, indiquez l'e-mail de votre inscription et le PIN si votre capitaine en a défini un.</div>
                <div class="border border-violet-500 p-4 text-sm text-white/80">
                    <p class="font-semibold text-violet-400 uppercase">Règle d'équipe</p>
                    <p>Vous ne pouvez être rattaché qu'à une seule équipe. Une fois inscrit, vous ne pouvez plus en changer ni la quitter : seul un administrateur peut vous désinscrire.</p>
                </div>
            </div>
			<div class="md:col-span-2 items-center row-span-2 pt-20 md:pl-40 md:pt-15 md:pr-15">
				<form class="flex flex-col gap-10 md:text-xl" onSubmit={soumettre}>
					<label class="flex w-full flex-col gap-5">
                        <div class="font-semibold">NOM DE L'ÉQUIPE</div>
						<select name="equipe" required disabled={chargementEquipes() || equipes().length === 0}
							class="border-b border-white bg-black text-white p-3 outline-none disabled:opacity-50">
							<option value="">{chargementEquipes() ? "Chargement..." : "Sélectionnez une équipe"}</option>
							<For each={equipes()}>
								{(equipe) => <option value={equipe.id}>{equipe.nom}{equipe.pin_requis ? " (PIN requis)" : ""}</option>}
							</For>
						</select>
                    </label>
                    <label class="flex w-full flex-col gap-5">
                        <div class="font-semibold">E-MAIL D'INSCRIPTION</div>
						<input name="email" type="email" placeholder="EX. prenom.nom@isen.yncrea.fr" autocomplete="email" required
							class="border-b text-white placeholder:text-white/50 p-3 outline-none" />
                    </label>
                    <label class="flex w-full flex-col gap-5">
                        <div class="font-semibold">PIN (SI L'ÉQUIPE EN A UN)</div>
						<input name="pin" type="text" inputmode="numeric" pattern="[0-9]{0,4}" maxlength="4" placeholder="EX. 1234"
							class="border-b text-white placeholder:text-white/50 p-3 outline-none" />
                    </label>
                    <Show when={erreur()}>
                        <p class="text-rose-400 text-sm">{erreur()}</p>
                    </Show>
                    <Show when={succes()}>
                        <p class="text-emerald-400 text-sm">{succes()}</p>
                    </Show>
                    <button type="submit" disabled={enCours()} class="flex font-semibold items-center justify-between pl-10 pr-10 p-5 border border-white bg-white text-black transition hover:bg-black hover:text-white disabled:opacity-50">REJOINDRE LA MISSION<ArrowRight/></button>
                </form>
            </div>
        </div>
    </main>
}
