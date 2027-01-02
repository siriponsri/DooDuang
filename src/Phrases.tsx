// Browsers may break a Thai line inside a compound word. Each phrase stays whole when it fits,
// and a number stays with the words beside it.
export const Phrases = ({ children }: { children: string }) =>
	children
		.replace(/ (?=[\dๆ])|(?<=\d) /g, "\u00a0")
		.split(" ")
		.map((x, i) => (
			<span key={String(i)}>
				{i > 0 && " "}
				<span className="phrase">{x}</span>
			</span>
		));
