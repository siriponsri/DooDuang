import { decks } from "./cards";
export const spreadDecks = [
	"tarot",
	"lenormand",
	"oracle",
	"chinese_cards",
] as const;
// Each guest/day/reading slot has a fixed hidden 5-card hand per deck.
// Its seed deliberately does not depend on picks or on the question.
export async function spread(
	picks: number[],
	seed: (label: string) => Promise<string>,
) {
	return Promise.all(
		spreadDecks.map(async (name, i) => {
			const pool = decks[name].slice();
			let stream = "",
				block = 0;
			async function below(n: number) {
				for (;;) {
					if (!stream) stream = await seed(name + "/" + block++);
					const v = Number.parseInt(stream.slice(0, 4), 16);
					stream = stream.slice(4);
					if (v < 65536 - (65536 % n)) return v % n;
				}
			}
			const hand = [];
			for (let p = 0; p < 5; p++)
				hand.push(pool.splice(await below(pool.length), 1)[0]);
			return [hand[picks[i]].id, i === 0 && (await below(2)) === 1] as const;
		}),
	);
}
