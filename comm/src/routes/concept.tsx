import Arrow from "~/components/icon/Arrow"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import { useNavigate } from "@solidjs/router"
import { onSettled  } from "solid-js"
import env from "@config"

export default () => {
	const nav = useNavigate()

	onSettled(() => {
		const main = document.querySelector('main') as HTMLElement
		const main_h = main.getBoundingClientRect().height
		const ch = new BroadcastChannel('concept-scroll')

		let scrollTimer: number | undefined
		const onScroll = () => {
			clearTimeout(scrollTimer)
			scrollTimer = setTimeout(() => {
				const progress = main.scrollTop / (main.scrollHeight - main_h)
				ch.postMessage({
					type: 'scroll',
					progress: Math.max(0, Math.min(progress, 1))
				})
			}, 15)
		}

		main.addEventListener('scroll', onScroll)

		return () => {
			main.removeEventListener('scroll', onScroll)
			ch.postMessage({ type: 'close' })
			ch.close()
		}
	})

	return <main data-animation={location.hash.includes("animation")}
		class="h-dvh w-dvw flex flex-col items-center z-20 relative
		text-[12rem] font-black text-white uppercase bg-black/25
		snap-y snap-mandatory overflow-y-auto">
		<div class="fixed top-4 left-4 flex flex-row items-center gap-2 px-4 py-2 bg-black lg:bg-black/25 hover:bg-black/50 text-white group
		cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase
		text-base z-50 backdrop-blur-xs"
			onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
			<Arrow />
			Accueil
		</div>
		<section class="min-h-screen w-full flex items-center justify-center snap-start relative">
			Section 1
		</section>
		<section class="min-h-screen w-full flex items-center justify-center snap-start relative">
			Section 2
		</section>
		<section class="min-h-screen w-full flex items-center justify-center snap-start relative">
			Section 3
		</section>
		<section class="min-h-screen w-full flex items-center justify-center snap-start relative">
			Section 4
		</section>
		<section class="min-h-screen w-full flex items-center justify-center snap-start relative">
			Section 5
		</section>
		<section class="min-h-screen w-full flex items-center justify-center snap-start relative">
			Section 6
		</section>
	</main>
}
