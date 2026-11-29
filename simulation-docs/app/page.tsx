import { baseOptions } from "@/lib/layout.shared"
import { Card, Cards } from "fumadocs-ui/components/card"
import { HomeLayout } from "fumadocs-ui/layouts/home"
import { LucideBinary, LucideBookOpen, LucideGamepad2, LucideSatellite } from "lucide-react"
import Image from "next/image"

export default () => {
	return <HomeLayout {...baseOptions()}
		className="h-svh"
		links={[
			{
				url: "/",
				external: true,
				text: "Simulation"
			},
			{
				url: "/interface",
				text: "Interface"
			},
			{
				url: '/leaderboard',
				text: 'Classement'
			},
			{
				url: "/text",
				text: "Documentation",
			},
			{
				url: "/refs/satellites/registerSatellite",
				text: "Références"
			}
		]}>
		<div className="h-full flex-1 flex flex-col gap-8 justify-center place-items-center
			px-4 md:px-32 lg:px-64 xl:px-96 2xl:px-112 ">
			<div className="font-black text-4xl md:text-6xl xl:text-6xl 2xl:text-7xl
				flex flex-row items-start">
				NEON-DAWN
				<Image width={64} height={64} className="ml-2 w-8 h-8 2xl:w-16 2xl:h-16"
					src="/docs/ie.png" alt="IsenEngineering"/>
			</div>
			<Cards className="w-full">
				<Card href="/text"
					icon={<LucideBookOpen/>}
					title="Documentation">
					Documentation du Hackathon
				</Card>
				<Card href="/refs/satellites/registerSatellite"
					icon={<LucideBinary />}
					title="Références">
					Références du système
				</Card>
				<Card href="/interface"
					icon={<LucideGamepad2/>}
					title="Centre de contrôle">
					Piloter tes satellites sans code
				</Card>
				<Card href="/" external={true} icon={<LucideSatellite/>}
 					title="Simulation">
					Accéder à la simulation
				</Card>
			</Cards>
			<img src="/docs/banner.png" alt="Bannière Neon-Dawn"
				className="w-auto aspect-auto object-contain"/>
		</div>
	</HomeLayout>
}
