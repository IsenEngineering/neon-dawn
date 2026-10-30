'use client';

import { cn } from '@/lib/cn';
import { useNeon } from './neon-provider';
import { Button } from './ui';

export function RequestLog() {
	const { requests, clearRequests } = useNeon();

	return (
		<div className="flex flex-col gap-2">
			<div className="flex items-center justify-between">
				<p className="text-xs text-fd-muted-foreground">
					Requêtes HTTP envoyées par cette interface (le token est masqué).
				</p>
				<Button size="sm" variant="ghost" onClick={clearRequests} disabled={requests.length === 0}>
					Vider
				</Button>
			</div>
			{requests.length === 0 ? (
				<p className="py-6 text-center text-sm text-fd-muted-foreground">Aucune requête pour l'instant.</p>
			) : (
				<ul className="max-h-80 overflow-y-auto rounded-md border border-fd-border">
					{requests.map((r) => {
						const ok = r.status !== undefined && r.status < 400;
						return (
							<li key={r.id} className="flex flex-col gap-1 border-b border-fd-border px-3 py-2 text-xs last:border-b-0">
								<div className="flex items-center gap-2 font-mono">
									<span className="font-bold">{r.method}</span>
									<span className="min-w-0 flex-1 truncate">{r.url}</span>
									<span className={cn('font-bold', ok ? 'text-emerald-400' : 'text-red-400')}>{r.status ?? 'ERR'}</span>
									{r.durationMs !== undefined && <span className="text-fd-muted-foreground">{r.durationMs} ms</span>}
								</div>
								{r.body !== undefined && (
									<pre className="overflow-x-auto rounded bg-fd-background p-1.5">{JSON.stringify(r.body)}</pre>
								)}
								{r.response && (
									<pre className="max-h-24 overflow-auto whitespace-pre-wrap break-all rounded bg-fd-background p-1.5 text-fd-muted-foreground">
										{r.response}
									</pre>
								)}
							</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
