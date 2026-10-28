import { useId } from 'react';
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock';
import { render } from 'pele';

const classes = `
.pele {
	--pele-bg: var(--color-fd-background);
	--pele-fg: var(--color-fd-foreground);
	--pele-muted: var(--color-fd-muted-foreground);
	--pele-line: var(--color-fd-muted-foreground);
	--pele-surface: var(--color-fd-background);
	--pele-surface-alt: #e6e4d9;
	--pele-border: var(--color-fd-muted-foreground);
	--pele-accent: var(--color-fd-primary);
	--pele-critical: #af3029;
}`
export function Mermaid({ chart }: { chart: string }) {
    const id = useId();
    try {
        const wide = render(chart, { idPrefix: id });
        const narrow = render(chart, { idPrefix: `${id}narrow`, maxWidth: 320 });

        if (narrow.width >= wide.width) {
			return <>
				<style>{classes}</style>
				<div dangerouslySetInnerHTML={{ __html: wide.svg }} />
            </>;
        }

		return <div className="@container">
			<style>{classes}</style>
            <div className="@max-[600px]:hidden" dangerouslySetInnerHTML={{ __html: wide.svg }} />
            <div className="@min-[600px]:hidden" dangerouslySetInnerHTML={{ __html: narrow.svg }} />
        </div>
    } catch {
        return <CodeBlock title="Mermaid">
            <Pre>{chart}</Pre>
        </CodeBlock>
    }
}
