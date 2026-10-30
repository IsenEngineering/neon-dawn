'use client';

import { useState, type FormEvent } from 'react';
import { LucidePlus } from 'lucide-react';
import { api } from '@/lib/neon/api';
import { MAX_DIGITS, MAX_LETTERS, MAX_SATELLITES, sanitizeName, validateName } from '@/lib/neon/format';
import { useNeon } from './neon-provider';
import { Button, Field, Input } from './ui';

export function CreateSatellite({ count, onCreated }: { count: number; onCreated: (name: string) => void }) {
	const { config, run } = useNeon();
	const [name, setName] = useState('');
	const [busy, setBusy] = useState(false);

	const error = name ? validateName(name) : null;
	const full = count >= MAX_SATELLITES;

	const submit = async (e: FormEvent) => {
		e.preventDefault();
		if (!name || error || full) return;
		setBusy(true);
		const result = await run(() => api.create(config, name), () => `Satellite ${name} créé au centre (0, 0, 0).`);
		setBusy(false);
		if (result !== undefined) {
			onCreated(name);
			setName('');
		}
	};

	return (
		<form onSubmit={submit} className="flex flex-col gap-2">
			<Field
				label="Nouveau satellite"
				error={error}
				hint={`Lettres MAJUSCULES et chiffres : ${MAX_LETTERS} lettres et ${MAX_DIGITS} chiffres maximum.`}
			>
				<div className="flex gap-2">
					<Input
						value={name}
						onChange={(e) => setName(sanitizeName(e.target.value))}
						placeholder="ex: ABCD12"
						autoComplete="off"
						spellCheck={false}
						className="font-mono uppercase"
						disabled={full}
					/>
					<Button type="submit" variant="primary" disabled={!name || !!error || busy || full} title="Créer">
						<LucidePlus className="h-4 w-4" />
						Créer
					</Button>
				</div>
			</Field>
			{full && (
				<p className="text-xs text-amber-400">
					Équipe pleine ({MAX_SATELLITES} satellites maximum) : supprime-en un pour en créer un nouveau.
				</p>
			)}
			<p className="text-xs text-fd-muted-foreground">
				Il apparaît au centre de la Terre, en blanc. Pense à le déplacer pour qu'il en sorte !
			</p>
		</form>
	);
}
