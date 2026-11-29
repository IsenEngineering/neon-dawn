import { baseOptions } from '@/lib/layout.shared';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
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
