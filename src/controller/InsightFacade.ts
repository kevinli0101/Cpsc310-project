import { IInsightFacade, InsightDataset, InsightDatasetKind, InsightError, InsightResult } from "./IInsightFacade";
import JSZip from "jszip";

import { DummySection, Section } from "./InsightFacadeSection";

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

		const numRows = sections.length;
		const ds = new DatasetObject(id, kind, numRows);
		ds.sections = sections;

		this._datasets.set(id, ds);

		return Array.from(this._datasets.keys());
	}

	public async removeDataset(id: string): Promise<string> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::removeDataset() is unimplemented! - id=${id};`);
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::performQuery() is unimplemented! - query=${query};`);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::listDatasets is unimplemented!`);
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
