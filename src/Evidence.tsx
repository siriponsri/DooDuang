import { evidence, type Source } from "./catalog";

export function Evidence({
	ids,
	v,
	system,
}: {
	ids: Source[];
	v: number;
	system: string;
}) {
	return (
		<details>
			<summary>ที่มาและวิธีอ่าน</summary>
			{[...new Set([...ids, "original" as const])].map((id) => {
				const e = evidence(id, v, system);
				return (
					<p key={id}>
						<a href={e.uri} target="_blank" rel="noreferrer">
							{e.title}
						</a>{" "}
						({e.creator})<br />
						{e.section}
						<br />
						<small>
							{e.source_id} / {e.system_id} / {e.school_id} / {e.rule_id} /{" "}
							{e.engine_version} / เนื้อหา {e.content_version} / การตั้งค่าฉบับ{" "}
							{e.configuration_revision}
						</small>
					</p>
				);
			})}
		</details>
	);
}
