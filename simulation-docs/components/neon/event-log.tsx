'use client';

import { cn } from '@/lib/cn';
import { EVENT_LABELS, describeEvent } from '@/lib/neon/events';
import { useNeon } from './neon-provider';
import { Button } from './ui';

const time = (at: number) => new Date(at).toLocaleTimeString('fr-FR');

export function EventLog() {
	const { events, clearEvents, settings } = useNeon();

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between">
				<p className="text-xs text-fd-muted-foreground">
					Évènements de <strong>toute la simulation</strong> (toutes les équipes), du plus récent au plus ancien.
				</p>
				<Button size="sm" variant="ghost" onClick={clearEvents} disabled={events.length === 0}>
					Vider
				</Button>
			</div>
			{events.length === 0 ? (
				<p className="py-6 text-center text-sm text-fd-muted-foreground">En attente d'évènements…</p>
			) : (
				<ul className="max-h-80 overflow-y-auto rounded-md border border-fd-border">
					{events.map(({ id, at, event }) => {
						const label = EVENT_LABELS[event[0]];
						return (
							<li key={id} className="flex flex-col gap-0.5 border-b border-fd-border px-3 py-1.5 last:border-b-0">
								<div className="flex items-center gap-2 text-sm">
									<span className="font-mono text-xs text-fd-muted-foreground">{time(at)}</span>
									<span className={cn('w-16 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-semibold', label.className)}>
										{label.label}
									</span>
									<span className="min-w-0 flex-1 truncate">{describeEvent(event)}</span>
								</div>
								{settings.expert && (
									<code className="block overflow-x-auto whitespace-nowrap pl-1 text-xs text-fd-muted-foreground">
										{JSON.stringify(event)}
									</code>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
