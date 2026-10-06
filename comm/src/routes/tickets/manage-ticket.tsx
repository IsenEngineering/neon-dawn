import env from "@config"
import { useNavigate, useParams } from "@solidjs/router"
import { createMemo } from "solid-js"
import Check from "~/components/icon/Check"
import Ticket, { TicketProps } from "~/components/Ticket"

export default () => {
	const params = useParams()
	const ticket = createMemo(() => {
		return {
			evenement: "Neon-Dawn",
			id: params.id || 'undefined',
			date: new Date("04/10/2026"),
			lieu: "SUD",
			nom: "trounoir",
			prenom: "justin",
			promotion: "ISEN3",
			affinite_prog: 1
		} satisfies TicketProps
	})

	return <main
		class="min-h-dvh h-auto w-dvw py-4 z-20 overflow-y-auto relative bg-white text-black
		px-4 flex justify-center items-center">

		<section class="mt-12 mb-24 max-w-4xl h-auto mx-auto
			flex flex-col gap-2 items-center">
			{
				false ? <div class="rounded-full border-4 border-black w-12 h-12 p-3.5"/>
				: <div class="rounded-full bg-black w-12 h-12 p-3.5">
					<Check/>
				</div>
			}



			<Ticket ticket={ticket()} />

			<p class="text-sm text-black/50 uppercase font-stretch-200%">
				actions
			</p>
			<div class="flex flex-row flex-wrap gap-2 items-center">
				<div class="px-4 py-2 bg-black lg:bg-black/50 hover:bg-black text-white
					cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase">
					Valider le ticket
				</div>
				<div class="px-4 py-2 bg-black lg:bg-black/50 hover:bg-black text-white
					cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase">
					Supprimer le ticket
				</div>
			</div>
		</section>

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
