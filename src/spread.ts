import { decks } from "./cards";

export async function spread(
	picks: number[],
	seed: (label: string) => Promise<string>,
) {
	const pool = decks.tarot.slice();
	let stream = "",
		block = 0;
	async function below(n: number) {
		for (;;) {
			if (!stream) stream = await seed("tarot/" + block++);
			const v = Number.parseInt(stream.slice(0, 4), 16);
			stream = stream.slice(4);
			if (v < 65536 - (65536 % n)) return v % n;
		}
	}
	const hand: typeof pool = [];
	while (pool.length) hand.push(pool.splice(await below(pool.length), 1)[0]);
	const flipped: boolean[] = [];
	for (let i = 0; i < hand.length; i++) flipped.push((await below(2)) === 1);
	return picks.map((p) => [hand[p].id, flipped[p]] as const);
}
