import { baseOptions } from "@/lib/layout.shared"
import { Card, Cards } from "fumadocs-ui/components/card"
import { HomeLayout } from "fumadocs-ui/layouts/home"
import { LucideBinary, LucideBookOpen, LucideSatellite } from "lucide-react"

export default () => {
	return <HomeLayout {...baseOptions()}
		className="h-svh"
		links={[
			{
				url: "#todo",
				text: "Simulation"
			},
			{
				url: "/text",
				text: "Documentation",
			},
			{
				url: "/refs",
				text: "Références"
			}
		]}>
		<div className="h-full flex-1 flex flex-col gap-8 justify-center place-items-center
			px-4 md:px-32 lg:px-64 xl:px-96 2xl:px-112 ">
			<h2 className="font-black text-4xl md:text-6xl xl:text-7xl 2xl:text-9xl">NEON-DAWN</h2>
			<Cards className="w-full">
				<Card href="/text"
					icon={<LucideBookOpen/>}
					title="Documentation">
					Documentation du Hackathon
				</Card>
				<Card href="/refs"
					icon={<LucideBinary />}
					title="Références">
					Références du système
				</Card>
				<Card href="/" external={true} icon={<LucideSatellite/>}
 					title="Simulation">
					Accéder à la simulation
				</Card>
			</Cards>
			<img src="/docs/banner.png" alt="Bannière Neon-Dawn" style={{aspectRatio: "1912 / 537"}}
				className="h-1/6 max-h-64 w-auto aspect-auto"/>
		</div>
	</HomeLayout>
}
