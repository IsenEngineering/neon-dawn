import { createMemo, createSignal, For, useContext, type Signal } from "solid-js"
import { RenderingSettingsCtx, type RenderingSettingsStore } from "~/three/settings"
import OptionGroup, { btn, type OptionType } from "./option_group"

const NOTIFICATIONS_KEY = 'toggle-notification'

/** Option group backed by a rendering setting; refreshes the menu after each change. */
const rendering_option = <K extends keyof RenderingSettingsStore>(
	settings: RenderingSettingsStore,
	key: K,
	title: string,
	options: ReturnType<RenderingSettingsStore[K]['get']>[],
	refresh: () => void
): OptionType<any> => ({
	title,
	options,
	active: settings[key].get,
	onClick: async (value: any) => {
		await settings[key].set(value)
		refresh()
	}
})

export default ({ settings: [_settings, setSettings] }: { settings: Signal<boolean> }) => {
	const ctx = useContext(RenderingSettingsCtx)
	const [needToUpdate, setNeedToUpdate] = createSignal(false)

	const options = createMemo(async (): Promise<OptionType<any>[]> => {
		if (needToUpdate()) setNeedToUpdate(false)
		const settings = ctx()
		if (!settings) return []
		const refresh = () => setNeedToUpdate(true)

		return [
			rendering_option(settings, 'shader', "Shader", ['dither', 'bloom', 'shift'], refresh),
			rendering_option(settings, 'texture', "Format des textures", ['svg', 'webp'], refresh),
			rendering_option(settings, 'fov', "FOV", [65, 80, 95], refresh),
			rendering_option(settings, 'quality', "Qualité", [1, 2, 3], refresh),
			{
				title: "Notifications",
				options: ['Activées', 'Désactivées'],
				active: () => localStorage.getItem(NOTIFICATIONS_KEY) === 'false' ? 'Désactivées' : 'Activées',
				onClick: (v: string) => {
					if (v === 'Désactivées') localStorage.setItem(NOTIFICATIONS_KEY, 'false')
					else localStorage.removeItem(NOTIFICATIONS_KEY)
					refresh()
				}
			},
			rendering_option(settings, 'iss_quality', "Qualité ISS", ['fidèle', 'low poly'], refresh),

		]
	})

	return <section class="absolute top-0 left-0 w-full h-full flex items-center justify-center overflow-hidden"
		onClick={e => e.target.tagName === "SECTION" ? setSettings(false) : null}>
		<div class="p-4 md:p-8 border-white/25 border bg-black/25 backdrop-blur-lg
			w-full sm:w-lg h-full sm:h-auto sm:max-h-[90%] overflow-y-auto text-white flex flex-col gap-2">

			<h2 class="text-lg font-bold">Paramètres</h2>

			<div class="flex flex-row flex-wrap gap-8">
				<For each={options()}>
					{option => <OptionGroup {...option} />}
				</For>
			</div>
			<div class="flex gap-2 mt-auto sm:mt-2 justify-end">
				<button type="button" class={btn} onClick={() => {
					localStorage.clear()
					location.reload()
				}}>Reset</button>
				<button type="button" class={btn} onClick={() => setSettings(false)}>Fermer</button>
				<button type="button" class={btn} onClick={() => location.reload()}>Recharger la page</button>
			</div>
		</div>
	</section>
}
