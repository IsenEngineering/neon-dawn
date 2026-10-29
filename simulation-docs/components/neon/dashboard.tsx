'use client';

import { useMemo, useState } from 'react';
import { LucideLogOut, LucideRefreshCw } from 'lucide-react';
import { cn } from '@/lib/cn';
import { MAX_SATELLITES } from '@/lib/neon/format';
import { CreateSatellite } from './create-satellite';
import { EventLog } from './event-log';
import { FleetView } from './fleet-view';
import { GroupActions } from './group-actions';
import { useNeon, type ConnectionStatus } from './neon-provider';
import { RequestLog } from './request-log';
import { SatelliteList } from './satellite-list';
import { SatellitePanel } from './satellite-panel';
import { Button, Panel } from './ui';

const CONNECTION_LABEL: Record<ConnectionStatus, { text: string; dot: string }> = {
	open: { text: 'En direct', dot: 'bg-emerald-400' },
	connecting: { text: 'Connexion…', dot: 'bg-amber-400 animate-pulse' },
	error: { text: 'Déconnecté', dot: 'bg-red-500' },
};

type BottomTab = 'events' | 'fleet' | 'requests';

export function Dashboard() {
	const { mine, mineLoading, mineError, refreshMine, connection, settings, updateSettings, forgetToken } = useNeon();

	const [selected, setSelected] = useState<string | null>(null);
	const [checked, setChecked] = useState<Set<string>>(new Set());
	const [bottom, setBottom] = useState<BottomTab>('events');

	const satellites = useMemo(() => mine ?? [], [mine]);
	const currentName =
		selected && satellites.some((s) => s.name === selected) ? selected : (satellites[0]?.name ?? null);
	const current = satellites.find((s) => s.name === currentName) ?? null;
	const checkedNames = satellites.filter((s) => checked.has(s.name)).map((s) => s.name);

	const toggleCheck = (name: string) =>
		setChecked((prev) => {
			const next = new Set(prev);
			if (next.has(name)) next.delete(name);
			else next.add(name);
			return next;
		});
	const toggleAll = () =>
		setChecked(checkedNames.length === satellites.length ? new Set() : new Set(satellites.map((s) => s.name)));

	const status = CONNECTION_LABEL[connection];
	const bottomTabs: { id: BottomTab; label: string }[] = [
		{ id: 'events', label: 'Journal en direct' },
		{ id: 'fleet', label: 'Toute la flotte' },
		...(settings.expert ? [{ id: 'requests' as const, label: 'Requêtes' }] : []),
	];
	const activeBottom = bottomTabs.some((t) => t.id === bottom) ? bottom : 'events';

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h1 className="text-2xl font-black tracking-tight">Centre de contrôle</h1>
					<p className="flex items-center gap-2 text-sm text-fd-muted-foreground">
						<span className={cn('inline-block h-2 w-2 rounded-full', status.dot)} />
						{status.text}
						<span aria-hidden>·</span>
						{satellites.length}/{MAX_SATELLITES} satellites
					</p>
				</div>
				<div className="flex flex-wrap items-center gap-2">
					<label className="flex cursor-pointer items-center gap-2 text-sm">
						<input
							type="checkbox"
							checked={settings.expert}
							onChange={(e) => updateSettings({ expert: e.target.checked })}
						/>
						Mode expert (JSON brut)
					</label>
					<Button size="sm" onClick={() => void refreshMine()} disabled={mineLoading} title="Recharger la liste">
						<LucideRefreshCw className={cn('h-3.5 w-3.5', mineLoading && 'animate-spin')} />
						Actualiser
					</Button>
					<Button size="sm" variant="ghost" onClick={forgetToken} title="Oublier le token de ce navigateur">
						<LucideLogOut className="h-3.5 w-3.5" />
						Oublier le token
					</Button>
				</div>
			</div>

			{mineError && (
				<div role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
					{mineError}
				</div>
			)}

			<div className="grid gap-5 lg:grid-cols-[22rem_1fr]">
				<div className="flex flex-col gap-5">
					<Panel title="Mes satellites">
						<div className="flex flex-col gap-4">
							<CreateSatellite
								count={satellites.length}
								onCreated={(name) => setSelected(name)}
							/>
							<hr className="border-fd-border" />
							{mine === null && !mineError ? (
								<p className="py-4 text-center text-sm text-fd-muted-foreground">Chargement…</p>
							) : (
								<SatelliteList
									satellites={satellites}
									selected={currentName}
									checked={new Set(checkedNames)}
									onSelect={setSelected}
									onToggleCheck={toggleCheck}
									onToggleAll={toggleAll}
								/>
							)}
							<GroupActions names={checkedNames} />
						</div>
					</Panel>
				</div>

				<div className="min-w-0">
					{current ? (
						<SatellitePanel
							satellite={current}
							onRenamed={setSelected}
							onDeleted={() => setSelected(null)}
						/>
					) : (
						<Panel>
							<div className="py-12 text-center text-sm text-fd-muted-foreground">
								<p className="text-lg font-semibold text-fd-foreground">Aucun satellite sélectionné</p>
								<p className="mt-1">Crée un satellite pour commencer à le piloter.</p>
							</div>
						</Panel>
					)}
				</div>
			</div>

			<Panel className="min-w-0">
				<div role="tablist" className="mb-4 flex gap-1 border-b border-fd-border">
					{bottomTabs.map((t) => (
						<button
							key={t.id}
							role="tab"
							aria-selected={activeBottom === t.id}
							onClick={() => setBottom(t.id)}
							className={cn(
								'-mb-px border-b-2 px-3 py-1.5 text-sm font-medium transition-colors',
								activeBottom === t.id
									? 'border-fd-primary text-fd-foreground'
									: 'border-transparent text-fd-muted-foreground hover:text-fd-foreground',
							)}
						>
							{t.label}
						</button>
					))}
				</div>
				{activeBottom === 'events' && <EventLog />}
				{activeBottom === 'fleet' && <FleetView />}
				{activeBottom === 'requests' && <RequestLog />}
			</Panel>
		</div>
	);
}
