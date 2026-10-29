import Arrow from "~/components/icon/Arrow"
import { innerNavigationDispatch } from "~/three/navigation/mod"
import { useNavigate } from "@solidjs/router"
import env from "@config"
import { useConcept } from "~/three/navigation/concept"

export default () => {
	const nav = useNavigate()

	useConcept()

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
		<section class="min-h-screen w-full snap-start relative py-16 px-8 md:p-32 flex flex-col gap-8">
			<h1 class="uppercase text-6xl md:text-9xl font-black text-white">
				Concept
			</h1>
			<p class="text-lg md:text-3xl font-medium normal-case md:w-2/3">
				Le NEON-DAWN est un hackathon d’une semaine proposé par l'<span class="px-1 py-0.5 font-bold bg-white text-ocean">ISENENGINEERING</span> pendant lequel vous aurez, en équipes de 3 à 6 personnes,
				pour objectif de mettre des satellites en orbite autour de la Terre.
			</p>
			<p class="text-lg md:text-3xl font-medium normal-case md:w-2/3">
				Pour rendre cela réalisable, vous pourrez faire usage de nombreux outils et documentations mises à votre
				disposition pour accomplir des objectifs en échange d’<strong>XP</strong>.
			</p>
		</section>
		<section class="min-h-screen w-full py-16 px-8 md:p-32 flex flex-col gap-8 snap-start relative">
			<h1 class="uppercase text-5xl md:text-7xl 2xl:text-9xl font-black text-white">
				Déroulé
			</h1>
			<div class="flex flex-col gap-16 md:gap-0 md:flex-row md:items-center md:justify-between md:px-32
				md:absolute top-0 left-0 w-full h-full pointer-events-none">
				<div class="md:w-1/3 text-left pointer-events-auto">
					<h2 class="uppercase text-3xl md:text-5xl xl:text-6xl font-extrabold mb-8">
						Phase <span class="px-2 py-1 bg-white text-ocean">SPRINT</span>
					</h2>
					<p class="text-base md:text-lg text-white/80 italic">Le 05 NOV de 14h à 18h</p>
					<p class="text-xl md:text-3xl font-medium normal-case text-left">
						Une phase à rythme soutenu pendant laquelle vous devrez accomplir
						plusieurs objectifs dans un temps imparti.
					</p>
				</div>
				<div class="md:w-1/3 text-right pointer-events-auto">
					<h2 class="uppercase text-3xl md:text-5xl xl:text-6xl font-extrabold mb-8">
						Phase <span class="px-2 py-1 bg-white text-ocean">EXTENDED</span>
					</h2>
					<p class="text-base md:text-lg text-white/80 italic">du 05 NOV 14h jusqu'au 12 NOV 14h</p>
					<p class="text-xl md:text-3xl font-medium normal-case">
						Une phase d’approfondissement étalée sur une semaine pour accomplir des objectifs plus poussés
						et débloquer des récompenses exclusives.
					</p>
				</div>
			</div>
		</section>
		<section class="min-h-screen w-full snap-start relative py-16 px-8 md:p-32 flex flex-col justify-between gap-4 md:gap-8">
			<h1 class="uppercase text-5xl md:text-7xl 2xl:text-9xl font-black text-white">
				accès
			</h1>
			<p class="text-base md:text-3xl font-medium normal-case md:w-2/3">
				Ce hackathon est adapté à tous.<br/>
				Vous pouvez <span class="px-1 py-0.5 bg-white text-ocean">ne pas savoir coder</span>,<br/>
				ou être un <span class="px-1 py-0.5 bg-white text-ocean">expert</span> en programmation,<br />
				vous allez vous amusez!
			</p>

			<div class="flex flex-col md:flex-row text-sm md:text-lg xl:text-xl backdrop-blur-sm">
				<div class="border border-white/25 p-2 md:p-8 normal-case">
					<h3 class="text-lg font-medium md:text-xl xl:text-3xl xl:mb-4">
						Niveau Découverte
					</h3>
					<p class="font-light">
						Un centre de contrôle à votre disposition pour contrôler votre satellite sans code.
						Et des prompts mis à disposition.
					</p>
				</div>
				<div class="border border-white/25 p-2 md:p-8 normal-case">
					<h3 class="text-lg font-medium md:text-xl xl:text-3xl xl:mb-4">
						Niveau Intermédiaire
					</h3>
					<p class="font-light">
						Des librairies python et node sont à disposition pour intéragir
						avec votre satellite sans prises de têtes.
					</p>
				</div>
				<div class="border border-white/25 p-2 md:p-8 normal-case">
					<h3 class="text-lg font-medium md:text-xl xl:text-3xl xl:mb-4">
						Niveau Expert
					</h3>
					<p class="font-light">
						Une documentation vous est mise à disposition avec toutes
						les références liées à l'endpoint de votre équipe.
					</p>
				</div>
			</div>
		</section>
		<section class="min-h-screen w-full snap-start relative py-16 px-8 md:p-32 flex flex-col gap-4 md:gap-8">
			<h1 class="uppercase text-6xl md:text-9xl font-black text-white">
				équipes
			</h1>
			<p class="text-base md:text-3xl font-medium normal-case md:w-2/3">
				Le <span class="font-black">NEON-DAWN</span> est limité à 100 uniques places.<br />
				Les équipes sont composées de <strong>3 à 6 personnes</strong>.<br />
				Chaque équipe dispose de <strong>10 satellites</strong> à contrôler.<br />
				Créativité en illimité.
			</p>
		</section>
		<section class="min-h-screen w-full snap-start relative py-16 px-8 md:p-32 flex flex-col gap-4 md:gap-8">
			<h1 class="uppercase text-6xl md:text-9xl font-black text-white text-ellipsis overflow-hidden">
				Récompenses
			</h1>
			<p class="text-base md:text-3xl font-medium normal-case md:w-2/3">
				Pour cette première édition du hackathon, gagnez des récompenses exclusives;
				Pins, trophées gagnants et trophées uniques.
			</p>
			{/* Ajouter les modèles 3D des trophées et des pins en texture noirs avec reflets */}
		</section>
		<section class="min-h-screen w-full flex flex-col gap-8 items-center text-lg justify-center snap-start relative">
			<p class="text-center">
				Si vous n'êtes pas déjà inscrit venez vous inscrire
			</p>
			<div class="px-4 py-2 bg-white hover:bg-white/75 text-ocean cursor-pointer select-none
			hover:font-black font-bold transition-[font-weight,background_color] uppercase text-2xl z-50 backdrop-blur-xs"
				onClick={() => innerNavigationDispatch({ callback: () => nav(env.base + "/inscription"), page: "blank" })}>
				S'inscrire
			</div>
		</section>
	</main>
}
