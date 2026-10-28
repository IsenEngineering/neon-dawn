import { createStore } from "solid-js"
import { Color, Group, Vector3 } from "three/webgpu"
import { Trail } from "./trail"

export const [satellites, set_satellites] = createStore<{
	teams: Map<string, Set<string>>,
	traced: string[],
	selected_team: string | null,
	selected_satellite: [string, string] | 'earth' | 'iss',
}>({ teams: new Map<string, Set<string>>(), traced: [], selected_team: null, selected_satellite: 'earth' })

// Objets three.js : gardés hors du store réactif pour ne pas être proxifiés par Solid.
const trails = new Map<string, Trail>()

const trail_key = (team: string, satellite: string) => team + '|' + satellite

export const set = {
	update_name: (team: string, satellite: string, name: string) => set_satellites(s => {
		const satellites = s.teams.get(team)
		if (!satellites) return s
		satellites.delete(satellite)
		satellites.add(name)
		return s
	}),
	trace_toggle: (team: string, satellite: string) => {
		const id = trail_key(team, satellite)
		const traced = !satellites.traced.includes(id)

		set_satellites(s => {
			if (s.traced.includes(id)) {
				return {
					...s,
					traced: s.traced.filter(t => t !== id)
				}
			} else {
				s.traced.push(id)
				return s
			}
		})

		const trail = trails.get(id)
		if (traced) trail?.show()
		else trail?.hide()
	},
	add: (team: string, name: string) => set_satellites(s => {
		const satellites = s.teams.get(team)
		if (satellites) satellites.add(name)
		else s.teams.set(team, new Set([name]))

		return s
	}),
	select_earth: () => set_satellites(s => ({
		...s,
		selected_satellite: 'earth'
	})),
	select_iss: () => set_satellites(s => ({
		...s,
		selected_satellite: 'iss'
	})),
	select: (team: string, satellite: string) => set_satellites(s => ({
		...s,
		selected_satellite: [team, satellite]
	})),
	remove: (team: string, name: string) => set_satellites(s => {
		const satellites = s.teams.get(team)
		satellites?.delete(name)

		return s
	}),
	trail: {
		create: (team: string, satellite: string, parent: Group, color: Color) => {
			const id = trail_key(team, satellite)
			const trail = new Trail(parent, color)
			trails.set(id, trail)
			if (satellites.traced.includes(id)) trail.show()
		},
		push: (team: string, satellite: string, position: Vector3) =>
			trails.get(trail_key(team, satellite))?.push(position),
		color: (team: string, satellite: string, color: Color) =>
			trails.get(trail_key(team, satellite))?.set_color(color),
		delete: (team: string, satellite: string) => {
			const id = trail_key(team, satellite)
			trails.get(id)?.hide()
			trails.delete(id)
		}
	},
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
