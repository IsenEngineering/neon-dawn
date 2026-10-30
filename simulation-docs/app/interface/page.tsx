import { InterfaceApp } from '@/components/neon/interface-app';

export const metadata = {
	title: 'Centre de contrôle — Neon Dawn',
	description: 'Pilote tes satellites sans écrire de code.',
};

export default function Page() {
	return (
		<main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-6">
			<InterfaceApp />
		</main>
	);
}
