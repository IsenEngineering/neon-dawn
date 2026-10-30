'use client';

import { useState } from 'react';
import { LucideRocket, LucideRotateCcw, LucideTarget } from 'lucide-react';
import { api } from '@/lib/neon/api';
import { deg2rad, rad2deg, round } from '@/lib/neon/format';
import type { Satellite, TransformUpdate, Vec3 } from '@/lib/neon/types';
import { useNeon } from './neon-provider';
import { Button } from './ui';
import { VectorEditor } from './vector-editor';

type Triple = [string, string, string];

const ORBIT_RADIUS = 1.5;

const toText = (v: Vec3): Triple => v.map((n) => String(round(n, 4))) as Triple;
const toDegText = (v: Vec3): Triple => v.map((n) => String(round(rad2deg(n), 2))) as Triple;

function parseTriple(t: Triple): Vec3 | null {
	const nums = t.map((s) => parseFloat(s));
	return nums.every(Number.isFinite) ? (nums as Vec3) : null;
}

/** À remonter avec une `key` qui change quand les valeurs serveur changent. */
export function TransformForm({ satellite }: { satellite: Satellite }) {
	const { config, run, notify } = useNeon();
	const [position, setPosition] = useState<Triple>(toText(satellite.position));
	const [rotation, setRotation] = useState<Triple>(toDegText(satellite.rotation));
	const [busy, setBusy] = useState(false);

	const send = async (update: TransformUpdate, text: string) => {
		setBusy(true);
		await run(() => api.transform(config, satellite.name, update), () => text);
		setBusy(false);
	};

	const apply = () => {
		const pos = parseTriple(position);
		const rotDeg = parseTriple(rotation);
		if (!pos || !rotDeg) {
			notify('error', 'Toutes les valeurs doivent être des nombres.');
			return;
		}
		void send(
			{ position: pos, rotation: rotDeg.map(deg2rad).map((n) => round(n, 6)) as Vec3 },
			`${satellite.name} déplacé et orienté.`,
		);
	};

	const dist = (() => {
		const p = parseTriple(position);
		return p ? Math.hypot(...p) : null;
	})();

	return (
		<div className="flex flex-col gap-5">
			<div className="flex flex-wrap gap-2">
				<Button
					variant="primary"
					disabled={busy}
					onClick={() => {
						setPosition([String(ORBIT_RADIUS), '0', '0']);
						void send({ position: [ORBIT_RADIUS, 0, 0] }, `${satellite.name} lancé en orbite (rayon ${ORBIT_RADIUS}).`);
					}}
					title={`Place le satellite à ${ORBIT_RADIUS} du centre, donc hors de la Terre (rayon 1)`}
				>
					<LucideRocket className="h-4 w-4" />
					Lancer
				</Button>
				<Button
					disabled={busy}
					onClick={() => {
						setPosition(['0', '0', '0']);
						void send({ position: [0, 0, 0] }, `${satellite.name} recentré.`);
					}}
				>
					<LucideTarget className="h-4 w-4" />
					Recentrer
				</Button>
				<Button
					disabled={busy}
					onClick={() => {
						setRotation(['0', '0', '0']);
						void send({ rotation: [0, 0, 0] }, `Rotation de ${satellite.name} remise à zéro.`);
					}}
				>
					<LucideRotateCcw className="h-4 w-4" />
					Rotation nulle
				</Button>
			</div>

			<VectorEditor label="Position" unit="unités de la scène" values={position} onChange={setPosition} min={-5} max={5} step={0.05} />
			{dist !== null && (
				<p className="-mt-3 text-xs text-fd-muted-foreground">
					Distance au centre : <span className="font-mono">{round(dist, 3)}</span>{' '}
					{dist < 1 ? '— à l’intérieur de la Terre (rayon 1)' : dist === 1 ? '— à la surface' : '— au-dessus de la Terre'}
				</p>
			)}

			<VectorEditor label="Rotation" unit="degrés, convertis en radians à l'envoi" values={rotation} onChange={setRotation} min={-180} max={180} step={1} />

			<div>
				<Button variant="primary" onClick={apply} disabled={busy}>
					Appliquer position et rotation
				</Button>
			</div>
		</div>
	);
}
