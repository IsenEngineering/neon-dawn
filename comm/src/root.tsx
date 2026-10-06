import { lazy, Loading } from 'solid-js';
import './root.css';
import { createRouter } from '@solidjs/router';
import env from "@config";

const Three = lazy(() => import("~/three/component"))
const Router = createRouter({
	routes: [
		{
			path: env.base,
			component: lazy(() => import("./routes/layout")),
			children: [
				{
					path: "/",
					component: lazy(() => import("./routes/accueil"))
				},
				{
					path: "/inscription",
					component: lazy(() => import("./routes/tickets/inscription"))
				},
				{
					path: "/ticket/:id",
					component: lazy(() => import("./routes/tickets/ticket"))
				},
				{
					path: "/gestion-ticket/:id",
					component: lazy(() => import("./routes/tickets/manage-ticket"))
				},
				{
					path: "/equipes",
					component: lazy(() => import("./routes/equipes/mod"))
				},
				{
					path: "/equipes/rejoindre",
					component: lazy(() => import("./routes/equipes/modRejoindre"))
				},
				{
					path: "/equipes/espace",
					component: lazy(() => import("./routes/equipes/espaceEquipe"))
				},
			]
		}
	],
	preloadLinks: false,
})

export default function Root() {
	return <Loading>
		<div class="bg-black text-white min-h-dvh min-w-screen relative overflow-auto">
			<Three />
			<div class="relative z-10">
				<Router/>
			</div>
			<div class="absolute bottom-4 right-4
				bg-orange-500 text-white z-50 px-4 py-2 text-sm uppercase font-black">
				Teaser privée / ne pas partager
			</div>
		</div>
	</Loading>
}
