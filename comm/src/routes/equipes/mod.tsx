import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import Arrow from "~/components/icon/Arrow"
import env from "@config"

export default () => {
	const nav = useNavigate()
	return <main data-animation={location.hash.includes("animation")}
		class="min-h-dvh h-auto w-dvw p-4 z-20 overflow-y-auto relative bg-white text-black">
		<div class="flex flex-row w-fit items-center gap-2 px-4 py-2 bg-black lg:bg-black/10 hover:bg-black text-white group
			cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
			onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
			<Arrow/>
			Accueil
		</div>
		<div class="absolute top-4 right-4 px-4 py-4 select-none pointer-events-none -z-10 text-ie
			text-xl xl:text-4xl 2xl:text-5xl leading-5 font-black">
			ISENENGINEERING
		</div>

		Hello, World!<br/>

		Ici, on aura
		<ul class="list-disc list-inside">
			<li>création d'équipe (nom + mot de passe)</li>
			<li>rejoindre une équipe (mot de passe)</li>
			<li>consulter les points de l'équipe</li>
			<li>et l'endpoint pour intéragir avec les satellites.</li>
		</ul>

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
	return <>

	</>
}
