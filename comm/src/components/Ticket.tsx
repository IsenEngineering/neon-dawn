import { onSettled } from "solid-js"
import tilt from "~/components/tilt"

export interface TicketProps {
	evenement: string,
	id: string,
	date: Date,
	lieu: string,
	nom: string,
	prenom: string,
	promotion: string,
	affinite_prog: number
}

export default (ticket: TicketProps) => {
	let div: HTMLElement
	onSettled(() => {
		const { onMouseEnter, onMouseLeave, onMouseMove } = tilt(div)

		div.addEventListener('mouseleave', onMouseLeave)
		div.addEventListener('mousemove', onMouseMove)
		div.addEventListener('mouseenter', onMouseEnter)
	})
	return <div ref={e => div = e} class="md:-my-8 md:-mx-15 py-4 sm:p-8 md:p-16 flex flex-col rounded-lg max-w-md">
		<div class="bg-black w-full p-4 text-white rounded-lg space-y-4 shadow-2xl">
			<div class="flex flex-row gap-2 w-full justify-between">
				<div>
					<p class="text-xs font-bold uppercase text-white/25">IsenEngineering</p>
					<p>{ ticket.evenement }</p>
				</div>
				<div class="text-end">
					<p class="text-xs font-bold uppercase text-white/25">ID</p>
					<p class="overflow-hidden text-ellipsis max-w-32">{ ticket.id }</p>
				</div>
			</div>
			<div class="flex flex-row gap-2 justify-between">
				<div>
					<p class="text-xs font-bold uppercase text-white/25">Date</p>
					<p>{ ticket.date.toLocaleDateString('fr-FR', { dateStyle: 'short' }) }</p>
				</div>
				<div>
					<p class="text-xs font-bold uppercase text-white/25">Boarding</p>
					<p>{ ticket.date.toLocaleTimeString('fr-FR', { timeStyle: "short" }) }</p>
				</div>
				<div>
					<p class="text-xs font-bold uppercase text-white/25">Lieu</p>
					<p>{ ticket.lieu }</p>
				</div>
			</div>
		</div>
		<div class="bg-white w-full p-4 text-black rounded-lg shadow-2xl
			flex flex-row gap-2 justify-between
			border-t-4 border-dashed border-black/10">
			<div>
				<p class="text-xs font-bold uppercase text-black/25">participant</p>
				<p class="truncate font-black capitalize">{ ticket.nom }</p>
				<p class="truncate font-black capitalize">{ ticket.prenom }</p>
				<div class="flex flex-row items-center gap-2 justify-between mt-4">
					<div>
						<p class="text-xs font-bold uppercase text-black/25">PROMO</p>
						<p>{ ticket.promotion }</p>
					</div>
					<div>
						<p class="text-xs font-bold uppercase text-black/25">affinité prog.</p>
						<p>{ (ticket.affinite_prog >= 5 || ticket.affinite_prog <= 0) ? 'N/A' : ticket.affinite_prog }</p>
					</div>
				</div>
			</div>
			<img class="rounded-lg p-2 bg-white text-black border-2 border-black/25 h-32 w-32"
				src={`/api/ticket/${ ticket.id }/ticket.svg`} />
		</div>
	</div>
}
