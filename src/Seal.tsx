// Five woodcut-style topic marks. Topic and card labels remain plain text.
export function Seal({ kind }: { kind: string }) {
	return (
		<svg
			viewBox="0 0 72 72"
			stroke="currentColor"
			strokeLinecap="round"
			strokeLinejoin="round"
			strokeWidth="2.3"
			fill="none"
			aria-hidden="true"
		>
			{kind === "today" ? (
				<>
					<circle cx="36" cy="36" r="13" fill="currentColor" />
					{Array.from({ length: 16 }, (_, i) => (
						<path
							key={String(i)}
							d={i % 2 ? "M36 18V12" : "M36 18 33 9 36 3 39 9Z"}
							transform={"rotate(" + i * 22.5 + " 36 36)"}
						/>
					))}
				</>
			) : kind === "work" ? (
				<>
					<path d="M9 48Q26 44 38 17Q46 9 63 6Q58 28 46 39L34 40L39 44Q28 54 9 48ZM6 62Q23 42 53 17M29 52L50 52 56 65H24Z" />
					<path d="M36 33L49 32M30 39L30 30M31 59H49" />
				</>
			) : kind === "love" ? (
				<>
					<path d="M7 27C7 12 23 4 36 20C49 4 65 12 65 27Q65 40 36 62Q7 40 7 27Z" />
					<path d="M36 50Q23 34 36 22Q49 34 36 50ZM36 50Q19 48 16 31Q29 32 36 50Q43 32 56 31Q53 48 36 50Z" />
				</>
			) : kind === "money" ? (
				<>
					<circle cx="36" cy="36" r="27" />
					<circle cx="36" cy="36" r="21" />
					<path
						d="M36 19Q39 33 52 36Q39 39 36 53Q33 39 20 36Q33 33 36 19Z"
						fill="currentColor"
					/>
					<path d="M12 7V17M7 12H17M59 54V66M53 60H65" />
				</>
			) : (
				<>
					<path d="M36 64V47Q36 27 12 27M7 27L18 16M7 27L18 38M36 49Q36 27 60 27M65 27L54 16M65 27L54 38" />
					<path
						d="M36 4Q37 15 45 17Q37 19 36 30Q35 19 27 17Q35 15 36 4Z"
						fill="currentColor"
					/>
				</>
			)}
		</svg>
	);
}
