'use client';

import { useState, type KeyboardEvent } from 'react';
import { LucidePlay, LucideSquare } from 'lucide-react';
import { cn } from '@/lib/cn';
import { fmtVec } from '@/lib/neon/format';
import { MAX_INTERVAL_MS, MIN_INTERVAL_MS } from '@/lib/neon/program';
import { DEFAULT_PROGRAM, PROGRAM_TEMPLATES } from '@/lib/neon/program-templates';
import type { Satellite } from '@/lib/neon/types';
import { PromptHelper } from './prompt-helper';
import { Button, Input } from './ui';
import { useProgram } from './use-program';

const storageKey = (name: string) => `neon-dawn:code:${name}`;

function loadCode(name: string): string {
	try {
		return localStorage.getItem(storageKey(name)) ?? DEFAULT_PROGRAM;
	} catch {
		return DEFAULT_PROGRAM;
	}
}

/** Petit rappel de la forme de la fonction, affiché autour de l'éditeur. */
const SIGNATURE = 'function (t, dt, sat, state) {';

export function ProgramEditor({ satellite }: { satellite: Satellite }) {
	const [runner, snap] = useProgram(satellite.name);
	const [code, setCode] = useState(() => loadCode(satellite.name));
	const running = snap.status === 'running';

	const update = (next: string) => {
		setCode(next);
		try {
			localStorage.setItem(storageKey(satellite.name), next);
		} catch {
			/* ignoré */
		}
	};

	const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
		// Tab insère une indentation ; Maj+Tab laisse sortir de l'éditeur (accessibilité clavier).
		if (e.key !== 'Tab' || e.shiftKey) return;
		e.preventDefault();
		const el = e.currentTarget;
		const { selectionStart: s, selectionEnd: end } = el;
		update(code.slice(0, s) + '  ' + code.slice(end));
		requestAnimationFrame(() => {
			el.selectionStart = el.selectionEnd = s + 2;
		});
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="text-sm text-fd-muted-foreground">
				<p>
					Écris le <strong>contenu d'une fonction</strong> qui renvoie la position et/ou la rotation (en{' '}
					<strong>radians</strong>) de <span className="font-mono text-fd-foreground">{satellite.name}</span>. Elle est
					exécutée dans ton navigateur à intervalle régulier, et son résultat est envoyé au serveur par <strong>WebSocket</strong>.
				</p>
				<ul className="mt-2 list-inside list-disc space-y-0.5 text-xs">
					<li>
						<code>t</code> : secondes écoulées depuis le lancement · <code>dt</code> : secondes depuis le tick précédent
					</li>
					<li>
						<code>sat</code> : dernier état connu <code>{'{ name, position, rotation, color }'}</code>
					</li>
					<li>
						<code>state</code> : objet conservé d'un tick à l'autre
					</li>
					<li>
						Renvoie <code>{'{ position: [x, y, z], rotation: [x, y, z] }'}</code> (les deux champs sont facultatifs)
					</li>
				</ul>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				<span className="text-xs text-fd-muted-foreground">Exemples :</span>
				{PROGRAM_TEMPLATES.map((tpl) => (
					<Button key={tpl.id} size="sm" disabled={running} onClick={() => update(tpl.code)} title={tpl.description}>
						{tpl.label}
					</Button>
				))}
			</div>

			<div className="overflow-hidden rounded-lg border border-fd-border bg-fd-background font-mono text-sm">
				<div className="select-none border-b border-fd-border px-3 py-1.5 text-xs text-fd-muted-foreground">{SIGNATURE}</div>
				<textarea
					aria-label="Corps de la fonction"
					value={code}
					onChange={(e) => update(e.target.value)}
					onKeyDown={onKeyDown}
					spellCheck={false}
					autoCapitalize="off"
					autoCorrect="off"
					readOnly={running}
					rows={Math.min(24, Math.max(10, code.split('\n').length + 1))}
					className={cn(
						'block w-full resize-y bg-transparent px-3 py-2 leading-relaxed outline-none',
						running && 'opacity-60',
					)}
				/>
				<div className="select-none border-t border-fd-border px-3 py-1.5 text-xs text-fd-muted-foreground">{'}'}</div>
			</div>

			<div className="flex flex-wrap items-end gap-3">
				<label className="flex flex-col gap-1 text-sm">
					<span className="font-medium">Intervalle (ms)</span>
					<Input
						type="number"
						className="w-28 font-mono"
						min={MIN_INTERVAL_MS}
						max={MAX_INTERVAL_MS}
						step={10}
						value={snap.intervalMs}
						onChange={(e) => runner.setIntervalMs(parseInt(e.target.value, 10))}
					/>
				</label>
				<span className="pb-2 text-xs text-fd-muted-foreground">
					≈ {(1000 / snap.intervalMs).toFixed(1)} envois/s · modifiable en cours d'exécution
				</span>
			</div>

			<div className="flex flex-wrap items-center gap-2">
				{running ? (
					<Button variant="danger" onClick={() => runner.stop()}>
						<LucideSquare className="h-4 w-4" />
						Arrêter
					</Button>
				) : (
					<Button variant="primary" onClick={() => void runner.start(code, satellite)}>
						<LucidePlay className="h-4 w-4" />
						Lancer le programme
					</Button>
				)}
				<Button variant="ghost" disabled={running} onClick={() => update(DEFAULT_PROGRAM)}>
					Réinitialiser le code
				</Button>
			</div>

			<div className="flex flex-col gap-2 rounded-lg border border-fd-border bg-fd-background/50 p-3 text-sm" aria-live="polite">
				<p className="flex items-center gap-2 font-medium">
					<span
						className={cn(
							'inline-block h-2 w-2 rounded-full',
							running && 'animate-pulse bg-emerald-400',
							snap.status === 'idle' && 'bg-slate-500',
							snap.status === 'error' && 'bg-red-500',
						)}
					/>
					{running ? 'En cours' : snap.status === 'error' ? 'Arrêté sur erreur' : 'Arrêté'}
					<span className="text-xs font-normal text-fd-muted-foreground">
						{snap.ticks} envoi(s)
						{snap.skipped > 0 && ` · ${snap.skipped} ignoré(s) (connexion trop lente)`}
					</span>
				</p>
				{snap.lastOutput && (
					<p className="font-mono text-xs text-fd-muted-foreground">
						{snap.lastOutput.position && <>position {fmtVec(snap.lastOutput.position, 3)} </>}
						{snap.lastOutput.rotation && <>rotation {fmtVec(snap.lastOutput.rotation, 3)}</>}
					</p>
				)}
				{snap.error && (
					<p role="alert" className="whitespace-pre-wrap rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-xs text-red-200">
						{snap.error}
					</p>
				)}
			</div>

			<PromptHelper code={code} error={snap.error} intervalMs={snap.intervalMs} />

			<p className="text-xs text-fd-muted-foreground">
				Ton code tourne dans un Web Worker isolé de la page (sans accès à ton token). Il continue même si tu changes d'onglet ou de
				satellite, mais s'arrête si tu fermes la page. Une fonction qui met plus d'une seconde à répondre est arrêtée.
				Le WebSocket ne renvoie aucune erreur : si les satellites ne bougent pas, vérifie le token et le nom du satellite
				(l'onglet « Toute la flotte » montre ce que le serveur reçoit).
			</p>
		</div>
	);
}
