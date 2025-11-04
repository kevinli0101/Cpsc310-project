import * as path from "node:path";
import * as fs from "node:fs/promises";
import { InsightDataset, InsightDatasetKind } from "../IInsightFacade";
import { DatasetRow } from "../FacadeData";

const DATA_DIR = path.resolve("./data");

export async function writeDatasetToDisk(id: string, kind: InsightDatasetKind, rows: DatasetRow[]): Promise<void> {
	await fs.mkdir(DATA_DIR, { recursive: true });
	const filePath = path.join(DATA_DIR, id + ".json");
	const payload = { kind, rows: rows.map((r) => r.toObject()) };
	await fs.writeFile(filePath, JSON.stringify(payload));
}

export async function collectDatasetsFromDisk(seen: Set<string>): Promise<InsightDataset[]> {
	const out: InsightDataset[] = [];
	await fs.mkdir(DATA_DIR, { recursive: true });
	const entries = await fs.readdir(DATA_DIR, { withFileTypes: true });

	const candidates: Array<{ id: string; filePath: string }> = [];
	for (const ent of entries) {
		if (!ent.isFile() || !ent.name.endsWith(".json")) continue;
		const id = path.parse(ent.name).name;
		if (seen.has(id)) continue;
		candidates.push({ id, filePath: path.join(DATA_DIR, ent.name) });
	}

	const tasks: Array<Promise<InsightDataset | null>> = candidates.map(async (c) => readDatasetFile(c.filePath, c.id));

	const results = await Promise.all(tasks);
	for (const r of results) if (r) out.push(r);
	out.sort((a, b) => a.id.localeCompare(b.id));
	return out;
}

export async function readDatasetFile(filePath: string, id: string): Promise<InsightDataset | null> {
	try {
		const text: string = await fs.readFile(filePath, "utf8");
		const parsed: any = JSON.parse(text);
		const kind = parsed?.kind as InsightDatasetKind | undefined;
		const rows = parsed?.rows;
		if ((kind !== InsightDatasetKind.Sections && kind !== InsightDatasetKind.Rooms) || !Array.isArray(rows))
			return null;
		return { id, kind, numRows: rows.length };
	} catch {
		return null;
	}
}

export const DATA_DIR_PATH = DATA_DIR;
