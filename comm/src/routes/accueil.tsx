import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"

export default () => {
	const nav = useNavigate()
	return <main data-animation={location.hash.includes("animation")} class="h-dvh w-dvw flex flex-col items-center py-8 z-20 relative">
		<div>
			<h1 class="text-6xl lg:text-7xl xl:text-8xl 2xl:text-9xl font-black uppercase text-center font-mono">
				NEON-DAWN
			</h1>
			<div class="flex flex-row gap-1 items-center justify-between w-full text-white font-black
				text-base md:text-lg uppercase font-mono pt-2 md:mt-0">
				<p class="bg-ocean px-2 py-1">Première édition</p>
				<p class="text-ocean text-2xl md:text-4xl">Le 05/10</p>
			</div>
			<div class="pt-2 flex flex-row gap-2 items-center flex-wrap w-full text-white font-black
				text-base md:text-lg uppercase font-mono md:mt-0">
				<div class=" bg-white px-2 py-1 text-black cursor-pointer relative
					after:transition-[width,height] hover:text-white transition-colors
					hover:after:w-full hover:after:h-full after:absolute after:bottom-0
					after:left-0 after:w-0 after:h-0 after:bg-ocean after:z-10"
					onClick={() => {
						innerNavigationDispatch({
							callback: () => nav("/inscription#animation"),
							page: "blank"
						})
					}}>
					<span class="z-20 relative">S'inscrire</span>
				</div>
				<div class=" bg-white px-2 py-1 text-black cursor-pointer relative
					after:transition-[width,height] hover:text-white transition-colors
					hover:after:w-full hover:after:h-full after:absolute after:bottom-0
					after:left-0 after:w-0 after:h-0 after:bg-ocean after:z-10">
					<span class="z-20 relative">Informations</span>
				</div>
			</div>
		</div>
	</main>

}
