import Icon from '@/components/icon';
import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';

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
		}
	};
}
