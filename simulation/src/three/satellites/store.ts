import { createStore } from "solid-js"

export const [satellites, set_satellites] = createStore<{
	teams: Map<string, Set<string>>,
	traced: Set<string>,
	selected_team: string | null,
	selected_satellite: string | null,
}>({ teams: new Map<string, Set<string>>(), traced: new Set<string>(), selected_team: null, selected_satellite: null })

export const set = {
	trace_toggle: (team: string, satellite: string) => set_satellites(s => {
		const id = team + '|' + satellite
		if (s.traced.has(id)) {
			s.traced.delete(id)
			return s
		}
		return {
			...s,
			traced: s.traced.add(id)
		}
	}),
	add: (team: string, name: string) => set_satellites(s => {
		const satellites = s.teams.get(team)
		if (satellites) satellites.add(name)
		else s.teams.set(team, new Set([name]))

		return s
	}),
	unselect: () => set_satellites(s => ({
		...s,
		selected_satellite: null
	})),
	select: (team: string, satellite: string) => set_satellites(s => ({
		...s,
		selected_team: team,
		selected_satellite: satellite
	})),
	remove: (team: string, name: string) => set_satellites(s => {
		const satellites = s.teams.get(team)
		satellites?.delete(name)

		return s
	}),
	team: {
		sync: (teams: Record<string, string[]>) => set_satellites(s => {
			const map = new Map()
			for (const [team_id, satellites] of Object.entries(teams))
				map.set(team_id, new Set(satellites))
			return {
				...s,
				teams: map
			}
		}),
		select: (team: string | null) => set_satellites(s => ({
			...s,
			selected_team: team
		}))
	}
}

export default {
	set,
	satellites
}
