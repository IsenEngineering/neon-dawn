import { lazy, Loading } from 'solid-js';
import './root.css';
import { createRouter } from '@solidjs/router';
import env from "@config";

const Three = lazy(() => import("~/three/component"))
const Router = createRouter({
	base: "/",
	routes: [
		{
			path: env.base,
			component: lazy(() => import("./routes/layout")),
			children: [
				{
					path: "/*",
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
					path: "/manage-ticket/:id",
					component: lazy(() => import("./routes/tickets/manage-ticket"))
				},
				{
					path: "/concept",
					component: lazy(() => import("./routes/concept"))
				},
				{
					path: "/admin",
					component: lazy(() => import("./routes/admin/admin"))
				},
				{
					path: "/equipes",
					component: lazy(() => import("./routes/equipes/creer"))
				},
				{
					path: "/equipes/rejoindre",
					component: lazy(() => import("./routes/equipes/rejoindre"))
				},
				{
					path: "/equipes/espace",
					component: lazy(() => import("./routes/equipes/espace"))
				},
				{
					path: "/equipes/espace/:id",
					component: lazy(() => import("./routes/equipes/espace"))
				}
			]
		}
	],
	preloadLinks: false,
})

export default function Root() {
	return <Loading>
		<div class="bg-black text-white min-h-dvh min-w-screen relative overflow-auto">
			<Three />
			<div class="relative z-10 group">
				<Router/>
			</div>
		</div>
	</Loading>
}
