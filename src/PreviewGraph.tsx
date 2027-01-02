import { life, normalize } from "./engines";
import { LifeGraph } from "./LifeGraph";

export default function PreviewGraph() {
	const today = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Asia/Bangkok",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
	}).format(new Date());
	const birth = normalize(
		{
			date: "2533-05-15",
			era: "BE",
			time: "",
			certainty: "unknown",
			zone: "Asia/Bangkok",
			province: "",
			dawn: false,
			yun: "",
		},
		today,
	);
	return (
		<div className="sample-graph">
			<h3>กราฟชีวิต</h3>
			<LifeGraph g={life(birth)} topic="today" />
		</div>
	);
}
