import type { SavedReading, Unfinished } from "./Panel";

export type Session = { day: string; reports: SavedReading[]; pending?: Unfinished; opened?: string };
const key = "dooduang.readings";
export function clearSession() { try { sessionStorage.removeItem(key); } catch { /* unavailable */ } }
export function readSession(day: string): Session | undefined {
	try {
		const raw = sessionStorage.getItem(key);
		if (!raw) return;
		const x = JSON.parse(raw);
		const valid = (item: Unfinished) => item && typeof item === "object" && item.q && typeof item.q.id === "string" && item.q.day === day;
		if (!x || x.day !== day || !Array.isArray(x.reports) || x.reports.length > 6 || !x.reports.every((item: SavedReading) => valid(item) && item.data && typeof item.data === "object") || (x.pending !== undefined && !valid(x.pending)) || (x.opened !== undefined && typeof x.opened !== "string")) { clearSession(); return; }
		return x;
	} catch { clearSession(); return; }
}
export function writeSession(value: Session) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { clearSession(); } }
