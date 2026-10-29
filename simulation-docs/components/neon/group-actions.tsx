'use client';

import { useState } from 'react';
import { api } from '@/lib/neon/api';
import { formationPositions, type Formation } from '@/lib/neon/format';
import type { TransformUpdate } from '@/lib/neon/types';
import { useNeon } from './neon-provider';
import { Button } from './ui';

const FORMATIONS: { id: Formation; label: string }[] = [
	{ id: 'circle', label: 'Cercle' },
	{ id: 'line', label: 'Ligne' },
	{ id: 'triangle', label: 'Triangle' },
];

export function GroupActions({ names }: { names: string[] }) {
	const { config, run } = useNeon();
	const [formation, setFormation] = useState<Formation>('circle');
	const [radius, setRadius] = useState(1.6);
	const [busy, setBusy] = useState(false);

	if (names.length === 0) return null;

	const sendAll = async (body: Record<string, TransformUpdate>, text: string) => {
		setBusy(true);
		await run(() => api.transforms(config, body), () => text);
		setBusy(false);
	};

	const form = async () => {
		const positions = formationPositions(formation, names.length, radius);
		const body: Record<string, TransformUpdate> = {};
		names.forEach((n, i) => (body[n] = { position: positions[i] }));
		await sendAll(body, `Formation « ${FORMATIONS.find((f) => f.id === formation)?.label} » appliquée à ${names.length} satellite(s).`);
	};

	const recenter = () => {
		const body: Record<string, TransformUpdate> = {};
		names.forEach((n) => (body[n] = { position: [0, 0, 0], rotation: [0, 0, 0] }));
		return sendAll(body, `${names.length} satellite(s) recentré(s).`);
	};

	const pingAll = async () => {
		setBusy(true);
		for (const n of names) {
			await run(() => api.ping(config, n));
		}
		setBusy(false);
	};

	return (
		<div className="flex flex-col gap-3 rounded-lg border border-fd-border bg-fd-background/50 p-3">
			<p className="text-sm font-medium">
				Actions groupées <span className="text-fd-muted-foreground">({names.length})</span>
			</p>
			<div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Formation">
				{FORMATIONS.map((f) => (
					<Button
						key={f.id}
						size="sm"
						variant={formation === f.id ? 'primary' : 'secondary'}
						role="radio"
						aria-checked={formation === f.id}
						onClick={() => setFormation(f.id)}
					>
						{f.label}
					</Button>
				))}
			</div>
			<label className="flex items-center gap-3 text-xs text-fd-muted-foreground">
				Rayon
				<input
					type="range"
					min={1.1}
					max={4}
					step={0.1}
					value={radius}
					onChange={(e) => setRadius(parseFloat(e.target.value))}
					className="flex-1 accent-[var(--color-fd-primary)]"
				/>
				<span className="w-8 font-mono">{radius.toFixed(1)}</span>
			</label>
			<div className="flex flex-wrap gap-1.5">
				<Button size="sm" variant="primary" disabled={busy} onClick={form}>
					Former
				</Button>
				<Button size="sm" disabled={busy} onClick={pingAll}>
					Ping tous
				</Button>
				<Button size="sm" disabled={busy} onClick={recenter}>
					Recentrer
				</Button>
			</div>
			<p className="text-xs text-fd-muted-foreground">
				Une seule requête pour tous les satellites : si l'un d'eux n'existe plus, aucun n'est modifié.
			</p>
		</div>
	);
}
