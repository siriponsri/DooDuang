import { useEffect, useRef } from "react";

// A finite shower marks a choice. No permanent frame loop or pointer tracking.
export function Firmament({ phase }: { phase: string }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const el = canvas.current;
		const ctx = el?.getContext("2d");
		if (!el || !ctx) return;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)");
		let frame = 0;
		const draw = () => {
			cancelAnimationFrame(frame);
			const w = el.clientWidth,
				h = el.clientHeight,
				d = Math.min(2, devicePixelRatio);
			el.width = w * d;
			el.height = h * d;
			ctx.scale(d, d);
			const start = performance.now();
			const paint = (now: number) => {
				const t = reduced.matches ? 1 : Math.min(1, (now - start) / 1650);
				ctx.clearRect(0, 0, w, h);
				for (let i = 1; i < 128; i++) {
					const angle = i * 2.39996,
						f = ((i * 317) % 139) / 139;
					const x = w * (0.74 + Math.cos(angle) * f * 0.56),
						y = h * (0.41 + Math.sin(angle) * f * 0.68);
					const trail = (1 - t) ** 3;
					const px = x + (w * 0.74 - x) * trail,
						py = y + (h * 0.44 - y) * trail;
					ctx.globalAlpha =
						(0.24 + f * 0.57) * (w < 720 || x > w * 0.46 ? 1 : 0.22);
					ctx.fillStyle = i % 3 === 0 ? "#b1dfd0" : "#bf924e";
					const r = i % 11 === 0 ? 3.6 : 0.6 + f * 0.87;
					ctx.beginPath();
					if (i % 11 === 0) {
						ctx.moveTo(px, py - 1.6 * r);
						ctx.quadraticCurveTo(px, py, px + r, py);
						ctx.quadraticCurveTo(px, py, px, py + 1.6 * r);
						ctx.quadraticCurveTo(px, py, px - r, py);
						ctx.quadraticCurveTo(px, py, px, py - 1.6 * r);
					} else ctx.arc(px, py, r, 0, 2 * Math.PI);
					ctx.fill();
				}
				if (t < 1) frame = requestAnimationFrame(paint);
			};
			paint(start);
		};
		const observer = new ResizeObserver(draw);
		observer.observe(el);
		reduced.addEventListener("change", draw);
		if (phase) draw();
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			reduced.removeEventListener("change", draw);
		};
	}, [phase]);
	return (
		<div className="firmament" aria-hidden="true">
			<canvas ref={canvas} />
		</div>
	);
}
