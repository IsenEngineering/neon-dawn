'use client';

import { useState } from 'react';
import { LucideBot, LucideClipboardCopy } from 'lucide-react';
import { FIX_REQUEST, PROMPT_EXAMPLES, buildContext, buildPrompt } from '@/lib/neon/prompts';
import { useNeon } from './neon-provider';
import { Button } from './ui';

interface Props {
	code: string;
	error: string | null;
	intervalMs: number;
}

export function PromptHelper({ code, error, intervalMs }: Props) {
	const { notify } = useNeon();
	const [custom, setCustom] = useState('');
	const [includeCode, setIncludeCode] = useState(false);

	const copy = async (text: string, what: string) => {
		try {
			await navigator.clipboard.writeText(text);
			notify('success', `${what} copié : colle-le dans ton IA.`);
		} catch {
			notify('error', 'Copie impossible : le navigateur bloque l’accès au presse-papiers.');
		}
	};

	return (
		<details className="group rounded-lg border border-fd-border bg-fd-background/50">
			<summary className="flex cursor-pointer select-none items-center gap-2 px-3 py-2 text-sm font-medium">
				<LucideBot className="h-4 w-4" />
				Pas envie de coder ? Demande à une IA
			</summary>

			<div className="flex flex-col gap-4 border-t border-fd-border p-3">
				<ol className="list-inside list-decimal space-y-0.5 text-sm text-fd-muted-foreground">
					<li>Choisis un exemple (ou décris ta demande) et clique sur « Copier le prompt ».</li>
					<li>Colle-le dans l'IA de ton choix (ChatGPT, Claude, Mistral, Gemini…).</li>
					<li>Copie le bloc de code de sa réponse dans l'éditeur ci-dessus, puis lance le programme.</li>
				</ol>

				{error && (
					<div className="flex flex-col gap-2 rounded-md border border-red-500/40 bg-red-500/10 p-3">
						<p className="text-sm font-medium text-red-200">Ton programme s'est arrêté sur une erreur ?</p>
						<div>
							<Button
								size="sm"
								onClick={() =>
									copy(buildPrompt({ intervalMs, request: FIX_REQUEST, code, error }), 'Prompt de correction')
								}
							>
								<LucideClipboardCopy className="h-3.5 w-3.5" />
								Copier un prompt pour corriger
							</Button>
						</div>
					</div>
				)}

				<div className="grid gap-2 sm:grid-cols-2">
					{PROMPT_EXAMPLES.map((ex) => (
						<div key={ex.id} className="flex flex-col gap-2 rounded-md border border-fd-border bg-fd-card p-3">
							<p className="text-sm font-semibold">{ex.label}</p>
							<p className="flex-1 text-xs text-fd-muted-foreground">« {ex.request} »</p>
							{ex.usesCode && <p className="text-xs text-fd-muted-foreground">Ton code actuel est joint automatiquement.</p>}
							{ex.note && <p className="text-xs text-amber-400">{ex.note}</p>}
							<div>
								<Button
									size="sm"
									onClick={() =>
										copy(
											buildPrompt({ intervalMs, request: ex.request, code: ex.usesCode ? code : undefined }),
											'Prompt',
										)
									}
								>
									<LucideClipboardCopy className="h-3.5 w-3.5" />
									Copier le prompt
								</Button>
							</div>
						</div>
					))}
				</div>

				<div className="flex flex-col gap-2 rounded-md border border-fd-border bg-fd-card p-3">
					<label className="text-sm font-semibold" htmlFor="custom-prompt">
						Ta propre demande
					</label>
					<textarea
						id="custom-prompt"
						value={custom}
						onChange={(e) => setCustom(e.target.value)}
						rows={3}
						placeholder="Ex : fais dessiner un cœur à mon satellite, en 10 secondes."
						className="w-full resize-y rounded-md border border-fd-border bg-fd-background px-2.5 py-1.5 text-sm placeholder:text-fd-muted-foreground"
					/>
					<label className="flex items-center gap-2 text-xs text-fd-muted-foreground">
						<input type="checkbox" checked={includeCode} onChange={(e) => setIncludeCode(e.target.checked)} />
						Joindre mon code actuel (pour le modifier plutôt que repartir de zéro)
					</label>
					<div>
						<Button
							size="sm"
							variant="primary"
							disabled={!custom.trim()}
							onClick={() =>
								copy(buildPrompt({ intervalMs, request: custom, code: includeCode ? code : undefined }), 'Prompt')
							}
						>
							<LucideClipboardCopy className="h-3.5 w-3.5" />
							Copier le prompt
						</Button>
					</div>
				</div>

				<details className="text-xs text-fd-muted-foreground">
					<summary className="cursor-pointer select-none">Voir le contexte ajouté à chaque prompt</summary>
					<pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded bg-fd-background p-2">
						{buildContext(intervalMs)}
					</pre>
				</details>
			</div>
		</details>
	);
}
