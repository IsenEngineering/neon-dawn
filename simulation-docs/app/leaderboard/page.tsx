import { LeaderboardView } from '@/components/neon/leaderboard-view';

export const metadata = {
	title: 'Classement — Neon Dawn',
	description: 'Classement des équipes selon les points attribués à chaque défi.',
};

export default function Page() {
	return (
		<main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 md:px-6">
			<LeaderboardView />
		</main>
	);
}
