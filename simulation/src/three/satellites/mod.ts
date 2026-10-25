import satellites_handle from "./handle"
import http_to_broadcast, { listen  } from "./listen"

export default async () => {
	const { instance, ...handle } = await satellites_handle()
	http_to_broadcast()

	const channel = listen(ev => {
		switch (ev.data.type) {
			case 'ping':
				console.info('todo ping')
				break;
			case 'added': {
				const { team, satellite } = ev.data
				handle.instanciate([team, satellite.name])
				handle.update([team, satellite.name], satellite.position, satellite.rotation)
				break
			}
			case 'removed':
				console.info('removed')
				break;
			case 'updated': {
				const { team, name, ...update } = ev.data
				if(update.position) handle.update_position([team, name], update.position)
				if(update.rotation) handle.update_rotation([team, name], update.rotation)
				if(update.color) handle.update_color([team, name], update.color)
				// new_name todo
				break
			}
			case 'sync': {
				Object.entries(ev.data.teams).forEach(([team_id, satellites]) => {
					for (const satellite of satellites) {
						handle.instanciate([team_id, satellite.name])
						handle.update([team_id, satellite.name], satellite.position, satellite.rotation)
					}
				})
				break;
			}
		}
	})

	return {
		channel,
		instance,
		position: handle.position
	}
}
