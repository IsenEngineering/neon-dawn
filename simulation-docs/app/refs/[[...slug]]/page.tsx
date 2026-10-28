import { source_api } from '@/lib/source';
import {
  DocsBody,
  DocsPage,
} from 'fumadocs-ui/layouts/docs/page';
import type { Metadata } from 'next';
import { OpenAPIPage } from '@/components/api-page';

export default async function Page(props: PageProps<'/refs/[[...slug]]'>) {
	const page = source_api.getPage((await props.params).slug);
	if (!page || page.type !== "openapi") return <>
		Test
	</>

	return <DocsPage full footer={{ enabled: false }}>
		<h1 className="text-[1.75em] font-semibold">{page.data.title}</h1>
		<DocsBody>
			<OpenAPIPage {...page.data.getOpenAPIPageProps()} />
		</DocsBody>
    </DocsPage>
}

export async function generateStaticParams() {
	const params = source_api.generateParams().map(o => ({
		slug: o['slug']
	})).concat({ slug: [] })
	return params;
}

export async function generateMetadata(props: PageProps<'/refs/[[...slug]]'>): Promise<Metadata> {
	const params = await props.params;
	const page = source_api.getPage(params.slug);
	if (!page || page.type !== "openapi") return {}

	return {
		title: page.data.title,
		description: page.data.description,
	};
}
