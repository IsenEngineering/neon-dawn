'use client';

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { ApiError, DEFAULT_BASE_URL, api, type ApiConfig } from '@/lib/neon/api';
import { applyBatch } from '@/lib/neon/events';
import { ProgramStore } from '@/lib/neon/program';
import type {
	EventBatch,
	EventLogEntry,
	Fleet,
	NeonSettings,
	RequestLogEntry,
	Satellite,
} from '@/lib/neon/types';

const STORAGE_KEY = 'neon-dawn:interface';
const MAX_EVENT_LOG = 300;
const MAX_REQUEST_LOG = 100;

export type ConnectionStatus = 'connecting' | 'open' | 'error';

export interface Toast {
	id: number;
	kind: 'success' | 'error' | 'info';
	text: string;
}

interface NeonContextValue {
	ready: boolean;
	settings: NeonSettings;
	updateSettings: (patch: Partial<NeonSettings>) => void;
	/** Oublie le token (et uniquement lui) du navigateur. */
	forgetToken: () => void;

	config: ApiConfig;

	/** Satellites de l'équipe (liste HTTP, valeurs exactes). `null` tant que non chargé. */
	mine: Satellite[] | null;
	mineLoading: boolean;
	/** Message d'erreur du dernier chargement de la liste (ex: token invalide). */
	mineError: string | null;
	refreshMine: () => Promise<void>;
	/** Identifiant d'équipe tel que vu dans les évènements, s'il a pu être déduit. */
	ownTeam: string | null;

	fleet: Fleet;
	connection: ConnectionStatus;
	events: EventLogEntry[];
	clearEvents: () => void;
	requests: RequestLogEntry[];
	clearRequests: () => void;

	toasts: Toast[];
	notify: (kind: Toast['kind'], text: string) => void;
	dismissToast: (id: number) => void;

	/** Programmes utilisateur (un par satellite), qui continuent en tâche de fond. */
	programs: ProgramStore;

	/** Exécute une action API, affiche le résultat et recharge la liste. */
	run: <T>(action: () => Promise<T>, successText?: (result: T) => string) => Promise<T | undefined>;
}

const NeonContext = createContext<NeonContextValue | null>(null);

export function useNeon() {
	const ctx = useContext(NeonContext);
	if (!ctx) throw new Error('useNeon doit être utilisé dans <NeonProvider>');
	return ctx;
}

const DEFAULT_SETTINGS: NeonSettings = { token: '', baseUrl: DEFAULT_BASE_URL, expert: false };

export function NeonProvider({ children }: { children: ReactNode }) {
	const [ready, setReady] = useState(false);
	const [settings, setSettings] = useState<NeonSettings>(DEFAULT_SETTINGS);

	const [mine, setMine] = useState<Satellite[] | null>(null);
	const [mineLoading, setMineLoading] = useState(false);
	const [mineError, setMineError] = useState<string | null>(null);

	const [fleet, setFleet] = useState<Fleet>({});
	const [connection, setConnection] = useState<ConnectionStatus>('connecting');
	const [events, setEvents] = useState<EventLogEntry[]>([]);
	const [requests, setRequests] = useState<RequestLogEntry[]>([]);
	const [toasts, setToasts] = useState<Toast[]>([]);

	const counter = useRef(0);

	// --- Réglages (localStorage) ---
	useEffect(() => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
		} catch {
			/* stockage indisponible ou corrompu : on garde les valeurs par défaut */
		}
		setReady(true);
	}, []);

	const updateSettings = useCallback((patch: Partial<NeonSettings>) => {
		setSettings((prev) => {
			const next = { ...prev, ...patch };
			try {
				localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
			} catch {
				/* ignoré */
			}
			return next;
		});
	}, []);

	const forgetToken = useCallback(() => {
		updateSettings({ token: '' });
		setMine(null);
		setMineError(null);
	}, [updateSettings]);

	// --- Toasts ---
	const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
	const notify = useCallback((kind: Toast['kind'], text: string) => {
		const id = ++counter.current;
		setToasts((t) => [...t.slice(-3), { id, kind, text }]);
		setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 7000 : 3500);
	}, []);

	// --- Config API ---
	const onRequest = useCallback((entry: Omit<RequestLogEntry, 'id' | 'at'>) => {
		setRequests((r) => [{ ...entry, id: ++counter.current, at: Date.now() }, ...r].slice(0, MAX_REQUEST_LOG));
	}, []);

	const config = useMemo<ApiConfig>(
		() => ({ baseUrl: settings.baseUrl || DEFAULT_BASE_URL, token: settings.token, onRequest }),
		[settings.baseUrl, settings.token, onRequest],
	);

	// --- Liste de l'équipe ---
	const configRef = useRef(config);
	configRef.current = config;

	const [programs] = useState(() => new ProgramStore(() => configRef.current));
	// Un changement de token ou d'URL (ou le démontage) arrête tous les programmes.
	useEffect(() => () => programs.stopAll(), [programs, settings.token, settings.baseUrl]);

	const refreshMine = useCallback(async () => {
		const cfg = configRef.current;
		if (!cfg.token) return;
		setMineLoading(true);
		try {
			const list = await api.list(cfg);
			setMine(list);
			setMineError(null);
		} catch (e) {
			setMineError(e instanceof Error ? e.message : String(e));
		} finally {
			setMineLoading(false);
		}
	}, []);

	useEffect(() => {
		if (!ready) return;
		if (settings.token) {
			setMine(null);
			void refreshMine();
		}
	}, [ready, settings.token, settings.baseUrl, refreshMine]);

	// Le WebSocket ne signale aucune erreur : on arrête les programmes dont le satellite a disparu de la liste.
	useEffect(() => {
		if (mine) programs.abortMissing(new Set(mine.map((s) => s.name)));
	}, [mine, programs]);

	// --- Équipe déduite : celle dont les noms de satellites correspondent à notre liste ---
	const ownTeam = useMemo(() => {
		if (!mine || mine.length === 0) return null;
		const names = mine.map((s) => s.name).sort().join('|');
		for (const [team, sats] of Object.entries(fleet)) {
			if (Object.keys(sats).sort().join('|') === names) return team;
		}
		return null;
	}, [mine, fleet]);

	const ownTeamRef = useRef<string | null>(null);
	ownTeamRef.current = ownTeam;

	// --- Flux d'évènements (SSE, public, reconnexion automatique par le navigateur) ---
	const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
	const scheduleRefresh = useCallback(() => {
		if (refreshTimer.current) return;
		refreshTimer.current = setTimeout(() => {
			refreshTimer.current = null;
			void refreshMine();
		}, 400);
	}, [refreshMine]);

	useEffect(() => {
		if (!ready) return;
		const base = (settings.baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
		setConnection('connecting');
		const source = new EventSource(`${base}/events`);

		source.onopen = () => setConnection('open');
		source.onerror = () => setConnection(source.readyState === EventSource.CLOSED ? 'error' : 'connecting');
		source.onmessage = (msg) => {
			let batch: EventBatch;
			try {
				batch = JSON.parse(msg.data);
			} catch {
				return;
			}
			if (!Array.isArray(batch)) return;

			// Un `s` remplace tout l'état (aussi utilisé comme resynchronisation).
			setFleet((prev) => applyBatch(prev, batch));
			const now = Date.now();
			setEvents((prev) =>
				[...batch.map((event) => ({ id: ++counter.current, at: now, event })).reverse(), ...prev].slice(
					0,
					MAX_EVENT_LOG,
				),
			);

			const team = ownTeamRef.current;
			const concernsMe = batch.some((e) => {
				if (e[0] === 's') return true;
				if (team) return e[1] === team;
				return e[0] === 'a';
			});
			if (concernsMe) scheduleRefresh();
		};

		return () => {
			source.close();
			if (refreshTimer.current) {
				clearTimeout(refreshTimer.current);
				refreshTimer.current = null;
			}
		};
	}, [ready, settings.baseUrl, scheduleRefresh]);

	// --- Exécution d'actions ---
	const run = useCallback<NeonContextValue['run']>(
		async (action, successText) => {
			try {
				const result = await action();
				if (successText) notify('success', successText(result));
				await refreshMine();
				return result;
			} catch (e) {
				notify('error', e instanceof ApiError || e instanceof Error ? e.message : String(e));
				if (e instanceof ApiError && e.status === 404) await refreshMine();
				return undefined;
			}
		},
		[notify, refreshMine],
	);

	const value: NeonContextValue = {
		ready,
		settings,
		updateSettings,
		forgetToken,
		config,
		mine,
		mineLoading,
		mineError,
		refreshMine,
		ownTeam,
		fleet,
		connection,
		events,
		clearEvents: () => setEvents([]),
		requests,
		clearRequests: () => setRequests([]),
		toasts,
		notify,
		dismissToast,
		programs,
		run,
	};

	return <NeonContext.Provider value={value}>{children}</NeonContext.Provider>;
}
