import { lazy, Loading } from 'solid-js';
import './root.css';
import { createRouter } from '@solidjs/router';
import AppLoading from './components/app_loading';

const Router = createRouter({
	routes: [
		{
			component: lazy(() => import("./routes/layout")),
			children: [
				{
					path: "/*",
					component: lazy(() => import('./routes/index'))
				}
			]
		}
	],
	preloadLinks: false,
})

export default function Root() {
	return <Loading fallback={<AppLoading/>}>
		<Router/>
	</Loading>
}
