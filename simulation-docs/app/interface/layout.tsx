import { baseOptions } from '@/lib/layout.shared';
import { HomeLayout } from 'fumadocs-ui/layouts/home';

export default function Layout({ children }: LayoutProps<'/interface'>) {
	return (
		<HomeLayout
			{...baseOptions()}
			links={[
				{ url: '/', text: 'Simulation' },
				{ url: '/interface', text: 'Interface' },
				{ url: '/text', text: 'Documentation' },
				{ url: '/refs', text: 'Références' },
			]}
		>
			{children}
		</HomeLayout>
	);
}
