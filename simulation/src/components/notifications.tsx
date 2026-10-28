import { createMemo, createSignal, createStore, For, onSettled } from "solid-js"

type Notification = {
	message: string,
	details?: string,
	duration: number
}

export const castNotification = (notification: Notification) => {
	const broadcast = new BroadcastChannel("notifications")

	broadcast.postMessage(notification)
	broadcast.close()
}

export default () => {
	const enabled = localStorage.getItem('toggle-notification')
	if(enabled === "false") return <></>
	const [notifications, setNotifications] = createStore<Record<string, Notification>>({})
	const [hidden, setHidden] = createSignal(false)
	const maxNotifications = createMemo(() => Math.floor((window.innerHeight - 64) / 100))

	const add = (notification: Notification) => setNotifications(notifications => {
		const id = Math.floor(Math.random() * 10E6).toString(36)
		notifications[id] = notification
		return notifications
	})
	const del = (id: string) => setNotifications(notifications => {
		delete notifications[id]
		return notifications
	})

	onSettled(() => {
		const onKeyPress = (ev: KeyboardEvent) => {
			if(ev.key.toLowerCase() === "n") setHidden(!hidden())
		}
		document.addEventListener('keypress', onKeyPress)

		const broadcast = new BroadcastChannel("notifications")

		broadcast.addEventListener('message', (ev: MessageEvent<Notification>) => add(ev.data))
		broadcast.addEventListener('messageerror', console.error)

		if (localStorage.getItem("first-load") === null) {
			castNotification({
				message: "Bienvenue au Neon-Dawn 🛰️ !",
				details: "Codez, partagez et passez un bon moment.",
				duration: 10
			})
			localStorage.setItem("first-load", "1")
		}

		return () => {
			broadcast.close()
			document.removeEventListener('keypress', onKeyPress)
		}
	})

	const animated = new Set()
	return <section class="absolute top-0 left-0 w-full h-full z-30 text-white pointer-events-none *:pointer-events-auto
		flex flex-col gap-1 items-start justify-start p-4 md:p-8 transition-opacity"
		style={hidden() && 'opacity: 0'}>
		<style>{`
			@keyframes slide-in {
				from { transform: translateY(-100%) }
				to { transform: translateY(0) }
			}
		`}</style>
		<For each={Object.entries(notifications).slice(0, maxNotifications() || 20)}>
			{([id, notification]) => {
				const isNew = !animated.has(id)
				animated.add(id)

				if (isNew) setTimeout(() => {
					del(id)
					animated.delete(id)
				}, notification.duration * 1000)

				return <div
					onClick={() => del(id)}
					class="p-1 2xl:p-2 border backdrop-blur-xs text-xs sm:text-sm
					bg-black/25 border-white/25 max-w-3/4 lg:max-w-2/5"
					style={isNew && "animation: slide-in .3s ease"}>
					<p>{ notification.message }</p>
					<p class="text-white/75 text-xs">{ notification.details }</p>
				</div>
			}}
		</For>
	</section>
}
