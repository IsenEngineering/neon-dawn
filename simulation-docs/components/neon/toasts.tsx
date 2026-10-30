'use client';

import { cn } from '@/lib/cn';
import { useNeon } from './neon-provider';

export function Toasts() {
	const { toasts, dismissToast } = useNeon();
	return (
		<div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
			{toasts.map((t) => (
				<button
					key={t.id}
					onClick={() => dismissToast(t.id)}
					className={cn(
						'pointer-events-auto rounded-lg border px-3 py-2 text-left text-sm shadow-lg backdrop-blur',
						t.kind === 'success' && 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100',
						t.kind === 'error' && 'border-red-500/40 bg-red-950/90 text-red-100',
						t.kind === 'info' && 'border-fd-border bg-fd-popover text-fd-popover-foreground',
					)}
				>
					{t.text}
				</button>
			))}
		</div>
	);
}
