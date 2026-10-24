import { onSettled, type Signal } from "solid-js"

export default ({ satellites: [satellites, setSatellites] }: { satellites: Signal<boolean> }) => <div
	onClick={() => {
		if (satellites()) {
			const event = new CustomEvent('satellite-menu-closing')
			document.dispatchEvent(event)
			setTimeout(() => setSatellites(!satellites()), 300)
		} else setSatellites(!satellites())
	}}
	class={[
		"h-8 w-8 p-2 xl:h-12 xl:w-12 xl:p-3",
		"flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer",
		satellites() ? 'bg-white/30' : ''
	]}
	style="animation: fade-in 0.7s ease">
	<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
		class="fill-none stroke-2 stroke-white">
		<path d="m13.5 6.5-3.148-3.148a1.205 1.205 0 0 0-1.704 0L6.352 5.648a1.205 1.205 0 0 0 0 1.704L9.5 10.5" />
		<path d="M16.5 7.5 19 5" />
		<path d="m17.5 10.5 3.148 3.148a1.205 1.205 0 0 1 0 1.704l-2.296 2.296a1.205 1.205 0 0 1-1.704 0L13.5 14.5" />
		<path d="M9 21a6 6 0 0 0-6-6" />
		<path d="M9.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l4.296-4.296a1.205 1.205 0
		0 0 0-1.704l-2.296-2.296a1.205 1.205 0 0 0-1.704 0z" />
	</svg>
</div>

const View = () => <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white h-6 w-6 p-1 hover:bg-white/25 transition-colors">
	<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
	<circle cx="12" cy="12" r="3" />
</svg>

const Pin = () => <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white h-6 w-6 p-1 hover:bg-white/25 transition-colors">
	<path d="M12 17v5" />
	<path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2
	2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
</svg>

const All = (props: { full: boolean }) => <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white *:transition-colors">
	<path fill={props.full ? '#FFF' : ''} d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7
	4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
</svg>

const Earth = (props: { full: boolean }) => <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white *:transition-colors">
	<path fill={props.full ? '#FFF' : ''} d="M21.54 15H17a2 2 0 0 0-2 2v4.54" />
	<path fill={props.full ? '#FFF' : ''} d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17" />
	<path fill={props.full ? '#FFF' : ''} d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05" />
	<circle cx="12" cy="12" r="10" />
</svg>

export const SatellitesMenu = () => {
	let menu: HTMLElement | null
	let teamDiv: HTMLElement | null
	let satelliteDiv: HTMLElement | null

	const listener = () => {
		console.log('closing?')
		if (!menu) return
		menu.style.animation = 'none'
    	void menu.offsetWidth
		menu.style.animation = 'satellite-opening .3s ease reverse forwards'
	}

	onSettled(() => {
		document.addEventListener('satellite-menu-closing', listener)
		return () => document.removeEventListener('satellite-menu-closing', listener)
	})
	return <section class="absolute top-0 left-0 w-full h-full flex flex-row items-end justify-center overflow-hidden pointer-events-none!">
		<style>{`
			@keyframes satellite-opening {
				from { transform: translateY(100%) }
				to { transform: translateY(0) }
			}
		`}</style>
		<div ref={el => menu = el} class="h-fit min-w-full lg:min-w-1/3 lg:max-w-2/3 w-fit border-white/25 border-t lg:border-x
			bg-black/15 backdrop-blur-lg text-white pointer-events-auto flex flex-col"
			style="animation: satellite-opening .7s ease">
			<div ref={el => teamDiv = el} class="relative w-full h-full border-b border-white/25 flex flex-row items-center uppercase flex-1
				overflow-x-scroll scrollbar-thin snap-mandatory snap-x"
				onWheel={e => teamDiv?.scrollBy({ left: e.deltaY })}>
				<div class="p-2 h-10 aspect-square border-r border-white/25 cursor-pointer select-none snap-start
					hover:bg-white/25 hover:border-transparent transition-colors">
					<All full={true}/>
				</div>
				{
					[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(equipe => <div
						class="snap-start px-3 py-2 border-r min-w-16 border-white/25 cursor-pointer select-none hover:bg-white/25 shrink-0
						hover:border-transparent transition-[background-color,font-weight] line-clamp-1 overflow-hidden text-ellipsis">
						Equipe {equipe + 1}
					</div>)
				}
			</div>
			<div ref={el => satelliteDiv = el} class="relative w-full h-full flex flex-row items-center uppercase
				flex-1 overflow-x-scroll scrollbar-thin	snap-mandatory snap-x"
				onWheel={e => satelliteDiv?.scrollBy({ left: e.deltaY })}>
				<div class="p-2 h-10 aspect-square border-r border-white/25 cursor-pointer select-none snap-start
					hover:bg-white/25 hover:border-transparent transition-colors">
					<Earth full={true} />
				</div>
				{
					[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(satellite => <div
						class="snap-start px-3 py-2 pr-2 border-r min-w-16 border-white/25 cursor-pointer select-none shrink-0
						line-clamp-1 overflow-hidden text-ellipsis flex flex-row items-center">
						<span class="pr-1">
							SAT{satellite + 1}
						</span>
						<View />
						<Pin/>
					</div>)
				}
			</div>
		</div>
	</section>
}
