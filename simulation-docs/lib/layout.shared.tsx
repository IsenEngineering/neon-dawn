import Icon from '@/components/icon';
import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { Github } from '@/components/icon';

export function baseOptions(): BaseLayoutProps {
	return {
		searchToggle: {
			enabled: false
		},
		nav: {
			title: <>
				<Icon width={32} height={32}/>
				<span className="font-medium">Neon Dawn</span>
			</>,
		},
		githubUrl: "https://github.com/IsenEngineering/neon-dawn",
		links: [
			{
				type: "icon",
				icon: <Github/>,
				url: "https://discord.isenengineering.fr",
				text: "Discord",
				external: true,
			}
		]
	};
}
