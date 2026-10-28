import { Object3D } from "three/webgpu"
import create_instances from "./instances"
import { listen, start_event_stream } from "./events"

export default async (obstacles: Object3D[]) => {
	const { instance, lights, trails, lasers, ...handle } = await create_instances()
	start_event_stream()

	const channel = listen(({ data }) => {
		switch (data.type) {
			case 'ping':
				handle.ping([data.team, data.name])
				break
			case 'laser':
				handle.laser([data.team, data.name], obstacles)
				break
			case 'added': {
				const id: [string, string] = [data.team, data.satellite.name]
				handle.instanciate(id)
				handle.update_color(id, data.satellite.color)
				handle.update(id, data.satellite.position, data.satellite.rotation)
				break
			}
			case 'removed':
				handle.remove([data.team, data.name])
				break
			case 'updated': {
				const id: [string, string] = [data.team, data.name]
				if (data.position) handle.update_position(id, data.position)
				if (data.rotation) handle.update_rotation(id, data.rotation)
				if (data.color) handle.update_color(id, data.color)
				if (data.new_name) handle.update_name(id, data.new_name)
				break
			}
			case 'sync':
				for (const [team, satellites] of Object.entries(data.teams)) {
					for (const satellite of satellites) {
						const id: [string, string] = [team, satellite.name]
						handle.instanciate(id)
						handle.update_color(id, satellite.color)
						handle.update(id, satellite.position, satellite.rotation)
					}
				}
				break
		}
	})

	return {
		channel,
		instance,
		lights,
		trails,
		lasers,
		position: handle.position
	}
}
