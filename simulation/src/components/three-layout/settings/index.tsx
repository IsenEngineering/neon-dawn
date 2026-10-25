import type { Signal } from "solid-js"
import { FADE_IN, ToolbarIcon, toolbar_button_class } from "../toolbar"

export { default as SettingsMenu } from "./menu"

export default ({ settings: [_settings, setSettings] }: { settings: Signal<boolean> }) => <div
	class={toolbar_button_class}
	style={FADE_IN}
	onClick={() => setSettings(true)}>
	<ToolbarIcon>
		<path d="M11 10.27 7 3.34" /><path d="m11 13.73-4 6.93" />
		<path d="M12 22v-2" /><path d="M12 2v2" />
		<path d="M14 12h8" /><path d="m17 20.66-1-1.73" />
		<path d="m17 3.34-1 1.73" /><path d="M2 12h2" />
		<path d="m20.66 17-1.73-1" /><path d="m20.66 7-1.73 1" />
		<path d="m3.34 17 1.73-1" /><path d="m3.34 7 1.73 1" />
		<circle cx="12" cy="12" r="2" />
		<circle cx="12" cy="12" r="8" />
	</ToolbarIcon>
</div>
