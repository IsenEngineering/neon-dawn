'use client';

import { useEffect, useState } from 'react';
import { LucideTrophy } from 'lucide-react';
import { cn } from '@/lib/cn';
import { POINTS_PAR_DEFI } from '@/lib/neon/challenge-points';
import { ouvrirClassement, type ClassementStatus, type Entree } from '@/lib/neon/leaderboard';
import { Panel } from './ui';

const CONNECTION_LABEL: Record<ClassementStatus, { text: string; dot: string }> = {
	open: { text: 'En direct', dot: 'bg-emerald-400' },
	connecting: { text: 'Connexion…', dot: 'bg-amber-400 animate-pulse' },
	error: { text: 'Déconnecté', dot: 'bg-red-500' },
};

/** Ordre visuel du podium : 2e à gauche, 1er au centre, 3e à droite. */
const PODIUM: { rang: number; hauteur: string; style: string }[] = [
	{ rang: 2, hauteur: 'h-28', style: 'border-slate-300 bg-slate-300/10 text-slate-300' },
	{ rang: 1, hauteur: 'h-40', style: 'border-amber-400 bg-amber-400/10 text-amber-300' },
	{ rang: 3, hauteur: 'h-20', style: 'border-orange-400 bg-orange-400/10 text-orange-400' },
];

/** Champ d'étoiles décoratif. Positions déterministes pour rester identiques côté serveur et client. */
function Etoiles() {
	const etoiles = Array.from({ length: 48 }, (_, i) => ({
		left: `${(i * 37) % 100}%`,
		top: `${(i * 53) % 100}%`,
		taille: 1 + (i % 3),
		delai: `${((i * 0.7) % 3).toFixed(1)}s`,
	}));
	return (
		<div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
			{etoiles.map((etoile, i) => (
				<span
					key={i}
					className="absolute animate-pulse rounded-full bg-white"
					style={{
						left: etoile.left,
						top: etoile.top,
						width: etoile.taille,
						height: etoile.taille,
						animationDelay: etoile.delai,
						opacity: 0.4 + (i % 4) * 0.2,
						boxShadow: etoile.taille > 2 ? '0 0 6px 1px rgba(255,255,255,0.6)' : undefined,
					}}
				/>
			))}
		</div>
	);
}


function codeDefi(numero: number): string {
	return `0x${numero.toString(16).toUpperCase().padStart(2, '0')}`;
}

export function LeaderboardView() {
	const [classement, setClassement] = useState<Entree[] | null>(null);
	const [status, setStatus] = useState<ClassementStatus>('connecting');

	useEffect(() => ouvrirClassement(setClassement, setStatus), []);

	const classementPondere = classement?.map((e) => ({
		...e,
		points: e.challenges.reduce((total, numero) => total + (POINTS_PAR_DEFI[numero] ?? 1), 0),
	})).sort((a, b) => b.points - a.points || a.team_id.localeCompare(b.team_id));
	if (classementPondere) {
		let rang = 0;
		let pointsPrecedents: number | undefined;
		classementPondere.forEach((e, index) => {
			if (e.points !== pointsPrecedents) {
				rang = index + 1;
				pointsPrecedents = e.points;
			}
			e.rang = rang;
		});
	}

	const podium = classementPondere?.filter((e) => e.rang <= 3) ?? [];
	const autres = classementPondere?.filter((e) => e.rang > 3) ?? [];
	const connexion = CONNECTION_LABEL[status];

	return (
		<div className="flex flex-col gap-6">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h1 className="flex items-center gap-2 text-2xl font-bold">
					<LucideTrophy className="size-6 text-amber-300" />
					Classement
				</h1>
				<span className="flex items-center gap-2 text-xs text-fd-muted-foreground">
					<span className={cn('inline-block size-2 rounded-full', connexion.dot)} />
					{connexion.text}
				</span>
			</div>


			{classement === null ? (
				<p className="text-sm text-fd-muted-foreground">
					{status === 'error' ? 'Impossible de joindre le serveur.' : 'Chargement du classement…'}
				</p>
			) : classement.length === 0 ? (
				<p className="text-sm text-fd-muted-foreground">Aucune équipe inscrite pour le moment.</p>
			) : (
				<>
					<Panel title="Podium" className="overflow-hidden">
						<div className="relative">
							<Etoiles />
							<div className="relative z-10 flex items-end justify-center gap-3 pt-2 sm:gap-6">
								{PODIUM.map(({ rang, hauteur, style }) => (
									<Marche key={rang} rang={rang} hauteur={hauteur} style={style} equipes={podium.filter((e) => e.rang === rang)} />
								))}
							</div>
						</div>
					</Panel>

					<Panel title="Équipes">
						{autres.length === 0 ? (
							<p className="text-sm text-fd-muted-foreground">Pas encore d'autres équipes au classement.</p>
						) : (
							<ol className="flex flex-col divide-y divide-fd-border">
								{autres.map((e) => (
									<li key={e.team_id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
										<div className="flex items-baseline justify-between gap-3">
											<span className="flex items-baseline gap-3 min-w-0">
												<span className="w-8 shrink-0 text-right font-mono text-sm text-fd-muted-foreground">{e.rang}</span>
												<span className="truncate font-mono text-sm font-semibold" title={e.team_id}>{e.team_id}</span>
											</span>
											<Score e={e} />
										</div>
									</li>
								))}
							</ol>
						)}
					</Panel>
				</>
			)}
		</div>
	);
}

function Marche({ rang, hauteur, style, equipes }: { rang: number; hauteur: string; style: string; equipes: (Entree & { points: number })[] }) {
	const premiere = equipes[0];
	return (
		<div className="flex min-w-0 flex-1 flex-col items-center gap-3">
			{premiere && (
				<div className="flex w-full flex-col items-center gap-2 text-center">
					{equipes.map((e) => (
						<span key={e.team_id} className="max-w-full truncate font-mono text-sm font-semibold" title={e.team_id}>
							{e.team_id}
						</span>
					))}
					<Score e={premiere} />
				</div>
			)}
			<div className={cn('flex w-full items-start justify-center rounded-t-lg border-x border-t-4 pt-2 text-3xl font-black', hauteur, style)}>
				{rang}
			</div>
		</div>
	);
}

function Score({ e }: { e: Entree & { points: number } }) {
	const defis = e.challenges.map(codeDefi).join(' | ') || 'Aucun défi complété';
	return (
		<span
			className="shrink-0 cursor-help text-sm font-semibold text-amber-300"
			title={`Défis accomplis : ${defis}`}
			aria-label={`${e.points} point${e.points === 1 ? '' : 's'}. Défis accomplis : ${defis}`}
			tabIndex={0}
		>
			{e.points} point{e.points === 1 ? '' : 's'}
		</span>
	);
}
