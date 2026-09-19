import { useNavigate } from "@solidjs/router"
import { innerNavigationDispatch } from "~/three/navigation/mod"

export default () => {
	const nav = useNavigate()
	return <main data-animation={location.hash.includes("animation")}
		class="h-dvh w-dvw flex flex-col items-center justify-center py-8 z-20 relative bg-white text-black">
		Hello, World
		<div onClick={() => {
			innerNavigationDispatch({ callback: () => nav("/"), page: "accueil" })
		}} class="cursor-pointer">back</div>
	</main>
}
