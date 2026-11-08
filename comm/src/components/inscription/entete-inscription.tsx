import Location from "~/components/icon/Location"
import Calendar from "~/components/icon/Calendar"

export default () => <>
	<h1 class="text-4xl font-bold">
		Billeterie
	</h1>
	<div class="flex flex-row flex-wrap gap-4 font-light select-none">
		<div class="flex flex-row gap-1 items-center group">
			<Location />
			LOUNGE
		</div>
		<div class="flex flex-row gap-1 items-center group">
			<Calendar />
			3 Décembre 2026 à 14h
		</div>
	</div>
	<p class="font-light">
		Vous recevrez un ticket à la suite de votre inscription.<br/>
		Vous devrez présenter votre ticket pour participer .
	</p>
</>
