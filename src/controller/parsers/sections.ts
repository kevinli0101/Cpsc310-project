import JSZip = require("jszip");
import { Section } from "../FacadeData";

export async function parseSectionsFromZip(zip: JSZip): Promise<Section[]> {
	const entries = zip.filter((fullPath, file) => {
		if (file.dir) return false;
		const p = fullPath.toLowerCase();
		if (p.includes("__macosx/")) return false;
		return p.startsWith("courses/");
	});

	const texts = await Promise.all(
		entries.map(async (e) => {
			try {
				return await e.async("string");
			} catch {
				return null;
			}
		})
	);

	const sections: Section[] = [];
	for (const t of texts) {
		if (!t) continue;
		let obj: unknown;
		try {
			obj = JSON.parse(t);
		} catch {
			continue;
		}
		const rows: unknown[] = Array.isArray((obj as any)?.result) ? ((obj as any).result as unknown[]) : [];
		for (const row of rows) {
			const s: Section | null = Section.parseObject(row as any);
			if (s) sections.push(s);
		}
	}
	return sections;
}
