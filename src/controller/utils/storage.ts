import * as path from "node:path";
import * as fs from "node:fs/promises";
import { InsightDatasetKind } from "../IInsightFacade";
import { DatasetRow, Section, Room } from "../FacadeData";
import { DatasetObject } from "../InsightFacade";

const DATA_DIR = path.resolve("./data");

// Helpers are needed since persisted data has field names that differ from FacadeData classes
function reconstructSection(r: any): Section | null {
	if (!r || typeof r !== "object") return null;
	if (r.uuid === undefined || r.id === undefined || r.dept === undefined) return null;

	return new Section(r.uuid, r.id, r.title, r.instructor, r.dept, r.year, r.avg, r.pass, r.fail, r.audit);
}

function reconstructRoom(r: any): Room | null {
	if (!r || typeof r !== "object") return null;

	return new Room(
		r.fullname,
		r.shortname,
		r.number,
		r.name,
		r.address,
		r.lat,
		r.lon,
		r.seats,
		r.type,
		r.furniture,
		r.href
	);
}

export async function writeDatasetToDisk(id: string, kind: InsightDatasetKind, rows: DatasetRow[]): Promise<void> {
	await fs.mkdir(DATA_DIR, { recursive: true });
	const filePath = path.join(DATA_DIR, id + ".json");
	const payload = { kind, rows: rows.map((r) => r.toObject()) };
	await fs.writeFile(filePath, JSON.stringify(payload));
}

export async function collectDatasetsFromDisk(seen: Set<string>): Promise<DatasetObject[]> {
	const out: DatasetObject[] = [];
	await fs.mkdir(DATA_DIR, { recursive: true });
	const entries = await fs.readdir(DATA_DIR, { withFileTypes: true });

	const candidates: Array<{ id: string; filePath: string }> = [];
	for (const ent of entries) {
		if (!ent.isFile() || !ent.name.endsWith(".json")) continue;
		const id = path.parse(ent.name).name;
		if (seen.has(id)) continue;
		candidates.push({ id, filePath: path.join(DATA_DIR, ent.name) });
	}

	const tasks: Array<Promise<DatasetObject | null>> = candidates.map(async (c) => readDatasetFile(c.filePath, c.id));

	const results = await Promise.all(tasks);
	for (const r of results) if (r) out.push(r);
	out.sort((a, b) => a.id.localeCompare(b.id));
	return out;
}

export async function readDatasetFile(filePath: string, id: string): Promise<DatasetObject | null> {
	try {
		const text: string = await fs.readFile(filePath, "utf8");
		const parsed: any = JSON.parse(text);
		const kind = parsed?.kind as InsightDatasetKind | undefined;
		const rows = parsed?.rows;

		if ((kind !== InsightDatasetKind.Sections && kind !== InsightDatasetKind.Rooms) || !Array.isArray(rows)) {
			return null;
		}

		const dataset = new DatasetObject(id, kind, rows.length);

		if (kind === InsightDatasetKind.Sections) {
			dataset.sections = rows.map(reconstructSection).filter((r): r is Section => r !== null);
		} else {
			dataset.sections = rows.map(reconstructRoom).filter((r): r is Room => r !== null);
		}

		dataset.numRows = dataset.sections.length;
		return dataset;
	} catch {
		return null;
	}
}

export const DATA_DIR_PATH = DATA_DIR;
