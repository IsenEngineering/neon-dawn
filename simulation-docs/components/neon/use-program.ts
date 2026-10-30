'use client';

import { useSyncExternalStore } from 'react';
import type { ProgramRunner, ProgramSnapshot } from '@/lib/neon/program';
import { useNeon } from './neon-provider';

export function useProgram(name: string): [ProgramRunner, ProgramSnapshot] {
	const { programs } = useNeon();
	const runner = programs.get(name);
	const snapshot = useSyncExternalStore(runner.subscribe, runner.getSnapshot, runner.getSnapshot);
	return [runner, snapshot];
}
