import { createMDX } from 'fumadocs-mdx/next';
import { remarkMdxMermaid } from 'fumadocs-core/mdx-plugins';
import type { NextConfig } from 'next';

const withMDX = createMDX();

const config: NextConfig = {
	reactStrictMode: true,
	output: 'export',
	basePath: "/docs",
	distDir: "./dist",
	skipTrailingSlashRedirect: true,
	experimental: {
		cpus: 1
	},
	images: {
		unoptimized: true
	},
};

export default withMDX(config);
