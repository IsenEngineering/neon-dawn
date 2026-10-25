import type { Signal } from "solid-js"
import { FADE_IN, ToolbarIcon, toolbar_button_class } from "./toolbar"

export default ({ expanded: [expanded, setExpanded] }: { expanded: Signal<boolean> }) => <div
	class={toolbar_button_class}
	style={FADE_IN}
	title={expanded() ? 'Réduire (R)' : 'Agrandir (R)'}
	onClick={() => setExpanded(!expanded())}>
	<ToolbarIcon>
		<path d="m16 18 6-6-6-6" style={expanded() ? 'transform: scaleX(-1);transform-origin: 76% 0;' : ''} />
		<path d="m8 6-6 6 6 6" style={expanded() ? 'transform: scaleX(-1);transform-origin: 24% 0;' : ''} />
	</ToolbarIcon>
</div>
