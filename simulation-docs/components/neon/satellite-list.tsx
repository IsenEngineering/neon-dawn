'use client';

import { cn } from '@/lib/cn';
import { fmtVec, rgbToHex } from '@/lib/neon/format';
import type { Satellite } from '@/lib/neon/types';
import { Led } from './led';
import { useNeon } from './neon-provider';
import { useProgram } from './use-program';

function ProgramBadge({ name }: { name: string }) {
	const [, snap] = useProgram(name);
	if (snap.status === 'idle') return null;
	return (
		<span
			title={snap.status === 'running' ? 'Un programme pilote ce satellite' : 'Le programme s’est arrêté sur une erreur'}
			className={cn(
				'shrink-0 rounded px-1.5 py-0.5 text-xs font-semibold',
				snap.status === 'running' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400',
			)}
		>
			{snap.status === 'running' ? '▶ prog' : 'erreur'}
		</span>
	);
}

interface Props {
	satellites: Satellite[];
	selected: string | null;
	checked: Set<string>;
	onSelect: (name: string) => void;
	onToggleCheck: (name: string) => void;
	onToggleAll: () => void;
}

export function SatelliteList({ satellites, selected, checked, onSelect, onToggleCheck, onToggleAll }: Props) {
	const { fleet, ownTeam } = useNeon();

	if (satellites.length === 0) {
		return (
			<p className="rounded-md border border-dashed border-fd-border px-3 py-6 text-center text-sm text-fd-muted-foreground">
				Aucun satellite pour l'instant. Crée le premier ci-dessus !
			</p>
		);
	}

	const allChecked = checked.size === satellites.length;

	return (
		<div className="flex flex-col gap-1.5">
			<label className="flex items-center gap-2 px-1 text-xs text-fd-muted-foreground">
				<input type="checkbox" checked={allChecked} onChange={onToggleAll} />
				Tout sélectionner pour les actions groupées
			</label>
			<ul className="flex flex-col gap-1.5">
				{satellites.map((sat) => {
					const live = ownTeam ? fleet[ownTeam]?.[sat.name] : undefined;
					const hex = rgbToHex(sat.color);
					const isSelected = selected === sat.name;
					return (
						<li key={sat.name}>
							<div
								className={cn(
									'flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors',
									isSelected ? 'border-fd-primary bg-fd-accent' : 'border-fd-border hover:bg-fd-accent/50',
								)}
							>
								<input
									type="checkbox"
									aria-label={`Sélectionner ${sat.name} pour les actions groupées`}
									checked={checked.has(sat.name)}
									onChange={() => onToggleCheck(sat.name)}
								/>
								<button
									type="button"
									onClick={() => onSelect(sat.name)}
									className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
								>
									<Led color={hex} pingedAt={live?.pingedAt} />
									<span className="min-w-0 flex-1">
										<span className="block font-mono text-sm font-semibold">{sat.name}</span>
										<span className="block truncate text-xs text-fd-muted-foreground">
											pos {fmtVec(sat.position)}
										</span>
									</span>
									<ProgramBadge name={sat.name} />
								</button>
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
