import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import env from "@config"
import ArrowRight from "~/components/icon/ArrowRight"


export default () => {
	const nav = useNavigate()
	return <main data-animation={location.hash.includes("animation")} class="md:h-screen w-screen grid grid-rows-8 md:grid-rows-5 flex-col pl-5 pr-5 md:pl-20 md:pr-20 bg-black/50 backdrop-blur-xs">
		<div class="flex flex-col md:flex-row justify-center md:justify-between row-span-1 border-b border-white md:pt-10">
			<div class="text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold">NEON-DAWN</div>
			<div class="flex flex-row md:w-fit items-center justify-end gap-2 text-white group
				cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
				onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
				Accueil
				<ArrowRight/>
			</div>
		</div>
		<div class="grid md:grid-cols-3 grid-rows-3 row-span-7 md:row-span-4">
			<div class="flex flex-col md:col-span-1 row-span-1 gap-5 md:pt-15 pt-10">
				<div class="text-violet-600 font-black">01 / INSCRIPTION</div>
				<div class="font-bold text-4xl md:text-5xl lg:text-6xl xl:text-7xl">CRÉER <br />SON <br /> ÉQUIPE</div>
				<div class="grid grid-cols-2 w-full md:pt-5 md:text-2xl md:items-center md:justify-center font-semibold">
					<a href={env.base + "/equipes"}
						class="flex items-center justify-center col-span-1 p-5 border
						border-white  bg-white text-black">Créer</a>
					<a href={env.base + "/equipes/rejoindre"}
						class="flex items-center justify-center col-span-1 p-5 border transition-colors
						border-white text-white bg-black/50 hover:bg-white/70 hover:text-black">Rejoindre</a>
				</div>
				<div class="text-white/70">Lancez votre propre escouade et invitez ensuite vos coéquipier à bord.</div>
			</div>
			<div class="md:col-span-2 items-center row-span-2 pt-20 md:pl-40 md:pt-15 md:pr-15">
				<form class="flex flex-col gap-10 md:text-xl" onSubmit={(e) => {e.preventDefault()}}>
					<label class="flex w-full flex-col gap-5">
						<div class="font-semibold">NOM DE L'ÉQUIPE</div>
						<input name="teamName" type="text" placeholder="EX. LES PIONNIERS"
							class="border-b border-white text-white placeholder:text-white/50 p-3 outline-none" />
					</label>
					<label class="flex w-full flex-col md:gap-5">
						<div class="font-semibold">E-MAIL DU CAPITAINE</div>
						<input name="EX. LES PIONNIERS" type="mail" placeholder="EX. prenom.nom@isen.yncrea.fr"
							class="border-b border-white text-white placeholder:text-white/50 p-3 outline-none" />
					</label>
					<label class="flex w-full flex-col md:gap-5">
						<div class="font-semibold">CRÉER UN MOT DE PASSE</div>
						<input name="password" type="password" placeholder="••••••••" autocomplete="new-password"
							class="border-b text-white placeholder:text-white/50 p-3 outline-none" />
					</label>
					<button type="submit" class="flex font-semibold items-center justify-between pl-10 pr-10 p-5 border border-white bg-white text-black transition hover:bg-black hover:text-white">CRÉER SON ÉQUIPE<ArrowRight/></button>
				</form>
			</div>
		</div>
	</main>
}
