import { lazy, Loading } from 'solid-js';
import './root.css';
import { createRouter } from '@solidjs/router';

const Three = lazy(() => import("~/three/component"))
const Router = createRouter({
	routes: [
		{
			component: lazy(() => import("./routes/layout")),
			children: [
				{
					path: "/",
					component: lazy(() => import("./routes/accueil"))
				},
				{
					path: "/inscription",
					component: lazy(() => import("./routes/inscription"))
				},
				{
					path: "/ticket",
					component: lazy(() => import("./routes/ticket"))
				},
			]
		}
	],
	preloadLinks: false,
})

export default function Root() {
	return <Loading>
		<div class="bg-black text-white min-h-dvh min-w-screen relative overflow-auto">
			<Router/>
			<Three/>
		</div>
	</Loading>
}
