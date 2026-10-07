import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import env from "@config"
import ArrowRight from "~/components/icon/ArrowRight"

export default () => {
    const nav = useNavigate()
    return <>
        <div class="md:h-screen w-screen grid grid-rows-8 md:grid-rows-5 flex-col pl-5 pr-5 md:pl-20 md:pr-20 bg-black/50 backdrop-blur-xs">
            <div class="flex flex-col md:flex-row justify-center md:justify-between row-span-1 border-b border-white md:pt-10">
                <div class="text-5xl md:text-6xl lg:text-7xl xl:text-8xl font-bold">NEON-DAWN</div>
                <div class="flex flex-row md:w-fit items-center justify-end gap-2 lg:bg-black/10 hover:bg-black text-white group
					cursor-pointer select-none hover:font-black font-bold transition-[font-weight,background_color] uppercase"
                    onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/"), page: "accueil" })}>
                    Accueil
                    <ArrowRight/>
                </div>
            </div>
			<div class="grid md:grid-cols-3 grid-rows-4 row-span-7 md:row-span-4">
				<div class="flex flex-col md:col-span-1 row-span-1 gap-5 md:pt-15 pt-10">
                    <div class="text-violet-600 font-black">03 / HACKATON</div>
                    <div class="font-bold text-4xl md:text-5xl lg:text-6xl xl:text-7xl">ESPACE <br /> ÉQUIPE</div>
                    <div class="text-white/70">Entrez les identifiants transmis par votre capitaine pour rejoindre la mission.</div>
                </div>
				<div class="flex flex-col md:col-span-2 row-span-3 pt-20 md:pl-40 md:pt-15 md:pr-15 gap-10">
					<div class="flex flex-col p-5 border border-white gap-5">
                        <div class="text-violet-500">ENDPOINT DE L'ÉQUIPE</div>
                        <div class="font-light text-white/80 tracking-[0.2em]">https://api.neon-dawn.fr/teams/jjjjjjj</div>
                        <button class="w-fit font-semibold underline underline-offset-8 pt-5">Copier le lien</button>
                    </div>
					<div class="bg-white p-5">
                        <div class="text-violet-500">GUIDE TECHNIQUE</div>
                        <div class="flex text-black text-xl md:text-2xl font-semibold hover:font-bold justify-between items-center">Documentation <ArrowRight/></div>
                    </div>
					<div class="text-white/70">Utilisez cet endpoint pour identifier votre équipe dans vos requêtes. La documentation détaille les routes , les formats attenduset les exemples d'intégration.</div>
                </div>
            </div>
        </div>
    </>
}
