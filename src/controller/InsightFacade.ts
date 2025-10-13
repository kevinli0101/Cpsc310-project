import {
	IInsightFacade,
	InsightDataset,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
} from "./IInsightFacade";
import * as path from "node:path";
import * as fs from "node:fs/promises";
import JSZip = require("jszip");

import { DummySection, Section } from "./InsightFacadeSection";
const DATA_DIR: string = path.resolve(__dirname, "../../data");

type StoredSection = {
	uuid: string;
	id: string;
	title: string;
	instructor: string;
	dept: string;
	year: number;
	avg: number;
	pass: number;
	fail: number;
	audit: number;
};

export interface StoredDataset {
	kind: InsightDatasetKind;
	rows: StoredSection[];
}

export async function writeDatasetToDisk(id: string, kind: InsightDatasetKind, sections: Section[]): Promise<void> {
	await fs.mkdir(DATA_DIR, { recursive: true });

	const rows: StoredSection[] = [];
	for (const s of sections) {
		const row: StoredSection = {
			uuid: s.uuid,
			id: s.id,
			title: s.title,
			instructor: s.instructor,
			dept: s.dept,
			year: s.year,
			avg: s.avg,
			pass: s.pass,
			fail: s.fail,
			audit: s.audit,
		};
		rows.push(row);
	}

	const payload: StoredDataset = {
		kind: kind,
		rows: rows,
	};

	const fileName: string = id + ".json";
	const filePath: string = path.join(DATA_DIR, fileName);

	await fs.writeFile(filePath, JSON.stringify(payload));
}

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
export default class InsightFacade implements IInsightFacade {
	private _datasets: Map<string, InsightDataset> = new Map<string, InsightDataset>();

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// Check for valid id, no underscores or whitespace only
		if (id.match("^(?!\\s*$)[^_]+$") === null) {
			throw new InsightError("Invalid ID!");
		}

		// When adding caching, use a flag and helper to load cached datasets

		// Check for duplicate id
		if (this._datasets.has(id)) {
			throw new InsightError("Duplicate ID!");
		}

		const filePath: string = path.join(DATA_DIR, id + ".json");
		try {
			await fs.access(filePath);
			throw new InsightError("Duplicate ID!");
		} catch (e: any) {
			if (!(e && e.code === "ENOENT")) {
				throw e;
			}
		}

		let zip: JSZip;
		try {
			const buf = Buffer.from(content, "base64");
			// FIXME: ensure that parsed content directs to a valid zip file
			zip = await JSZip.loadAsync(buf);
		} catch {
			throw new InsightError("Invalid content");
		}

		// const sections = await extractSectionsFromZip(zip, id);
		const sections: Section[] = await this.parseSectionsFromZip(zip);

		if (sections.length === 0) {
			throw new InsightError("Invalid content: no valid sections.");
		}
		await writeDatasetToDisk(id, kind, sections);

		const numRows = sections.length;
		const ds = new DatasetObject(id, kind, numRows);
		ds.sections = sections;

		this._datasets.set(id, ds);

		return Array.from(this._datasets.keys());
	}

	public async removeDataset(id: string): Promise<string> {
		if (id.match("^(?!\\s*$)[^_]+$") === null) {
			throw new InsightError("Invalid ID!");
		}

		const filePath: string = path.join(DATA_DIR, id + ".json");
		let existedSomewhere: boolean = false;

		if (this._datasets.has(id)) {
			this._datasets.delete(id);
			existedSomewhere = true;
		}

		try {
			await fs.unlink(filePath);
			existedSomewhere = true;
		} catch (e: any) {
			if (!(e && e.code === "ENOENT")) {
				throw e;
			}
		}

		if (!existedSomewhere) {
			throw new NotFoundError("Dataset not found");
		}

		return id;
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// filler
		const stub: InsightResult = { id: "stub", value: "stub" };
		return [stub];
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		const result: InsightDataset[] = [];
		const seenIds = new Set<string>();

		this._datasets.forEach((ds, id) => {
			result.push({ id: id, kind: ds.kind, numRows: ds.numRows });
			seenIds.add(id);
		});

		const fromDisk = await this.collectDatasetsFromDisk(seenIds);
		for (const ds of fromDisk) {
			result.push(ds);
		}

		return result;
	}

	private async collectDatasetsFromDisk(seen: Set<string>): Promise<InsightDataset[]> {
		const out: InsightDataset[] = [];

		await fs.mkdir(DATA_DIR, { recursive: true });

		const entries = await fs.readdir(DATA_DIR, { withFileTypes: true });

		const candidates: Array<{ id: string; filePath: string }> = [];
		for (const ent of entries) {
			if (!ent.isFile()) {
				continue;
			}
			if (!ent.name.endsWith(".json")) {
				continue;
			}

			const id = path.parse(ent.name).name;

			if (seen.has(id)) {
				continue;
			}

			const filePath = path.join(DATA_DIR, ent.name);
			candidates.push({ id, filePath });
		}

		const tasks: Array<Promise<InsightDataset | null>> = [];
		for (const c of candidates) {
			tasks.push(this.readDatasetFile(c.filePath, c.id));
		}

		const results = await Promise.all(tasks);
		for (const r of results) {
			if (r !== null) {
				out.push(r);
				seen.add(r.id);
			}
		}
		return out;
	}

	private async readDatasetFile(filePath: string, id: string): Promise<InsightDataset | null> {
		try {
			const text = await fs.readFile(filePath, "utf8");
			const parsed = JSON.parse(text) as StoredDataset;

			if (!Array.isArray(parsed?.rows)) {
				return null;
			}

			const kind: InsightDatasetKind = parsed.kind !== undefined ? parsed.kind : InsightDatasetKind.Sections;

			const numRows = parsed.rows.length;
			return { id, kind, numRows };
		} catch {
			return null;
		}
	}

	// Map Zip rows to Section objects
	private async parseSectionsFromZip(zip: JSZip): Promise<Section[]> {
		const entries = zip.filter((fullPath, file) => {
			if (file.dir) return false;
			const p = fullPath.toLowerCase();
			if (p.includes("__macosx/")) return false;
			return p.startsWith("courses/");
		});

		const texts = await Promise.all(entries.map(async (e) => e.async("string").catch(() => null)));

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
				const s = toSection(row as any);
				if (s) sections.push(s);
			}
		}

		return sections;
	}
}

// For the given array of information, check if any of the information is undefined and return the array to an instance of class Section.
// Takes a JSON row and maps it to a Section object, return object or null
function toSection(row: any): Section | null {
	try {
		const id: string = String(row.id);
		const course: string = String(row.Course);
		const title: string = String(row.Title);
		const professor: string = row.Professor ? String(row.Professor) : "";
		const subject: string = String(row.Subject);
		const year: number = parseYear(row.Year);
		const avg: number = parseFloat(String(row.Avg)) || 0;
		const pass: number = parseInt(String(row.Pass)) || 0;
		const fail: number = parseInt(String(row.Fail)) || 0;
		const audit: number = parseInt(String(row.Audit)) || 0;

		if (!id || !course || !title || !subject || year === undefined) {
			return null;
		}

		return new Section(id, course, title, professor, subject, year, avg, pass, fail, audit);
	} catch {
		return null;
	}
}

function parseYear(year: number): number {
	const MIN_YEAR = 1900;
	let parsedYear: number;

	if (String(year).toLowerCase() === "overall") {
		parsedYear = MIN_YEAR;
	} else {
		parsedYear = parseInt(String(year));
		if (isNaN(parsedYear)) {
			parsedYear = MIN_YEAR;
		}
	}

	return parsedYear;
}

class DatasetObject implements InsightDataset {
	public id: string;
	public kind: InsightDatasetKind;
	public numRows: number;
	private _sections: Section[] | DummySection[];

	constructor(id: string, kind: InsightDatasetKind, numRows: number) {
		this.id = id;
		this.kind = kind;
		this.numRows = numRows;
		this._sections = [];
	}

	public get sections(): Section[] | DummySection[] {
		return this._sections;
	}

	public set sections(value: Section[] | DummySection[]) {
		this._sections = value;
	}
}
