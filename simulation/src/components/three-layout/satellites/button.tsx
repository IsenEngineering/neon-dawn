import { Signal } from "solid-js";

export default ({ satellites: [satellites, setSatellites] }: { satellites: Signal<boolean> }) => <div
	onClick={() => setSatellites(!satellites())}
	class={[
		"h-8 w-8 p-2 xl:h-12 xl:w-12 xl:p-3",
		"flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer",
		satellites() ? 'bg-white/30' : ''
	]}
	style="animation: fade-in 0.7s ease">
	<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
		class="fill-none stroke-2 stroke-white">
		<path d="m13.5 6.5-3.148-3.148a1.205 1.205 0 0 0-1.704 0L6.352 5.648a1.205 1.205 0 0 0 0 1.704L9.5 10.5" />
		<path d="M16.5 7.5 19 5" />
		<path d="m17.5 10.5 3.148 3.148a1.205 1.205 0 0 1 0 1.704l-2.296 2.296a1.205 1.205 0 0 1-1.704 0L13.5 14.5" />
		<path d="M9 21a6 6 0 0 0-6-6" />
		<path d="M9.352 10.648a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l4.296-4.296a1.205 1.205 0
		0 0 0-1.704l-2.296-2.296a1.205 1.205 0 0 0-1.704 0z" />
	</svg>
</div>
