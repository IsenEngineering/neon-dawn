import { createMemo, For, onSettled, Show } from "solid-js"

import { All, Focus, Trace, Earth, Iss } from "./icons"
import ctx from "~/three/satellites/store"

export default () => {
	let menu: HTMLElement | null
	let teamDiv: HTMLElement | null
	let satelliteDiv: HTMLElement | null

	const listener = () => {
		if (!menu) return
		menu.style.animation = 'none'
		void menu.offsetWidth
		menu.style.animation = 'satellite-opening .3s ease reverse forwards'
	}

	onSettled(() => {
		document.addEventListener('satellite-menu-closing', listener)
		return () => document.removeEventListener('satellite-menu-closing', listener)
	})

	const satellites = createMemo(() => ctx.satellites.teams
		.entries()
		.filter(([team]) => ctx.satellites.selected_team === null || ctx.satellites.selected_team === team)
		.reduce((acc, [team, sats]) => {
			sats.forEach(sat => acc.push([team, sat]))
			return acc
		}, [] as [string, string][]))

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
					hover:bg-white/25 hover:border-transparent transition-colors"
					onClick={() => ctx.set.team.select(null)}>
					<All full={ctx.satellites.selected_team === null}/>
				</div>
				<For each={[...ctx.satellites.teams.keys()]}>
					{
						team => <div onClick={() => ctx.set.team.select(team)}
							style={ ctx.satellites.selected_team === team ? 'font-weight: 900' : '' }
							class="snap-start px-3 py-2 border-r min-w-16 border-white/25 cursor-pointer select-none hover:bg-white/25 shrink-0
							hover:border-transparent transition-[background-color,font-weight] line-clamp-1 overflow-hidden text-ellipsis">
							{ team }
						</div>
					}
				</For>
			</div>

			<div ref={el => satelliteDiv = el} class="relative w-full h-full flex flex-row items-center uppercase
				flex-1 overflow-x-scroll scrollbar-thin	snap-mandatory snap-x"
				onWheel={e => satelliteDiv?.scrollBy({ left: e.deltaY })}>

				<div class="p-2 h-10 aspect-square border-r border-white/25 cursor-pointer select-none snap-start
					hover:bg-white/25 hover:border-transparent transition-colors"
					onClick={() => ctx.set.select_earth()}>
						<Earth full={ctx.satellites.selected_satellite === "earth"} />
				</div>
				<Show when={ctx.satellites.selected_team === null}>
					<div class="p-2 h-10 aspect-square border-r border-white/25 cursor-pointer select-none snap-start
						hover:bg-white/25 hover:border-transparent transition-colors"
						onClick={() => ctx.set.select_iss()}>
						<Iss full={ctx.satellites.selected_satellite === "iss"} />
					</div>
				</Show>
				<For each={satellites()}>
					{
						([team, satellite]) => <div
							class="snap-start px-3 py-2 pr-2 border-r min-w-16 border-white/25 cursor-pointer select-none shrink-0
							line-clamp-1 overflow-hidden text-ellipsis flex flex-row items-center">
							<span class="pr-1">
								{ satellite }
							</span>
							<Trace full={ctx.satellites.traced.includes(team + '|' + satellite)}
								onClick={() => ctx.set.trace_toggle(team, satellite)} />
							<Focus full={ctx.satellites.selected_satellite?.[0] === team && ctx.satellites.selected_satellite?.[1] === satellite}
								onClick={() => ctx.set.select(team, satellite)} />
						</div>
					}
				</For>

			</div>
		</div>
	</section>
}
