export function Almanac({ overview }: { overview: boolean }) {
	const ticks = Array.from({ length: 72 }, (_, i) => {
		const major = i % 6 === 0;
		return (
			<line
				key={String(i)}
				x1="260"
				y1="39"
				x2="260"
				y2={major ? 53 : 46}
				transform={`rotate(${i * 5} 260 220)`}
				strokeWidth={major ? 1.1 : 0.55}
			/>
		);
	});

	return (
		<svg
			viewBox="0 0 520 440"
			role="img"
			aria-labelledby="almanac-title"
			xmlns="http://www.w3.org/2000/svg"
		>
			<title id="almanac-title">แผนที่ฟ้าราศีและนกในตำนาน</title>
			<g
				fill="none"
				stroke="currentColor"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				<circle cx="260" cy="220" r="181" strokeWidth="0.7" />
				<circle cx="260" cy="220" r="169" strokeWidth="1.2" />
				<circle cx="260" cy="220" r="151" strokeWidth="0.65" />
				<circle cx="260" cy="220" r="113" strokeWidth="0.8" />
				<circle cx="260" cy="220" r="105" strokeWidth="0.5" />
				{ticks}
				{Array.from({ length: 12 }, (_, i) => (
					<g key={String(i)} transform={`rotate(${i * 30} 260 220)`}>
						<line x1="260" y1="51" x2="260" y2="69" strokeWidth="0.7" />
						<path d="M255 60 L260 55 L265 60 L260 65 Z" strokeWidth="0.65" />
						<line x1="260" y1="69" x2="260" y2="107" strokeWidth="0.6" />
					</g>
				))}
				<path
					d="M260 115 L365 220 L260 325 L155 220 Z M155 220 L260 115 L365 220 L260 325 Z"
					strokeWidth="0.8"
				/>
				<path
					d="M186 146 L334 146 L334 294 L186 294 Z"
					strokeWidth="0.65"
					transform="rotate(45 260 220)"
				/>
				<circle cx="260" cy="220" r="73" strokeWidth="0.7" />
				<circle cx="260" cy="220" r="59" strokeWidth="0.5" />
				<path
					d="M260 162 C268 183 283 194 304 199 C283 206 268 221 260 242 C252 221 237 206 216 199 C237 194 252 183 260 162 Z"
					strokeWidth="0.8"
				/>
				<path
					d="M260 178 C265 190 272 197 283 200 C272 204 265 212 260 223 C255 212 248 204 237 200 C248 197 255 190 260 178 Z"
					strokeWidth="0.55"
				/>
				<circle cx="260" cy="199" r="3" fill="#C5A064" stroke="none" />
				<path
					className="orbit"
					data-overview={overview}
					pathLength="1"
					d="M118 111 A181 181 0 0 1 396 101"
					stroke="#C5A064"
					strokeWidth="2.2"
				/>
				<path
					d="M405 55 C395 66 398 83 411 89 C401 89 392 82 391 72 C390 63 396 56 405 55 Z"
					fill="#C5A064"
					stroke="none"
				/>
				<path
					d="M48 315 C61 306 70 308 76 313 C74 299 86 293 96 299 C103 288 119 291 121 303 C130 296 144 301 142 311 C150 309 159 313 162 320 C145 316 136 323 122 322 C106 321 99 315 87 320 C73 325 62 320 48 323"
					strokeWidth="1.1"
				/>
				<path
					d="M57 329 C72 326 79 333 92 328 C104 324 113 330 125 331 C136 332 145 326 155 327 M81 309 C84 303 91 303 95 308 M105 300 C111 300 115 304 114 310"
					strokeWidth="0.55"
				/>
				<path
					d="M348 359 C361 352 373 354 379 360 C380 348 391 344 400 351 C408 339 424 343 425 355 C435 349 447 355 445 365 C457 363 467 368 470 375 C454 371 442 378 428 376 C414 374 404 370 392 375 C378 380 364 374 348 378"
					strokeWidth="1.1"
				/>
				<path
					d="M365 384 C377 381 385 386 397 382 C411 378 421 385 433 384 C443 384 452 380 462 381 M386 356 C389 351 395 352 398 357 M410 350 C416 350 420 355 419 361"
					strokeWidth="0.55"
				/>
				{/* A bird crosses the atlas edge, drawn as a single original contour. */}
				<path
					d="M80 180 C96 174 109 167 121 155 C135 141 145 124 151 105 C154 93 152 80 146 70 C157 75 166 87 168 99 C175 90 179 79 178 66 C190 80 191 98 185 113 C197 107 207 96 212 82 C216 103 207 123 192 137 C181 147 170 154 155 162 C171 162 185 157 198 149 C190 162 176 171 159 175 C149 178 138 178 128 178 C119 184 111 192 105 201 C102 209 101 218 103 225 C97 220 94 212 94 205 C88 209 83 214 79 220 C79 211 82 203 87 197 C77 197 69 195 62 191 C69 189 75 185 80 180 Z"
					fill="var(--paper, #fafaf8)"
					strokeWidth="1.35"
				/>
				<path
					d="M119 155 C131 146 142 132 151 116 M127 160 C143 151 156 138 165 122 M139 163 C157 154 171 142 181 130 M151 168 C166 164 178 158 188 153 M97 192 C105 185 113 178 123 173 M78 188 C87 187 95 183 102 178"
					strokeWidth="0.65"
				/>
				<path
					d="M105 201 C114 198 123 200 130 205 C125 198 120 193 113 190 M105 204 C110 211 118 215 127 216 M100 222 C99 232 95 239 89 245 M103 225 C106 234 107 241 105 247"
					strokeWidth="0.7"
				/>
				<path
					d="M78 180 C73 174 69 171 64 171 C60 171 57 174 56 178 C52 179 48 180 44 183 C49 184 53 184 57 183 C60 187 65 189 70 188"
					strokeWidth="1"
				/>
				<circle cx="63" cy="177" r="1" fill="currentColor" stroke="none" />
				<path
					d="M58 173 C57 167 60 162 65 159 C64 165 66 168 69 171 M65 171 C68 165 72 163 77 163 C74 167 73 170 73 174"
					strokeWidth="0.7"
				/>
				<path
					d="M112 208 C118 221 128 230 140 234 C129 235 119 231 111 224 M116 214 C119 228 125 237 134 243"
					strokeWidth="0.65"
				/>
			</g>
		</svg>
	);
}
