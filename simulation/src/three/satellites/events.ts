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

/** Forward the server-sent events stream to a BroadcastChannel. */
export const start_event_stream = () => {
	const source = new EventSource(CHANNEL)
	const broadcast = new BroadcastChannel(CHANNEL)

	source.addEventListener('message', (ev: MessageEvent<string>) => broadcast.postMessage(JSON.parse(ev.data)))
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
