'use client';
import { createOpenAPIPage } from 'fumadocs-openapi/ui';

export const OpenAPIPage = createOpenAPIPage({
	generateTypeScriptDefinitions: false,
	playground: {
		enabled: false
	},
});
