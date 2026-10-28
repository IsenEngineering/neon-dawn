import { source_api } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';
import { LucideBinary, LucideBookOpen, LucideSatellite } from 'lucide-react';

export default function Layout({ children }: LayoutProps<'/refs'>) {
	return <DocsLayout tree={source_api.getPageTree()} {...baseOptions()}
		tabs={[
			{
				icon: <LucideSatellite className="h-5 w-5 p-0.5"/>,
				url: "/#todo",
				title: "Simulation",
			},
			{
				icon: <LucideBookOpen className="h-5 w-5 p-0.5"/>,
				url: "/text",
				title: "Documentation"
			},
			{
				icon: <LucideBinary className="h-5 w-5 p-0.5"/>,
				url: "/refs",
				title: "Références"
			}
		]}>
		{children}
	</DocsLayout>
}
