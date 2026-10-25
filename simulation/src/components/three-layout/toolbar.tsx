import type { JSX } from "@solidjs/web"

/** Shared look of the square buttons in the top-right toolbar. */
export const toolbar_button_class = "h-8 w-8 p-2 xl:h-12 xl:w-12 xl:p-3 flex items-center justify-center " +
	"hover:bg-white/25 transition-colors cursor-pointer"

export const FADE_IN = "animation: fade-in 0.7s ease"

/** 24x24 outlined svg used inside toolbar buttons. */
export const ToolbarIcon = (props: { children: JSX.Element }) => <svg viewBox="0 0 24 24"
	stroke-linecap="round" stroke-linejoin="round" class="fill-none stroke-2 h-4 w-4 xl:w-6 xl:h-6 stroke-white">
	{props.children}
</svg>
