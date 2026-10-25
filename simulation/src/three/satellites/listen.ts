export default () => {
	const source = new EventSource('/api/events')
	const broadcast = new BroadcastChannel('/api/events')

	source.addEventListener('message', (ev: MessageEvent<string>) => broadcast.postMessage(JSON.parse(ev.data)))
	source.addEventListener('error', console.error)

	console.info("started listening to /api/events")
}

export const listen = (callback: (ev: MessageEvent<SatelliteEvent>) => void | Promise<void>) => {
	const channel = new BroadcastChannel('/api/events')
	channel.addEventListener('message', callback)

	return {
		close: channel.close
	}
}

type Satellite = {
	name: string,
	position: [number, number, number],
	rotation: [number, number, number],
	color: [number, number, number]
}

export type SatelliteEvent = EventSync | EventAdded | EventRemoved | EventPing | EventUpdated

type EventSync = {
	type: "sync",
	teams: Record<string, Satellite[]>
}

type EventAdded = {
	type: "added",
	team: string,
	satellite: Satellite
}

type EventRemoved = {
	type: "removed",
	team: string,
	name: string
}

type EventPing = {
	type: "ping",
	team: string,
	name: string
}

type EventUpdated = {
	type: "updated",
	team: string,
	name: string,
	new_name?: string,
	color?: [number, number, number],
	position?: [number, number, number],
	rotation?: [number, number, number]
}
