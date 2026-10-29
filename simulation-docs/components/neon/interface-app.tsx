'use client';

import { Dashboard } from './dashboard';
import { NeonProvider, useNeon } from './neon-provider';
import { TokenGate } from './token-gate';
import { Toasts } from './toasts';

function Content() {
	const { ready, settings } = useNeon();
	if (!ready) return null;
	return (
		<>
			{settings.token ? <Dashboard /> : <TokenGate />}
			<Toasts />
		</>
	);
}

export function InterfaceApp() {
	return (
		<NeonProvider>
			<Content />
		</NeonProvider>
	);
}
