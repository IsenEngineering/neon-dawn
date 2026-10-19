import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import Arrow from "~/components/icon/Arrow"
import { createMemo, createSignal, createStore, lazy, Show } from "solid-js"
import env from "@config"
import EnteteInscription from "~/components/inscription/entete-inscription"
const Satellite = lazy(() => import("~/components/satellite"))

export default () => {
	const nav = useNavigate()
	const [loading, setLoading] = createSignal(false)
	const [erreur, setErreur] = createSignal<string | null>(null)
	const [data, setData] = createStore({
		email: "",
		nom: "",
		prenom: "",
		promotion: "",
		campus: 'toulon' as 'toulon' | 'marseille',
		affinite_prog: 0 as 0 | 1 | 2 | 3 | 4,
		droit_image: true,
		engagement_reglement: false,
		naissance: null as Date | null
	})
	const erreurs = createMemo(() => {
		const email = data.email.includes('@') && data.email.includes('.') && data.email.length > 4
		const nom = data.nom.length >= 3
		const prenom = data.prenom.length >= 3
		const campus = data.campus === "toulon" || data.campus === "marseille"
		const naissance = data.naissance instanceof Date && data.naissance.getFullYear() <= 2010
		const affinite = data.affinite_prog > 0 && data.affinite_prog < 5

		return {
			email,
			nom,
			prenom,
			campus,
			affinite,
			naissance,
			all: email && nom && prenom && data.engagement_reglement && naissance
		}
	})

	const inscription = async () => {
		if (!erreurs().all) return

		setLoading(true)
		const response = await fetch("/api/register", {
			method: "POST",
			headers: {
				"Content-Type": "application/json"
			},
			body: JSON.stringify({
				email: data.email,
			    nom: data.nom,
			    prenom: data.prenom,
			    promotion: data.promotion,
			    campus: data.campus,
			    affinite_programmation: data.affinite_prog,
			    droit_image: data.droit_image,
				engagement_reglement: data.engagement_reglement,
				naissance: Math.floor(data.naissance!.getTime() / 1000),
			    valide: false,
			})
		})

		const payload = await response.text()
		setLoading(false)
		if (response.status != 201) {
			console.error(response.status, response.statusText, payload)
			setErreur(response.status + ' ' + payload)
		} else nav("/ticket/" + payload);

	}

	return <main data-animation={location.hash.includes("animation")}
		class="min-h-dvh h-auto w-dvw py-8 z-20 overflow-y-auto relative bg-white text-black
		px-4 flex justify-center items-center">
		<div class="absolute top-4 left-4 flex flex-row items-center gap-2 px-4 py-2 bg-black lg:bg-black/10 hover:bg-black text-white group
			cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
			onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
			<Arrow/>
			Accueil
		</div>
		<div class="absolute top-4 right-4 px-4 py-4 select-none pointer-events-none -z-10 text-ie
			text-xl xl:text-4xl 2xl:text-5xl leading-5 font-black">
			ISENENGINEERING
		</div>

		<Show when={!loading()} fallback={<div class="absolute top-0 left-0 w-full h-full flex items-center justify-center">
			<div class="w-24 h-24 animate-spin" style="animation-duration: 2s">
				<Satellite/>
			</div>
		</div>}>
			<section class="mt-12 mb-24 max-w-xl h-auto mx-auto space-y-4 backdrop-blur-xs">
				<EnteteInscription />

				<div class="flex flex-row flex-wrap gap-4">
					<label class="space-y-2">
						<p class="uppercase font-medium text-sm  text-black/25">
							Email<sup class="text-ocean">*</sup>
						</p>
						<input type="email" class="border-b-2 border-black/25 outline-none px-2 py-1
						focus:border-ocean transition-colors focus:data-erreur:border-rose-500" data-erreur={!erreurs().email}
						onInput={e => setData(data => ({ ...data, email: e.target.value }))}
						placeholder="justin.trounoir@isen.yncrea.fr" autocomplete="email"/>
					</label>
					<label class="space-y-2" data-erreur={erreurs().nom}>
						<p class="uppercase font-medium text-sm  text-black/25">
							Nom<sup class="text-ocean">*</sup>
						</p>
						<input type="text" class="border-b-2 border-black/25 outline-none px-2 py-1
						focus:border-ocean transition-colors focus:data-erreur:border-rose-500" data-erreur={!erreurs().nom}
						onInput={e => setData(data => ({ ...data, nom: e.target.value }))}
						placeholder="Trounoir" autocomplete="family-name" />
					</label>
					<label class="space-y-2" data-erreur={erreurs().prenom}>
						<p class="uppercase font-medium text-sm  text-black/25">
							Prénom<sup class="text-ocean">*</sup>
						</p>
						<input type="text" class="border-b-2 border-black/25 outline-none px-2 py-1
						focus:border-ocean transition-colors focus:data-erreur:border-rose-500" data-erreur={!erreurs().prenom}
						onInput={e => setData(data => ({ ...data, prenom: e.target.value }))}
						placeholder="Justin" autocomplete="given-name" />
					</label>
					<label class="space-y-2">
						<p class="uppercase font-medium text-sm  text-black/25">
							Promotion
						</p>
						<input type="text" class="border-b-2 border-black/25 outline-none px-2 py-1
						focus:border-ocean transition-colors"
						onInput={e => setData(data => ({ ...data, promotion: e.target.value }))}
						placeholder="CIN1"/>
					</label>
					<label class="space-y-2">
						<p class="uppercase font-medium text-sm  text-black/25">
							Campus<sup class="text-ocean">*</sup>
						</p>
						<div class="flex flex-row gap-1 select-none">
							<div class={["px-3 py-1.5 border transition-colors",
								data.campus === "toulon"
									? 'bg-black text-white border-black'
									: 'bg-transparent text-black border-black/15 hover:bg-black/15 cursor-pointer ']}
								onClick={() => setData(data => ({ ...data, campus: 'toulon' }))}>
								Toulon
							</div>
							<div class={["px-3 py-1.5 border transition-colors",
								data.campus === "marseille"
									? 'bg-black text-white border-black'
									: 'bg-transparent text-black border-black/15 hover:bg-black/15 cursor-pointer ']}
								onClick={() => setData(data => ({ ...data, campus: 'marseille' }))}>
								Marseille
							</div>
						</div>
					</label>
					<label class="space-y-2">
						<p class="uppercase font-medium text-sm  text-black/25">
							Affinité avec la programmation <sub class="text-ocean">1 &lt 4</sub>
						</p>
						<div class="flex flex-row gap-1 select-none">
							<div class={["px-3 py-1.5 border transition-colors cursor-pointer",
								data.affinite_prog === 1
									? 'bg-black text-white border-black'
									: 'bg-transparent text-black border-black/15 hover:bg-black/15 cursor-pointer ']}
								onClick={() => setData(data => ({ ...data, affinite_prog: data.affinite_prog === 1 ? 0 : 1 }))}>
								1
							</div>
							<div class={["px-3 py-1.5 border transition-colors cursor-pointer",
								data.affinite_prog === 2
									? 'bg-black text-white border-black'
									: 'bg-transparent text-black border-black/15 hover:bg-black/15']}
								onClick={() => setData(data => ({ ...data, affinite_prog: data.affinite_prog === 2 ? 0 : 2 }))}>
								2
							</div>
							<div class={["px-3 py-1.5 border transition-colors cursor-pointer",
								data.affinite_prog === 3
									? 'bg-black text-white border-black'
									: 'bg-transparent text-black border-black/15 hover:bg-black/15']}
								onClick={() => setData(data => ({ ...data, affinite_prog: data.affinite_prog === 3 ? 0 : 3 }))}>
								3
							</div>
							<div class={["px-3 py-1.5 border transition-colors cursor-pointer",
								data.affinite_prog === 4
									? 'bg-black text-white border-black'
									: 'bg-transparent text-black border-black/15 hover:bg-black/15']}
								onClick={() => setData(data => ({ ...data, affinite_prog: data.affinite_prog === 4 ? 0 : 4 }))}>
								4
							</div>
						</div>
					</label>
					<label class="space-y-2">
						<p class="uppercase font-medium text-sm  text-black/25">
							Date de naissance<sup class="text-ocean">*</sup>
						</p>
						<input type="date" class="border-b-2 border-black/25 outline-none px-2 py-1
						focus:border-ocean transition-colors focus:data-erreur:border-rose-500" data-erreur={!erreurs().naissance}
						onInput={e => setData(data => ({ ...data, naissance: e.target.valueAsDate }))}
						placeholder="03/02/2006" value="2006-01-01"/>
					</label>
				</div>
				<label class="flex flex-row items-start gap-2">
					<input type="checkbox" class="accent-ocean"
						onInput={e => setData(data => ({ ...data, engagement_reglement: e.target.checked }))} />
					<p class="italic font-light text-xs inline">
						En vous inscrivant, vous certifiez avoir lu et accepté <a href="#" class="text-ocean">le règlement du Neon-Dawn</a>.
						Vous vous engagez à respecter ses règles et assumez l'entière responsabilité de vos actes pendant l'événement,
						y compris en cas de non-respect des consignes de sécurité.
					</p>
				</label>
				<label class="flex flex-row items-start gap-2">
					<input type="checkbox" class="accent-ocean"
						onInput={e => setData(data => ({ ...data, droit_image: e.target.checked }))}/>
					<p class="italic font-light text-xs inline">
						Vous autorisez l'organisateur à utiliser les photos/vidéos prises lors de l'événement à des fins de communication
					</p>
				</label>

				<Show when={erreur() != null}>
					<p class="text-rose-500 italic text-xs">{erreur()}</p>
				</Show>
				<button class="px-4 py-2 font-black text-2xl transition-colors text-white
					disabled:bg-rose-500 hover:bg-ocean bg-black disabled:cursor-not-allowed
					cursor-pointer uppercase" type="submit"
					disabled={!erreurs().all}
					onClick={inscription}>
					S'inscrire
				</button>
			</section>
		</Show>


		<img src={env.base + "/imgs/illustration.svg"} alt="illustration avec un satellite" loading="lazy"
			class="absolute top-0 left-0 -z-10 h-full w-full object-cover"/>
		<svg class="w-full h-fit absolute bottom-0 left-0 select-none mix-blend-darken pointer-events-none -z-10" viewBox="0 0 310 50">
			<text x="50%"
				y="50%" dominant-baseline="mathematical"
				font-size="50"
				font-weight="900"
				fill="#0001"
			    text-anchor="middle">
			    NEON-DAWN
			  </text>
		</svg>
	</main>
}
