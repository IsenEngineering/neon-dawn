import NeonDawn from "./dist/index.mjs";

const nd = new NeonDawn({
	token: "woshimbappe",
	baseUrl: "https://nd.isenengineering.fr/api",
	fetch: fetch
})
const PREFIX = "WSMB00"

let i = 0
setInterval(async () => {
	i += 1

	if (i % 300 === 0) {
		for (let j = 0; j < 10; j++) {
			const s = nd.satellite(PREFIX + j)
			s.setColor([Math.floor(25.5 * j), 0, 64])
		}
	}
	for (let j = 0; j < 10; j++) {
		if (i % 1000 === j * 100) {
			const s = nd.satellite(PREFIX + j)
			s.ping()
		}
	}

	for (let j = 0; j < 10; j++) {
		const s = nd.satellite(PREFIX + j)
		const x = Math.cos(i / 500 + j / 5) * (1.5 + Math.cos(i / 500))
		const y = Math.sin(i / 500 + j / 5) * 2
		const z = Math.sin(i / 5000) * 1.1
		const rx = Math.cos(i / 500 + j)

		await s.set([x, y, z], [rx, 0, 0])
	}
}, 10)
