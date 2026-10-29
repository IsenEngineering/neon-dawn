'use client';

import { useState } from 'react';
import { LucideRadio, LucideTrash2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { api } from '@/lib/neon/api';
import { rgbToHex } from '@/lib/neon/format';
import type { Satellite } from '@/lib/neon/types';
import { CustomizeForm } from './customize-form';
import { LaserCard } from './laser-card';
import { ProgramEditor } from './program-editor';
import { Led } from './led';
import { useNeon } from './neon-provider';
import { TransformForm } from './transform-form';
import { Button, Panel } from './ui';

type Tab = 'pilot' | 'code' | 'look' | 'laser';

const TABS: { id: Tab; label: string }[] = [
	{ id: 'pilot', label: 'Pilotage' },
	{ id: 'code', label: 'Programme' },
	{ id: 'look', label: 'Apparence' },
	{ id: 'laser', label: 'Laser' },
];

export function SatellitePanel({
	satellite,
	onRenamed,
	onDeleted,
}: {
	satellite: Satellite;
	onRenamed: (name: string) => void;
	onDeleted: () => void;
}) {
	const { config, run, fleet, ownTeam } = useNeon();
	const [tab, setTab] = useState<Tab>('pilot');
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [busy, setBusy] = useState(false);

	const hex = rgbToHex(satellite.color);
	const live = ownTeam ? fleet[ownTeam]?.[satellite.name] : undefined;

	const ping = async () => {
		setBusy(true);
		await run(() => api.ping(config, satellite.name), () => `Ping envoyé depuis ${satellite.name}.`);
		setBusy(false);
	};

	const remove = async () => {
		setBusy(true);
		const res = await run(() => api.remove(config, satellite.name), () => `${satellite.name} supprimé définitivement.`);
		setBusy(false);
		setConfirmDelete(false);
		if (res !== undefined) onDeleted();
	};

	return (
		<Panel
			title={
				<span className="flex items-center gap-3">
					<Led color={hex} pingedAt={live?.pingedAt} size={18} />
					<span className="font-mono text-lg">{satellite.name}</span>
				</span>
			}
			actions={
				<div className="flex items-center gap-2">
					<Button size="sm" onClick={ping} disabled={busy} title="Fait pulser la LED chez tous les spectateurs">
						<LucideRadio className="h-3.5 w-3.5" />
						PING
					</Button>
					{confirmDelete ? (
						<>
							<Button size="sm" variant="danger" onClick={remove} disabled={busy}>
								Supprimer pour de bon
							</Button>
							<Button size="sm" variant="ghost" onClick={() => setConfirmDelete(false)}>
								Annuler
							</Button>
						</>
					) : (
						<Button size="sm" variant="ghost" onClick={() => setConfirmDelete(true)} aria-label="Supprimer">
							<LucideTrash2 className="h-3.5 w-3.5" />
						</Button>
					)}
				</div>
			}
		>
			<div role="tablist" className="mb-5 flex gap-1 border-b border-fd-border">
				{TABS.map((t) => (
					<button
						key={t.id}
						role="tab"
						aria-selected={tab === t.id}
						onClick={() => setTab(t.id)}
						className={cn(
							'-mb-px border-b-2 px-3 py-1.5 text-sm font-medium transition-colors',
							tab === t.id
								? 'border-fd-primary text-fd-foreground'
								: 'border-transparent text-fd-muted-foreground hover:text-fd-foreground',
						)}
					>
						{t.label}
					</button>
				))}
			</div>

			{tab === 'pilot' && (
				<TransformForm
					key={`${satellite.name}|${satellite.position.join()}|${satellite.rotation.join()}`}
					satellite={satellite}
				/>
			)}
			{tab === 'code' && <ProgramEditor key={satellite.name} satellite={satellite} />}
			{tab === 'look' && (
				<CustomizeForm
					key={`${satellite.name}|${satellite.color.join()}`}
					satellite={satellite}
					onRenamed={onRenamed}
				/>
			)}
			{tab === 'laser' && <LaserCard name={satellite.name} />}
		</Panel>
	);
}
