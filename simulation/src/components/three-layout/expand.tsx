import type { Signal } from "solid-js";

export default ({ expanded: [expanded, setExpanded] }: { expanded: Signal<boolean> }) => <div
	class="h-8 w-8 p-2 xl:h-12 xl:w-12 xl:p-3
	flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
	style="animation: fade-in 0.7s ease"
	title={ expanded() ? 'Réduire (R)' : 'Agrandir (R)' }
	onClick={() => setExpanded(!expanded())}>
	<svg
		viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"
		class="fill-none stroke-2 stroke-white">
		<path d="m16 18 6-6-6-6" style={expanded() ? 'transform: scaleX(-1);transform-origin: 76% 0;' : ''} />
		<path d="m8 6-6 6 6 6"  style={expanded() ? 'transform: scaleX(-1);transform-origin: 24% 0;' : ''} />
	</svg>
</div>
