import { baseOptions } from '@/lib/layout.shared';
import { HomeLayout } from 'fumadocs-ui/layouts/home';

export default function Layout({ children }: LayoutProps<'/interface'>) {
	return (
		<HomeLayout
			{...baseOptions()}
			links={[
				{ url: '/', text: 'Simulation', external: true },
				{ url: '/interface', text: 'Interface' },
				{ url: '/leaderboard', text: 'Classement' },
				{ url: '/text', text: 'Documentation' },
				{ url: '/refs/satellites/registerSatellite', text: 'Références' },
			]}
		>
			{children}
		</HomeLayout>
	);
}
