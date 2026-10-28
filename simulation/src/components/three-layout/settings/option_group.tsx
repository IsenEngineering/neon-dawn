export const btn = "px-3 py-1 border hover:bg-white/25 transition-colors cursor-pointer"

export type OptionType<T> = {
	title: string,
	options: T[],
	active: () => T,
	onClick: (value: T) => void | Promise<void>
}

export default <T extends (string | number)>(props: OptionType<T>) => <div class="flex flex-col gap-2">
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
