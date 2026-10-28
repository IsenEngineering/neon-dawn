import { Show } from "solid-js"
import { loading_progress } from "~/three/loading"

export default () => <section class="h-svh w-screen flex flex-col gap-32 items-center justify-center bg-black">
	<img src="/imgs/dither.png" loading="eager" class="w-80 h-80 animate-spin" style="animation-duration: 5s;" />
	<div class="flex flex-col items-center gap-8 w-64">
		<p class="text-white text-xs uppercase animate-pulse">
			Chargement{loading_progress() !== undefined ? ` ${Math.round(loading_progress()! * 100)}%` : ""}
		</p>
		<div class="w-full h-px bg-white/20 overflow-hidden">
			<Show when={loading_progress() !== undefined}
				fallback={<div class="h-full w-full bg-white animate-pulse"/>}>
				<div class="h-full bg-white transition-[width] duration-200" style={{ width: `${loading_progress()! * 100}%` }}/>
			</Show>
		</div>
	</div>
</section>
