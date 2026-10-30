'use client';

import { cn } from '@/lib/cn';
import { fmtVec } from '@/lib/neon/format';
import { Led } from './led';
import { useNeon } from './neon-provider';

export function FleetView() {
	const { fleet, ownTeam } = useNeon();
	const teams = Object.entries(fleet).filter(([, sats]) => Object.keys(sats).length > 0);

	if (teams.length === 0) {
		return <p className="py-6 text-center text-sm text-fd-muted-foreground">Aucun satellite dans la simulation.</p>;
	}

	return (
		<div className="flex max-h-96 flex-col gap-4 overflow-y-auto">
			{teams.map(([team, sats]) => (
				<div key={team}>
					<h3 className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
						{team}
						{team === ownTeam && (
							<span className="rounded bg-fd-primary px-1.5 py-0.5 text-xs text-fd-primary-foreground">mon équipe</span>
						)}
						<span className="text-xs font-normal text-fd-muted-foreground">{Object.keys(sats).length} satellite(s)</span>
					</h3>
					<table className="w-full text-left text-sm">
						<thead className="text-xs text-fd-muted-foreground">
							<tr>
								<th className="py-1 pr-2 font-medium">Nom</th>
								<th className="py-1 pr-2 font-medium">Position</th>
								<th className="py-1 font-medium">Rotation (rad)</th>
							</tr>
						</thead>
						<tbody>
							{Object.values(sats).map((s) => (
								<tr key={s.name} className={cn('border-t border-fd-border', team === ownTeam && 'bg-fd-accent/40')}>
									<td className="py-1 pr-2">
										<span className="flex items-center gap-2 font-mono">
											<Led color={s.color} pingedAt={s.pingedAt} size={10} />
											{s.name}
										</span>
									</td>
									<td className="py-1 pr-2 font-mono text-xs">{fmtVec(s.position, 3)}</td>
									<td className="py-1 font-mono text-xs">{fmtVec(s.rotation, 3)}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			))}
		</div>
	);
}
