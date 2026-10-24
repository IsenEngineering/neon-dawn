import { createMemo, createSignal, For, useContext, type Signal } from "solid-js"
import { RenderingSettingsCtx } from "~/three/component"

const btn = "px-3 py-1 border hover:bg-white/25 transition-colors cursor-pointer"

type OptionType<T> = {
	title: string,
	options: T[],
	active: () => T,
	onClick: (value: T) => void | Promise<void>
}

const OptionGroup = <T extends (string | number)>(props: OptionType<T>) => <div class="flex flex-col gap-2">
	<h3 class="font-semibold">{props.title}</h3>
	<div class="flex flex-wrap gap-2">
		{props.options.map(option => <button type="button"
			onClick={async () => props.onClick && await props.onClick(option)}
			class={[
				btn,
				props.active() === option
					? 'bg-black/25 border-white'
					: 'bg-white/10 border-white/50'
			]}>
			{option}
		</button>)}
	</div>
</div>

export const SettingsMenu = ({ settings: [_settings, setSettings] }: { settings: Signal<boolean> }) => {
	const ctx = useContext(RenderingSettingsCtx)
	const [needToUpdate, setNeedToUpdate] = createSignal(false)

	const options = createMemo(async () => {
		if(needToUpdate()) setNeedToUpdate(false)
		const settings = ctx()
		if(!settings) return []
		return [
			{
				title: "Shader",
				options: ['dither', 'bloom'] as ('dither' | 'bloom')[],
				active: settings.shader.get,
				onClick: async v => {
					await settings.shader.set(v)
					setNeedToUpdate(true)
				}
			},
			{
				title: "Format des textures",
				options: ['svg', 'webp'] as ('svg' | 'webp')[],
				active: settings.texture.get,
				onClick: async v => {
					await settings.texture.set(v)
					setNeedToUpdate(true)
				}
			},
			{
				title: "FOV",
				options: [65, 80, 95],
				active: settings.fov.get,
				onClick: async v => {
					await settings.fov.set(v)
					setNeedToUpdate(true)
				}
			},
			{
				title: "Qualité",
				options: [1, 2, 3],
				active: settings.quality.get,
				onClick: async v => {
					await settings.quality.set(v)
					setNeedToUpdate(true)
				}
			},
			{
				title: "Notifications",
				options: ['Activées', 'Désactivées'],
				active: () => localStorage.getItem('toggle-notification') === 'false' ? 'Désactivées' : 'Activées',
				onClick: async v => {
					if (v === 'Désactivées') localStorage.setItem('toggle-notification', 'false')
					else localStorage.removeItem('toggle-notification')
					setNeedToUpdate(true)
				}
			}
		] as OptionType<any>[]
	})

	return <section class="absolute top-0 left-0 w-full h-full flex items-center justify-center overflow-hidden"
		onClick={e => e.target.tagName === "SECTION" ? setSettings(false) : null}>
		<div class="p-4 md:p-8 border-white/25 border bg-black/25 backdrop-blur-lg
			w-full sm:w-lg h-full sm:h-auto sm:max-h-[90%] overflow-y-auto text-white flex flex-col gap-2">

			<h2 class="text-lg font-bold">Paramètres</h2>

			<div class="flex flex-row flex-wrap gap-8">
				<For each={options()}>
					{
						option => <OptionGroup {...option} />
					}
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

export default ({ settings: [_settings, setSettings] }: { settings: Signal<boolean> }) => <div class="h-8 w-8 p-2 xl:h-12 xl:w-12 xl:p-3
	flex items-center justify-center hover:bg-white/25 transition-colors cursor-pointer"
	style="animation: fade-in 0.7s ease"
	onClick={() => setSettings(true)}>
	<svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
		class="fill-none stroke-2 stroke-white">
		<path d="M11 10.27 7 3.34" /><path d="m11 13.73-4 6.93" />
		<path d="M12 22v-2" /><path d="M12 2v2" />
		<path d="M14 12h8" /><path d="m17 20.66-1-1.73" />
		<path d="m17 3.34-1 1.73" /><path d="M2 12h2" />
		<path d="m20.66 17-1.73-1" /><path d="m20.66 7-1.73 1" />
		<path d="m3.34 17 1.73-1" /><path d="m3.34 7 1.73 1" />
		<circle cx="12" cy="12" r="2" />
		<circle cx="12" cy="12" r="8" />
	</svg>
</div>
