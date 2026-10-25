export const Trace = (props: { full: boolean, onClick: () => void }) => <svg
	viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	onClick={props.onClick}
	class="fill-none stroke-white h-6 w-6 p-1 hover:bg-white/25 transition-colors"
	stroke-width={props.full ? "3" : "1"}>
	<path d="m15.194 13.707 3.814 1.86-1.86 3.814" />
	<path d="M16.47214 7.52786 A 5 10 0 1 0 13 21.79796" />
	<path d="M21.79796 11 A 10 5 0 1 0 19 15.57071" />
</svg>

export const Focus = (props: { full: boolean, onClick: () => void }) => <svg
	onClick={props.onClick}
	viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white h-6 w-6 p-1 hover:bg-white/25 transition-colors">
	<path d="M12 12v5.5" />
	<path d="M17 3h2a2 2 0 012 2v2" />
	<path d="M21 17v2a2 2 0 01-2 2h-2" />
	<path d="M3 7V5a2 2 0 012-2h2" />
	<path d="M7 21H5a2 2 0 01-2-2v-2" />
	<path d="M7.264 9.252 12 12l4.737-2.748" />
	<path class="transition-colors"
		fill={props.full ? 'white' : 'none'} d="M7.995 8.514A2 2 0 007 10.244v3.516a2 2 0 00.996 1.73l3
		1.74a2 2 0 002.008 0l3-1.74A2 2 0 0017 13.76v-3.517a2 2 0 00-.995-1.73l-3-1.742a2 2 0 00-1.892-.064z" />
</svg>

export const All = (props: { full: boolean }) => <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white *:transition-colors">
	<path fill={props.full ? '#FFF' : ''} d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7
	4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
</svg>

export const Earth = (props: { full: boolean }) => <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"
	class="fill-none stroke-2 stroke-white *:transition-colors">
	<path fill={props.full ? '#FFF' : ''} d="M21.54 15H17a2 2 0 0 0-2 2v4.54" />
	<path fill={props.full ? '#FFF' : ''} d="M7 3.34V5a3 3 0 0 0 3 3a2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17" />
	<path fill={props.full ? '#FFF' : ''} d="M11 21.95V18a2 2 0 0 0-2-2a2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05" />
	<circle cx="12" cy="12" r="10" />
</svg>
