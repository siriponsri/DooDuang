import type { Receipt } from "./client";
import type { RequestData } from "./config";

export type CardReading = { lead: string; watch?: string; act?: string };
export function cardReading(_deck: string, card: Receipt["cards"][number], _topic: RequestData["topic"]): CardReading {
  return { lead: card.reversed && card.reverse ? card.reverse : card.meaning };
}
