import type { Vec3 } from "./instances"

const CHANNEL = '/api/events'

type Satellite = {
	name: string,
	position: Vec3,
	rotation: Vec3,
	color: Vec3
}

type EventSync = { type: "sync", teams: Record<string, Satellite[]> }
type EventAdded = { type: "added", team: string, satellite: Satellite }
type EventRemoved = { type: "removed", team: string, name: string }
type EventPing = { type: "ping", team: string, name: string }
type EventLaser = { type: "laser", team: string, name: string }
type EventUpdated = {
	type: "updated",
	team: string,
	name: string,
	new_name?: string,
	color?: Vec3,
	position?: Vec3,
	rotation?: Vec3
}

export type SatelliteEvent = EventSync | EventAdded | EventRemoved | EventPing | EventUpdated | EventLaser

/** Format compact envoyé par le serveur : `[nom, position, rotation, couleur_hex]`. */
type WireSatellite = [name: string, position: Vec3, rotation: Vec3, color: string]

/** Évènement compact : le type en premier, puis les données dans un ordre fixe (`null` si absent). */
type WireEvent =
	| ['s', teams: [team: string, satellites: WireSatellite[]][]]
	| ['a', team: string, name: string, position: Vec3, rotation: Vec3, color: string]
	| ['r', team: string, name: string]
	| ['p', team: string, name: string]
	| ['l', team: string, name: string]
	| ['u', team: string, name: string, new_name: string | null, color: string | null, position: Vec3 | null, rotation: Vec3 | null]

const from_hex = (hex: string): Vec3 => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) as Vec3

const from_wire_satellite = ([name, position, rotation, color]: WireSatellite): Satellite =>
	({ name, position, rotation, color: from_hex(color) })

const from_wire = (event: WireEvent): SatelliteEvent => {
	switch (event[0]) {
		case 's':
			return {
				type: 'sync',
				teams: Object.fromEntries(
					event[1].map(([team, satellites]) => [team, satellites.map(from_wire_satellite)])
				)
			}
		case 'a': {
			const [, team, name, position, rotation, color] = event
			return { type: 'added', team, satellite: from_wire_satellite([name, position, rotation, color]) }
		}
		case 'r':
			return { type: 'removed', team: event[1], name: event[2] }
		case 'p':
			return { type: 'ping', team: event[1], name: event[2] }
		case 'l':
			return { type: 'laser', team: event[1], name: event[2] }
		case 'u': {
			const [, team, name, new_name, color, position, rotation] = event
			return {
				type: 'updated',
				team,
				name,
				new_name: new_name ?? undefined,
				color: color ? from_hex(color) : undefined,
				position: position ?? undefined,
				rotation: rotation ?? undefined
			}
		}
	}
}


/** Forward the server-sent events stream to a BroadcastChannel. */
export const start_event_stream = () => {
	const source = new EventSource(CHANNEL)
	const broadcast = new BroadcastChannel(CHANNEL)

	// Chaque message est un tableau d'évènements compacts (le snapshot `sync` inclus).
	source.addEventListener('message', (ev: MessageEvent<string>) => {
		for (const event of JSON.parse(ev.data) as WireEvent[]) broadcast.postMessage(from_wire(event))
	})
	source.addEventListener('error', console.error)

	console.info(`started listening to ${CHANNEL}`)
}

export const listen = (callback: (ev: MessageEvent<SatelliteEvent>) => void | Promise<void>) => {
	const channel = new BroadcastChannel(CHANNEL)
	channel.addEventListener('message', callback)

	return {
		close: () => channel.close()
	}
}
