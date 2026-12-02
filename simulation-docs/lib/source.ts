import { loader } from "fumadocs-core/source";
import { lucideIconsPlugin } from "fumadocs-core/source/lucide-icons";
import { defineDocs } from "fumadocs-mdx/macro";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { openapi } from "./openapi";
import z from "zod";

const docs = defineDocs({
	dir: "content/docs",
	docs: {
		schema: pageSchema.and(
			z.object({
				hidden: z.boolean().optional(),
			}),
		),
		postprocess: {
			includeProcessedMarkdown: true,
		},
	},
	meta: {
		schema: metaSchema,
	},
});

const api = defineDocs({
	dir: "content/refs",
	docs: {
		schema: pageSchema,
	},
	meta: {
		schema: metaSchema,
	},
});

export const source = loader({
	baseUrl: "/text",
	source: docs.toFumadocsSource(),
	plugins: [lucideIconsPlugin()],
});

export const source_api = loader(
	{
		docs: api.toFumadocsSource(),
		openapi: await openapi.staticSource({
			groupBy: "tag",
		}),
	},
	{
		baseUrl: "/refs",
		plugins: [openapi.loaderPlugin()],
	},
);
