import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import env from "@config"
import ArrowRight from "~/components/icon/ArrowRight"


export default () => {
	const nav = useNavigate()
	// return <main data-animation={location.hash.includes("animation")}
	// 	class="min-h-dvh h-auto w-dvw p-4 z-20 overflow-y-auto relative bg-white text-black">
	// 	<div class="flex flex-row w-fit items-center gap-2 px-4 py-2 bg-black lg:bg-black/10 hover:bg-black text-white group
	// 		cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
	// 		onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
	// 		<Arrow/>
	// 		Accueil
	// 	</div>
	// 	<div class="absolute top-4 right-4 px-4 py-4 select-none pointer-events-none -z-10 text-ie
	// 		text-xl xl:text-4xl 2xl:text-5xl leading-5 font-black">
	// 		ISENENGINEERING
	// 	</div>

	// 	Hello, World!<br/>

	// 	Ici, on aura
	// 	<ul class="list-disc list-inside">
	// 		<li>création d'équipe (nom + mot de passe)</li>
	// 		<li>rejoindre une équipe (mot de passe)</li>
	// 		<li>consulter les points de l'équipe</li>
	// 		<li>et l'endpoint pour intéragir avec les satellites.</li>
	// 	</ul>

	// 	<img src={env.base + "/imgs/illustration.svg"} alt="illustration avec un satellite" loading="lazy"
	// 		class="absolute top-0 left-0 -z-10 h-full w-full object-cover"/>
	// 	<svg class="w-full h-fit absolute bottom-0 left-0 select-none mix-blend-darken pointer-events-none -z-10" viewBox="0 0 310 50">
	// 		<text x="50%"
	// 			y="50%" dominant-baseline="mathematical"
	// 			font-size="50"
	// 			font-weight="900"
	// 			fill="#0001"
	// 		    text-anchor="middle">
	// 		    NEON-DAWN
	// 		  </text>
	// 	</svg>
	// </main>
	return <>
		<div class="md:h-screen w-screen grid grid-rows-8 md:grid-rows-5 flex-col pl-5 pr-5 md:pl-20 md:pr-20 bg-black">
			<div class="flex flex-col md:flex-row justify-center md:justify-between row-span-1 border-b border-white md:pt-10">
				<div class="text-5xl md:text-8xl font-bold">NEON-DAWN</div>
				<div class="flex flex-row md:w-fit items-center justify-end gap-2 lg:bg-black/10 hover:bg-black text-white group
					cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
					onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
					Accueil
					<ArrowRight/>
				</div>
			</div>
			<div class="grid md:grid-cols-3 grid-rows-3 row-span-7 md:row-span-4">
				<div class="flex flex-col md:col-span-1 row-span-1 gap-5 md:pt-15 pt-10">
					<div class="text-violet-600 font-black">01 / INSCRIPTION</div>
					<div class="font-bold text-5xl md:text-8xl">CRÉER <br />SON <br /> ÉQUIPE</div>
					<div class="grid grid-cols-2 w-full md:pt-5 md:text-2xl md:items-center md:justify-center font-semibold">
						<a href={env.base + "/equipes/rejoindre"} class="flex items-center justify-center col-span-1 p-5 border border-white hover:text-white hover:bg-black/60 bg-white text-black">Rejoindre</a>
						<a href={env.base + "/equipes"} class="flex items-center justify-center col-span-1 p-5 border border-white text-white bg-black/60 hover:bg-white hover:text-black">Créer</a>
					</div>
					<div class="text-white/70">Lancez votre propre escouade et invitez ensuite vos coéquipier à bord.</div>	
				</div>
				<div class="md:col-span-2 items-center row-span-2 pt-20 md:pl-40 md:pt-15 md:pr-15">
					<form class="flex flex-col gap-10 md:text-xl" onSubmit={(e) => {e.preventDefault()}}>
						<label class="flex w-full flex-col gap-5">
							<div class="font-semibold">NOM DE L'ÉQUIPE</div>
							<input name="teamName" type="text" placeholder="EX. LES PIONNIERS" class="pb-5 border-b border-white text-white placeholder:text-white/50"/>
						</label>
						<label class="flex w-full flex-col md:gap-5">
							<div class="font-semibold">E-MAIL DU CAPITAINE</div>
							<input name="EX. LES PIONNIERS" type="mail" placeholder="EX. prenom.nom@isen.yncrea.fr" class="pb-5 border-b border-white text-white placeholder:text-white/50"/>
						</label>
						<label class="flex w-full flex-col md:gap-5">
							<div class="font-semibold">CRÉER UN MOT DE PASSE</div>
							<input name="password" type="password" placeholder="••••••••" class="pb-5 border-b text-white placeholder:text-white/50"/>
						</label>
						<button type="submit" class="flex font-semibold items-center justify-between pl-10 pr-10 p-5 border border-white bg-white text-black transition hover:bg-black hover:text-white">CRÉER SON ÉQUIPE<ArrowRight/></button>
					</form>
				</div>
			</div>
		</div>
	</>
}
