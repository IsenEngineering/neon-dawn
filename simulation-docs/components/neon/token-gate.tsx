'use client';

import { useState, type FormEvent } from 'react';
import { LucideKeyRound, LucideShieldAlert } from 'lucide-react';
import { DEFAULT_BASE_URL } from '@/lib/neon/api';
import { useNeon } from './neon-provider';
import { Button, Field, Input, Panel } from './ui';

export function TokenGate() {
	const { settings, updateSettings } = useNeon();
	const [token, setToken] = useState(settings.token);
	const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
	const [advanced, setAdvanced] = useState(settings.baseUrl !== DEFAULT_BASE_URL);

	const submit = (e: FormEvent) => {
		e.preventDefault();
		const trimmed = token.trim();
		if (!trimmed) return;
		updateSettings({ token: trimmed, baseUrl: baseUrl.trim() || DEFAULT_BASE_URL });
	};

	return (
		<div className="mx-auto flex w-full max-w-md flex-col gap-4 py-12">
			<div className="text-center">
				<h1 className="text-3xl font-black tracking-tight">Centre de contrôle</h1>
				<p className="mt-2 text-sm text-fd-muted-foreground">
					Pilote tes satellites sans écrire une ligne de code : crée, déplace, personnalise, ping et tire au laser.
				</p>
			</div>

			<Panel title="Connexion de l'équipe" icon={<LucideKeyRound className="h-4 w-4" />}>
				<form onSubmit={submit} className="flex flex-col gap-4">
					<Field label="Token de l'équipe" hint="Le token est mémorisé dans ce navigateur uniquement.">
						<Input
							type="password"
							autoComplete="off"
							autoFocus
							value={token}
							onChange={(e) => setToken(e.target.value)}
							placeholder="Colle ton token ici"
						/>
					</Field>

					{advanced ? (
						<Field label="URL de l'API" hint={`Par défaut « ${DEFAULT_BASE_URL} » (même origine que le site).`}>
							<Input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder={DEFAULT_BASE_URL} />
						</Field>
					) : (
						<button
							type="button"
							onClick={() => setAdvanced(true)}
							className="self-start text-xs text-fd-muted-foreground underline underline-offset-2"
						>
							Réglages avancés
						</button>
					)}

					<Button type="submit" variant="primary" disabled={!token.trim()}>
						Entrer dans le centre de contrôle
					</Button>
				</form>
			</Panel>

			<p className="flex items-start gap-2 text-xs text-fd-muted-foreground">
				<LucideShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
				Le token donne le contrôle total de ton équipe. Ne le partage pas et ne l'écris jamais dans un dépôt.
			</p>
		</div>
	);
}
