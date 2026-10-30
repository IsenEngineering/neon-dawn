'use client';

import { useState } from 'react';
import { api } from '@/lib/neon/api';
import { PALETTE, hexToRgb, rgbToHex, sanitizeName, validateName } from '@/lib/neon/format';
import type { AppearanceUpdate, Satellite } from '@/lib/neon/types';
import { useNeon } from './neon-provider';
import { Button, ColorDot, Field, Input } from './ui';

export function CustomizeForm({ satellite, onRenamed }: { satellite: Satellite; onRenamed: (name: string) => void }) {
	const { config, run } = useNeon();
	const [name, setName] = useState(satellite.name);
	const [color, setColor] = useState(rgbToHex(satellite.color));
	const [busy, setBusy] = useState(false);

	const renamed = name !== satellite.name;
	const colorChanged = color.toLowerCase() !== rgbToHex(satellite.color);
	const nameError = renamed ? validateName(name) : null;

	const apply = async () => {
		const body: AppearanceUpdate = {};
		if (renamed) body.name = name;
		if (colorChanged) body.color = hexToRgb(color);
		setBusy(true);
		const res = await run(
			() => api.customize(config, satellite.name, body),
			() => (renamed ? `${satellite.name} renommé en ${name}.` : `Couleur de ${satellite.name} modifiée.`),
		);
		setBusy(false);
		if (res !== undefined && renamed) onRenamed(name);
	};

	return (
		<div className="flex flex-col gap-4">
			<Field label="Nom" error={nameError} hint="Le renommage ne change que le nom : position et couleur restent identiques.">
				<Input
					value={name}
					onChange={(e) => setName(sanitizeName(e.target.value))}
					className="font-mono uppercase"
					spellCheck={false}
				/>
			</Field>

			<div className="flex flex-col gap-2">
				<span className="text-sm font-medium">Couleur</span>
				<div className="flex flex-wrap items-center gap-2">
					{PALETTE.map((p) => {
						const hex = rgbToHex(p.rgb);
						return (
							<button
								key={hex}
								type="button"
								title={p.label}
								aria-label={p.label}
								onClick={() => setColor(hex)}
								className={`rounded-full p-0.5 ${color.toLowerCase() === hex ? 'ring-2 ring-fd-primary' : ''}`}
							>
								<ColorDot color={hex} size={22} />
							</button>
						);
					})}
					<label className="ml-2 flex items-center gap-2 text-xs text-fd-muted-foreground">
						Personnalisée
						<input
							type="color"
							value={color}
							onChange={(e) => setColor(e.target.value)}
							className="h-7 w-10 cursor-pointer rounded border border-fd-border bg-transparent"
						/>
					</label>
				</div>
				<p className="font-mono text-xs text-fd-muted-foreground">RGB [{hexToRgb(color).join(', ')}]</p>
			</div>

			<div>
				<Button
					variant="primary"
					disabled={busy || (!renamed && !colorChanged) || !!nameError || name.length === 0}
					onClick={apply}
				>
					Appliquer
				</Button>
			</div>
		</div>
	);
}
