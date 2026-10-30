'use client';

import { useState } from 'react';
import { LucideZap } from 'lucide-react';
import { api } from '@/lib/neon/api';
import { fmtVec } from '@/lib/neon/format';
import type { LaserHit, LaserResponse } from '@/lib/neon/types';
import { useNeon } from './neon-provider';
import { Button, Input } from './ui';

function describeHit(hit: LaserHit): { emoji: string; title: string; detail?: string } {
	switch (hit.kind) {
		case 'none':
			return { emoji: '🌌', title: 'Rien touché', detail: 'Le laser a atteint sa portée maximale (100 unités).' };
		case 'iss':
			return { emoji: '🛰️', title: "L'ISS est touchée" };
		case 'earth':
			return { emoji: '🌍', title: 'La Terre est touchée', detail: `Latitude ${hit.lat}°, longitude ${hit.lng}°` };
		case 'satellite':
			return { emoji: '🎯', title: 'Un satellite est touché', detail: `${hit.name} (équipe ${hit.team})` };
	}
}

export function LaserCard({ name }: { name: string }) {
	const { config, run, settings } = useNeon();
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [shot, setShot] = useState<{ id: number; res: LaserResponse } | null>(null);

	const fire = async () => {
		setBusy(true);
		const res = await run(() => api.laser(config, name, message || undefined));
		setBusy(false);
		if (res) setShot({ id: Date.now(), res });
	};

	const info = shot ? describeHit(shot.res.hit) : null;

	return (
		<div className="flex flex-col gap-4">
			<p className="text-sm text-fd-muted-foreground">
				Le satellite tire <strong>droit devant lui</strong>. Sans rotation, le laser part vers l'axe X négatif.
				Portée : 100 unités. Change la rotation pour viser.
			</p>
			<label className="flex flex-col gap-1 text-sm">
				<span className="font-medium">Message (optionnel)</span>
				<Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="ex : Bonjour" />
			</label>
			<div>
				<Button variant="primary" onClick={fire} disabled={busy} className="bg-pink-600 text-white hover:bg-pink-500">
					<LucideZap className="h-4 w-4" />
					Tirer
				</Button>
			</div>

			{shot && info && (
				<div key={shot.id} className="relative overflow-hidden rounded-lg border border-pink-500/40 bg-pink-500/5 p-4">
					<div className="neon-laser-flash pointer-events-none absolute inset-0 bg-pink-500/30" />
					<div className="relative flex items-start gap-3">
						<span className="text-3xl">{info.emoji}</span>
						<div className="min-w-0">
							<p className="font-semibold">{info.title}</p>
							{info.detail && <p className="text-sm text-fd-muted-foreground">{info.detail}</p>}
							<p className="mt-1 font-mono text-xs text-fd-muted-foreground">Point d'arrivée {fmtVec(shot.res.end, 3)}</p>
						</div>
					</div>
					{shot.res.hit.kind !== 'none' && (
						<p className="relative mt-3 rounded bg-fd-background px-2 py-1 font-mono text-sm">
							Réponse de la cible : « {shot.res.hit.message} »
						</p>
					)}
					{settings.expert && (
						<pre className="relative mt-3 overflow-x-auto rounded bg-fd-background p-2 text-xs">
							{JSON.stringify(shot.res, null, 2)}
						</pre>
					)}
				</div>
			)}
		</div>
	);
}
