'use client';

import { toCssColor } from '@/lib/neon/format';

/** LED qui pulse à chaque ping (l'animation redémarre quand `pingedAt` change). */
export function Led({ color, pingedAt, size = 14 }: { color: string; pingedAt?: number; size?: number }) {
	const css = toCssColor(color);
	return (
		<span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
			{pingedAt && (
				<span
					key={pingedAt}
					className="neon-led-pulse absolute inset-0 rounded-full"
					style={{ backgroundColor: css }}
				/>
			)}
			<span
				className="relative inline-block rounded-full border border-white/20"
				style={{ width: size, height: size, backgroundColor: css, boxShadow: `0 0 ${size / 2}px ${css}99` }}
			/>
		</span>
	);
}
