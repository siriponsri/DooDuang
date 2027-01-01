// Original Siamese cat, a lapis night sky and a brass astrolabe.
const ink = "#182333",
	ivory = "#fff7df",
	gold = "#c5a064",
	paper = "#eee3cb";
function Light({
	x,
	y,
	r = 1,
	color = gold,
}: {
	x: number;
	y: number;
	r?: number;
	color?: string;
}) {
	return (
		<path
			transform={`translate(${x} ${y}) scale(${r})`}
			fill={color}
			stroke="none"
			d="M0-21Q2-3 16 0Q2 3 0 21Q-3 3-16 0Q-3-3 0-21"
		/>
	);
}
export function Dao({
	pose = 0,
	mini = false,
	stage = false,
}: {
	pose?: number;
	mini?: boolean;
	stage?: boolean;
}) {
	return (
		<svg
			viewBox={
				stage ? "108 49 440 399" : mini ? "102 94 388 333" : "0 0 620 510"
			}
			className="dao"
			role="img"
			aria-label="น้องดาว แมววิเชียรมาศยกอุ้งเท้า"
		>
			{!mini && (
				<g>
					<circle cx="316" cy="245" r="230" fill="#192938" />
					<circle
						cx="316"
						cy="245"
						r="219"
						stroke={gold}
						strokeWidth="1.5"
						fill="none"
					/>
					<circle
						cx="316"
						cy="245"
						r="182"
						stroke={gold}
						opacity=".65"
						fill="none"
					/>
					<g
						className="orbit"
						style={{
							transformOrigin: "316px 245px",
							transform: "rotate(" + pose * 14 + "deg)",
						}}
					>
						{Array.from({ length: 72 }, (_, i) => (
							<path
								key={String(i)}
								transform={"rotate(" + i * 5 + " 316 245)"}
								d={i % 6 === 0 ? "M316 29v20l-5 6 5 6 5-6-5-6" : "M316 29v7"}
								fill="none"
								stroke={gold}
								strokeWidth={i % 6 === 0 ? 2 : 1}
							/>
						))}
					</g>
					<g fill="none" stroke={gold} strokeWidth="1.7">
						<ellipse
							cx="314"
							cy="269"
							rx="293"
							ry="82"
							transform="rotate(-18 314 269)"
						/>
						<path
							d="M115 263 153 240 165 174 204 150 218 98"
							strokeDasharray="4 5"
						/>
					</g>
					<g fill={ivory}>
						{[
							[115, 263],
							[153, 240],
							[165, 174],
							[204, 150],
							[218, 98],
							[372, 64],
							[418, 119],
							[444, 224],
							[490, 294],
							[189, 322],
							[360, 103],
							[257, 81],
						].map(([x, y]) => (
							<circle key={x} cx={x} cy={y} r="3" />
						))}
					</g>
					<path d="M262 56a55 55 0 1 0 80 64 51 51 0 0 1-80-64" fill={gold} />
					<Light x={134} y={207} r={0.7} />
					<Light x={364} y={84} r={0.6} color={ivory} />
					<Light x={174} y={288} color={ivory} r={0.58} />
					<circle
						cx="535"
						cy="139"
						r="13"
						fill={paper}
						stroke={ink}
						strokeWidth="3"
					/>
				</g>
			)}
			<g
				stroke={ink}
				strokeWidth="5"
				strokeLinecap="round"
				strokeLinejoin="round"
			>
				{!stage && (
					<path
						fill="#d4bbd3"
						d="M135 404Q64 402 84 365Q99 343 131 363Q120 316 175 303C225 288 240 350 276 367L475 358Q512 315 541 360Q547 375 534 389C618 396 575 428 510 427Z"
					/>
				)}
				<g className="tail" key={"tail" + pose}>
					<path
						fill={ivory}
						d="M330 380C411 370 444 376 461 342C484 297 423 304 447 271C471 240 550 293 514 364Q479 430 335 423Z"
					/>
					<path
						fill={ink}
						d="M451 319C447 305 430 284 447 271Q469 249 504 282Q468 270 451 319"
					/>
					<path
						d="M462 340Q489 322 521 339M446 360Q466 357 497 389"
						strokeWidth="10"
						fill="none"
					/>
				</g>
				<path
					fill={ivory}
					d="M232 243C240 298 160 302 157 376Q151 440 258 427L381 423Q429 393 388 341Q357 319 371 253Z"
				/>
				<path
					d="M237 304Q202 339 212 391M198 405Q269 395 260 355Q256 333 239 329"
					fill="none"
				/>
				<path fill={ink} d="M213 416Q247 383 276 403L291 424H206Z" />
				<g key={"paw" + pose} className="reach">
					<path
						fill={ivory}
						d="M342 287C357 259 390 250 404 208Q408 184 424 186Q438 181 444 191Q464 192 458 215C453 252 430 294 378 316"
					/>
					<path
						fill={ink}
						d="M397 225Q404 216 404 208Q408 184 424 186Q438 181 444 191Q464 192 458 215L451 236Q429 219 397 225"
					/>
					<path d="M420 188l-3 10m26-8-4 10" stroke={ivory} strokeWidth="3" />
				</g>
				<g key={"look" + pose} className="look">
					<g transform="rotate(-11 293 218)">
						<path
							fill={ivory}
							d="M204 212Q191 168 203 116Q219 111 255 156Q296 142 327 156Q353 123 380 117Q387 159 375 197C414 269 335 298 273 288C208 285 175 254 204 212Z"
						/>
						<path
							fill={ink}
							d="M204 193Q189 157 203 116Q222 112 255 156Q220 165 204 193M327 156Q353 123 380 117Q387 159 375 197Q359 169 327 156"
						/>
						<path
							stroke="none"
							fill={paper}
							d="M208 132Q223 138 236 155L211 171ZM371 134Q363 137 346 156L369 170Z"
						/>
						<path
							stroke="none"
							fill={ink}
							d="M239 220C242 192 276 182 300 203C314 213 320 205 331 192C351 172 377 198 373 224C368 248 331 269 301 257C268 249 231 255 239 220Z"
						/>
						<g fill="#78d3b0" stroke="none">
							<ellipse cx="280" cy="220" rx="14" ry="16" />
							<ellipse cx="349" cy="211" rx="12" ry="15" />
						</g>
						<g fill={ink} stroke="none">
							<ellipse cx="285" cy="216" rx="7" ry="11" />
							<ellipse cx="353" cy="208" rx="6" ry="10" />
						</g>
						<path
							stroke="none"
							fill={ivory}
							d="M293 245Q299 230 317 232Q340 213 350 239Q355 256 329 262Q298 270 293 245"
						/>
						<path d="M312 232l12-2-4 7Z" fill={gold} strokeWidth="3" />
						<path
							d="M320 237q-2 12-12 9m12-9q3 10 12 5M251 246l-47-11m52 20-54 2m153-24 43-17m-39 27 44 1"
							strokeWidth="3.4"
							fill="none"
						/>
						<Light x={300} y={177} r={0.62} color="#b07528" />
					</g>
				</g>
				<path
					fill="#78d3b0"
					d="M238 272Q293 306 363 275L360 299Q289 325 238 291Z"
				/>
				<circle cx="306" cy="313" r="20" fill={gold} />
				<path d="M297 312h18m-9 0v12" strokeWidth="3" />
				<path
					fill={ivory}
					d="M270 330Q265 382 291 417L337 413Q320 367 326 351"
				/>
				<path
					fill={ink}
					d="M280 396Q289 390 329 393Q350 391 352 413Q321 426 288 417Z"
				/>
				<path stroke={ivory} strokeWidth="2.5" d="m330 408 2 9m9-10 2 8" />
				{!stage && (
					<g key={"nova" + pose} className="nova">
						<path
							fill={pose === 2 ? paper : gold}
							d="M441 82Q452 124 492 139Q450 149 433 184Q425 149 383 134Q427 126 441 82Z"
						/>
						<path fill={ivory} strokeWidth="2" d="m439 113 8 21-12 20-7-21Z" />
						<path
							d="m395 104-9-12m91 16 12-13m-9 73 12 6"
							stroke={gold}
							strokeWidth="4"
						/>
					</g>
				)}
				{stage && (
					<path d="M105 432 Q271 426 538 431" fill="none" strokeWidth="4" />
				)}
				{!mini && (
					<g>
						<path
							fill="#77c9ac"
							d="M70 436Q35 436 46 412Q62 393 86 404Q75 380 106 368Q141 356 158 395Q161 379 192 382Q215 386 216 412L410 416C418 369 469 371 483 398Q537 379 545 413Q589 405 596 433Q556 461 464 448L134 453Z"
						/>
						<path
							fill={ivory}
							d="M75 451Q107 433 136 444C171 408 210 431 218 442Q254 402 297 426Q348 393 378 427Q420 412 447 443Q480 428 530 455L456 461H160Z"
						/>
					</g>
				)}
			</g>
		</svg>
	);
}
