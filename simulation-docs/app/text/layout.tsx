import { source } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/spacious';
import { baseOptions } from '@/lib/layout.shared';
import { LucideBinary, LucideBookOpen, LucideSatellite } from 'lucide-react';

export default function Layout({ children }: LayoutProps<'/text'>) {
	return <DocsLayout tree={source.getPageTree()} {...baseOptions()}
		tabs={[
			{
				icon: <LucideBookOpen className='stroke-white stroke-2 h-5 w-5'/>,
				url: "/text",
				title: "Documentation"
			},
			{
				icon: <LucideBinary className="stroke-white stroke-2 h-5 w-5" />,
				url: "/refs/satellites/registerSatellite",
				title: "Références"
			}
		]}>
		{children}
	</DocsLayout>
}
