import { Entry, LIGHT_INTENSITY } from "../instances"

export default (entry: Entry) => {
	const steps = 25
	const duration = 500
	const interval_duration = Math.ceil(duration / steps)
	let i = 0

	// LED goes from 1 to 0 to 1 in 500ms
	// cos(0) = 1 -> cos(PI) = -1 -> cos(PI * 2) = 1
	// cos(0) + 1 = 2 -> cos(PI) + 1 = 0 -> cos(PI * 2) + 1 = 2
	// (cos(0)+1)/2... d'où (1 + Math.cos(x * Math.PI * 2)) / 2 pour x dans [0;1]

	const interval = setInterval(() => {
		i++
		entry.light.intensity = LIGHT_INTENSITY * (1 + Math.cos(i / steps * Math.PI * 2)) / 2
	}, interval_duration)

	setTimeout(() => {
		clearInterval(interval)
		entry.light.intensity = LIGHT_INTENSITY
	}, duration)
	return true
}
