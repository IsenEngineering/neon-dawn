'use client';

import { Input } from './ui';

const AXES = ['X', 'Y', 'Z'] as const;

interface Props {
	label: string;
	unit?: string;
	values: [string, string, string];
	onChange: (values: [string, string, string]) => void;
	min: number;
	max: number;
	step: number;
}

/** Trois curseurs + champs numériques. Les valeurs sont gardées en texte pour permettre la saisie libre (« - », « 1. »…). */
export function VectorEditor({ label, unit, values, onChange, min, max, step }: Props) {
	const set = (i: number, v: string) => {
		const next = [...values] as [string, string, string];
		next[i] = v;
		onChange(next);
	};

	return (
		<fieldset className="flex flex-col gap-2">
			<legend className="mb-1 text-sm font-medium">
				{label} {unit && <span className="text-xs font-normal text-fd-muted-foreground">({unit})</span>}
			</legend>
			{AXES.map((axis, i) => {
				const n = parseFloat(values[i]);
				return (
					<div key={axis} className="flex items-center gap-3">
						<span className="w-4 text-center font-mono text-xs text-fd-muted-foreground">{axis}</span>
						<input
							type="range"
							aria-label={`${label} ${axis}`}
							className="flex-1 accent-[var(--color-fd-primary)]"
							min={min}
							max={max}
							step={step}
							value={Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : 0}
							onChange={(e) => set(i, e.target.value)}
						/>
						<Input
							type="number"
							aria-label={`${label} ${axis} (valeur)`}
							className="w-24 font-mono"
							step={step}
							value={values[i]}
							onChange={(e) => set(i, e.target.value)}
						/>
					</div>
				);
			})}
		</fieldset>
	);
}
