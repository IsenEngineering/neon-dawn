import env from "@config"
import { useNavigate, useParams } from "@solidjs/router"
import { createMemo, Show } from "solid-js"
import Check from "~/components/icon/Check"
import Ticket from "~/components/Ticket"
import { innerNavigationDispatch } from "~/three/navigation/mod"

export default () => {
	const nav = useNavigate()
	const params = useParams()
	const ticket = createMemo(async () => {
		const response = await fetch("/api/ticket/" + params.id)
		if (!response.ok) throw nav('/')
		if(response.headers.get("content-type") != "application/json") throw nav('/')

		const inscription = await response.json() as {
			email: string,
			prenom: string,
			nom: string,
			promotion: string,
			campus: string,
			affinite_programmation: number,
			droit_image: boolean,
			engagement_reglement: boolean,
		}

		return inscription
	})

	return <main
		class="min-h-dvh h-auto w-dvw py-4 z-20 overflow-y-auto relative bg-white text-black
		px-4 flex justify-center items-center">
		<div class="absolute top-4 left-4 flex flex-row items-center gap-2 px-4 py-2 bg-black lg:bg-black/10 hover:bg-black text-white group
			cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
			onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
			Accueil
		</div>
		<div class="absolute top-4 right-4 px-4 py-4 select-none pointer-events-none -z-10 text-ie
			text-xl xl:text-4xl 2xl:text-5xl leading-5 font-black">
			ISENENGINEERING
		</div>

		<Show when={ticket() !== null}>
			<section class="mt-12 mb-24 max-w-4xl h-auto mx-auto
				flex flex-col gap-2 items-center">
				<div class="rounded-full bg-black w-12 h-12 p-3.5">
					<Check/>
				</div>
				<h1 class="text-2xl font-black">
					Vous êtes inscrit(e) !
				</h1>
				<p class="text-sm font-medium text-black/50 uppercase">
					Un email de confirmation a été envoyé à votre adresse.
				</p>

				<Ticket
					evenement="Neon-Dawn"
					id={params.id || 'inconnu'}
					date={new Date(2026, 11, 3, 14)}
					lieu={"LOUNGE"}
					nom={ticket()!.nom}
					prenom={ticket()!.prenom}
					promotion={ticket()!.promotion}
					affinite_prog={ticket()!.affinite_programmation} />

				<p class="text-sm text-black/50 uppercase font-stretch-200%">
					Ajouter au wallet
				</p>
				<div class="flex flex-row flex-wrap gap-2 items-center">
					<a href={`/api/ticket/${params.id}/ticket.pkpass`} rel="external">
						<img src={env.base + "/imgs/apple-wallet-cta.svg"} alt="Ajouter à Apple Wallet"
						class="h-14"/>
					</a>
					{/*<a href="#">
						<img src={env.base + "/imgs/samsung-wallet-cta.png"} alt="Ajouter à Samsung Wallet"
						class="h-16"/>
					</a>
					<a href="#">
						<img src={env.base + "/imgs/google-wallet-cta.svg"} alt="Ajouter à Google Wallet"
						class="h-14"/>
					</a>*/}
				</div>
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
