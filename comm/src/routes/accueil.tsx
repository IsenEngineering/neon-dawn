import env from "@config"
import { useNavigate } from "@solidjs/router"
import { Show } from "@solidjs/web"
import { innerNavigationDispatch } from "~/three/navigation/mod"

const TARGET_DATE = new Date(2026, 11, 3, 14)
export default () => {
	const nav = useNavigate()
	return <main data-animation={location.hash.includes("animation")} class="h-dvh w-dvw flex flex-col items-center p-8 z-20 relative">
		<div>
			<h1 class="text-5xl lg:text-7xl xl:text-8xl 2xl:text-9xl font-black uppercase text-center truncate">
				NEON-DAWN
			</h1>
			<div class="flex flex-row gap-1 items-center justify-between w-full text-white font-black uppercase">
				<p class="bg-ocean px-2 py-1 sm:px-4 sm:py-2 text-xl sm:text-2xl md:text-4xl">Première édition</p>
				<p class="text-ocean text-xl sm:text-2xl md:text-5xl">Le 03/12</p>
			</div>
			<div class="mt-2 flex flex-row gap-2 items-center justify-between flex-wrap w-full text-white font-black uppercase">
				<Show when={new Date() < TARGET_DATE}>
					<div class="bg-white text-black cursor-pointer relative
						hover-from-bottom-left
						px-2 py-1 sm:px-4 sm:py-2 text-2xl md:text-4xl"
						onClick={() => {
							innerNavigationDispatch({
								callback: () => nav(env.base + "/inscription#animation"),
								page: "blank"
							})
						}}>
						<span class="z-20 relative">S'inscrire</span>
					</div>
					<div class="bg-white text-black cursor-pointer relative
						hover-from-bottom-left
						px-2 py-1 sm:px-4 sm:py-2 text-2xl md:text-4xl"
						onClick={() => {
							innerNavigationDispatch({
								callback: () => nav(env.base + "/concept#animation"),
								page: 'concept'
							})
						}}>
						<span class="z-20 relative">Informations</span>
					</div>
				</Show>
				<Show when={new Date() >= TARGET_DATE}>
					<div onClick={() => {
						innerNavigationDispatch({
							callback: () => nav(env.base + "/equipes#animation"),
							// on peut créer une autre page pour le rendu 3D où la terre se
							// déplace sur le côté de l'écran au lieu d'être au milieu
							page: "equipe"
						})
					}} class="bg-white text-black cursor-pointer relative
						hover-from-bottom-left
						px-2 py-1 sm:px-4 sm:py-2 text-2xl md:text-4xl">
						<span class="z-20 relative">Equipes</span>
					</div>
					<a href="https://nd.isenengineering.fr" class="bg-white text-black cursor-pointer relative
						hover-from-bottom-left
						px-2 py-1 sm:px-4 sm:py-2 text-2xl md:text-4xl">
						<span class="z-20 relative">Simulation</span>
					</a>
					<a href="https://nd.isenengineering.fr/docs" class="bg-white text-black cursor-pointer relative
						hover-from-bottom-left
						px-2 py-1 sm:px-4 sm:py-2 text-2xl md:text-4xl">
						<span class="z-20 relative">Documentation</span>
					</a>
				</Show>
			</div>
		</div>
	</main>

}
