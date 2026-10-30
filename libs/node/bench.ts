import NeonDawn, { NeonDawnError } from "./dist/index.mjs";

const INSTANCES = 10;
const SATELLITES_PER_INSTANCE = 10;
const TICK_MS = 25;
const baseUrl = "https://nd.isenengineering.fr/api"
const TOKENS = [
	"team-1", "team-2", "team-3", "team-4", "team-5",
	"team-6", "team-7", "team-8", "team-9", "team-10",
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const rand = (min: number, max: number) => min + Math.random() * (max - min);

interface Orbit {
	radius: number;
	speed: number;
	phase: number;
	inclination: number;
}
const orbits = new Map<string, Orbit>();

function orbitKey(token: string, name: string) {
	return `${token}:${name}`;
}

function randomColor(): [number, number, number] {
	return [
		Math.floor(rand(50, 255)),
		Math.floor(rand(50, 255)),
		Math.floor(rand(50, 255)),
	];
}

async function setupInstance(token: string): Promise<NeonDawn> {
	const nd = new NeonDawn({ token, baseUrl });
	// --- Events: use every event type ---

	nd.addEventListener("open", () => console.log(`[${token}] connected`));
	nd.addEventListener("error", (e) => console.warn(`[${token}] ws error`, e));

	nd.addEventListener("sync", ({ teams }) => {
		console.log(`[${token}] sync: ${Object.keys(teams).length} team(s) known`);
	});

	nd.addEventListener("add", (s) => console.log(`[${token}] + ${s.name}`));
	nd.addEventListener("remove", (s) => console.log(`[${token}] - ${s.name}`));

	nd.addEventListener("ping", ({ name }) => {
    	// React to pings: someone pinged us — ping back sometimes
	    if (Math.random() < 0.2) nd.satellite(name).ping().catch(() => {});
	});

	nd.addEventListener("laser", ({ team, name }) => {
		if (team !== token) console.log(`[${token}] incoming laser from ${team}/${name}!`);
	});

	nd.addEventListener("update", ({ name, newName }) => {
		if (newName) orbits.set(orbitKey(token, newName), orbits.get(orbitKey(token, name))!);
	});

	// --- Create satellites with error handling (name taken, team full) ---
	for (let i = 0; i < SATELLITES_PER_INSTANCE; i++) {
		let name = `SAT${i}`;
		try {
			const sat = await nd.create(name);
			await sat.setColor(randomColor());
			await sat.setRotation([rand(0, Math.PI * 2), rand(0, Math.PI * 2), rand(0, Math.PI * 2)]);
			orbits.set(orbitKey(token, name), {
				radius: rand(1.1, 4),
				speed: rand(0.2, 1.2),
				phase: rand(0, Math.PI * 2),
				inclination: rand(-0.8, 0.8),
			});
		} catch (e) {
			if (e instanceof NeonDawnError && e.isNameTaken) {
				// Take over the existing satellite instead
				const sat = nd.satellite(name);
				await sat.setColor(randomColor());
			} else if (e instanceof NeonDawnError && e.isTeamFull) {
				break;
			} else {
				throw e;
			}
		}
	}

	return nd;
}

async function run() {
	const instances = await Promise.all(TOKENS.slice(0, INSTANCES).map(setupInstance));
	// Subscribe all instances to each other's lasers so events flow
	const offs = instances.map((nd) => nd.addEventListener("laser", (e) => {
		console.log(`laser fired by ${e.team}/${e.name}`);
	}));

const tick = setInterval(() => {
	const t = Date.now() / 1000;
	for (let i = 0; i < 10; i++) {
		const nd = instances[i] as NeonDawn
		nd.list().then((sats) => {
            const n = sats.length;
            if (n === 0) return;

            const bulk: Record<string, { position?: [number, number, number]; rotation?: [number, number, number] }> = {};
            const o0 = orbits.get(orbitKey((nd as any).token ?? "", sats[0]!.name))
                ?? { radius: 2, speed: 0.5, phase: 0, inclination: 0 };

            sats.forEach((s, j) => {
                // Evenly spaced: full circle split into n slices, instance offset i
				const angle = t * o0.speed + Math.PI * 2 * j / 10 + Math.PI * 2 * i / 100

                bulk[s.name] = {
                    position: [
                        Math.cos(angle) * o0.radius,
                        Math.sin(angle) * o0.radius * Math.sin(o0.inclination),
                        Math.sin(angle) * o0.radius * Math.cos(o0.inclination),
                    ],
                    rotation: [t, t * 0.5, 0],
                };
            });

            nd.bulkSet(bulk).catch(() => { });
        }).catch(() => { });
        i++;
	}
}, TICK_MS);

	const actions = setInterval(async () => {
		for (const nd of instances) {
			try {
				const sats = await nd.satellites();
				if (sats.length === 0) continue;
				const lucky = sats[Math.floor(Math.random() * sats.length)];
				const roll = Math.random();
				if (roll < 0.3) {
					await lucky?.ping();
					await lucky?.fire().then(r => {
						if (r.hit.kind === "satellite") console.log(`HIT satellite ${r.hit.team}/${r.hit.name}!`);
						else if (r.hit.kind === "iss") console.log("HIT the ISS!");
						else if (r.hit.kind === "earth") console.log(`HIT earth @ ${r.hit.lat.toFixed(2)},${r.hit.lng.toFixed(2)}`);
					});
				} else if (roll < 0.6) {
					await lucky?.setName(lucky.name + "-x").catch(async (e) => {
						if (e instanceof NeonDawnError && e.isNameTaken) {
							await lucky.setName(`${lucky.name}-${Date.now() % 1000}`);
						}
					});
				}
			} catch { /* keep looping */ }
		}
	}, 5000);

	setTimeout(async () => {
		newFunction(tick);
		clearInterval(actions);
		offs.forEach((off) => off());

		for (const nd of instances) {
			const sats = await nd.satellites();
			for (const s of sats.slice(0, Math.floor(sats.length / 2))) {
				await s.delete().catch(() => { });
			}
			nd.stop_listening(); // closes ws, keeps subscription
			nd.dispose();        // full teardown
		}
		process.exit(0);
	}, 120_000);
}

run().catch(console.error);
function newFunction(tick: NodeJS.Timeout) {
	clearInterval(tick);
}
