import { IInsightFacade, InsightDataset, InsightDatasetKind, InsightError, InsightResult } from "./IInsightFacade";
import JSZip from "jszip";
// import { fail } from "node:assert";

import { promises as fs } from "fs";
import path from "path";
import { DummySection, Section } from "./InsightFacadeSection";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
export default class InsightFacade implements IInsightFacade {
	private _datasets: InsightDataset[] = [];

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// Check for valid id, no underscores or whitespace only
		if (id.match("^(?!\\s*$)[^_]+$") === null) {
			throw new InsightError("Invalid ID!");
		}

		// Check if the zipfile exists
		if (await zipExists(id)) {
			throw new InsightError("Duplicate ID!");
		}

		await saveZipToDisk(id, content);

		const zipData = Buffer.from(content, "base64");
		const zip = await JSZip.loadAsync(zipData);
		if (!zip.folder("courses")) {
			throw new InsightError("Invalid content!");
		}

		const sections = await extractSectionsFromZip(zip, id);

		if (sections.length === 0) {
			await safeUnlink(zipPathOf(id));
			throw new InsightError("Invalid content: no valid sections.");
		}

		const numRows = sections.length;
		const ds = new DatasetObject(id, kind, numRows);
		ds.sections = sections;

		this._datasets.push(ds);

		return [ds.id];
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
}

// Get all the file and store into entries. Then we use toSection to change the information in the file to Section.
// Finally we store the section to sections and return it.
async function extractSectionsFromZip(zip: JSZip, datasetId: string): Promise<Section[]> {
	const entries = zip.filter((relPath, file) => {
		if (file.dir) return false;
		if (relPath.endsWith("/")) return false;
		return !relPath.startsWith("__MACOSX/");
	});

	const sections: Section[] = [];

	for (const e of entries) {
		let text: string;
		try {
			text = await e.async("string"); // FIXME: use Promise.all(...)
		} catch {
			continue;
		}

		let parsed: any;
		try {
			parsed = JSON.parse(text);
		} catch {
			continue;
		}

		const rows = Array.isArray(parsed?.result) ? parsed.result : [];

		for (const row of rows) {
			const s = toSection(datasetId, row);
			if (s) sections.push(s);
		}
	}

	return sections;
}

//
async function safeUnlink(p: string): Promise<void> {
	try {
		await fs.unlink(p);
	} catch {}
}

// For the given array of information, check if any of the information is undefined and return the array to an instance of class Section.
function toSection(datasetId: string, r: any): Section | null {
	if (
		typeof r !== "object" ||
		r === null ||
		r.Subject === undefined ||
		r.Course === undefined ||
		r.Avg === undefined ||
		r.Professor === undefined ||
		r.Title === undefined ||
		r.Pass === undefined ||
		r.Fail === undefined ||
		r.Audit === undefined ||
		r.id === undefined ||
		r.Year === undefined ||
		r.Section === undefined
	) {
		return null;
	}
	const MIN_YEAR = 1900;
	const year: number = String(r.Section).toLowerCase() === "overall" ? MIN_YEAR : Number(r.Year);
	return new Section(
		String(r.id),
		datasetId,
		String(r.Title),
		String(r.Professor),
		String(r.Subject),
		year,
		String(r.Course),
		Number(r.Avg),
		Number(r.Pass),
		Number(r.Fail),
		Number(r.Audit)
	);
}

// Make sure the dictionary exist
async function ensureDir(p: string): Promise<void> {
	await fs.mkdir(p, { recursive: true });
}

// Make sure the dataRoot still exist and then save the zip to archives
async function saveZipToDisk(id: string, base64: string): Promise<void> {
	await ensureDir(dataRoot());
	await fs.writeFile(zipPathOf(id), Buffer.from(base64, "base64"));
}

// Path to archives where zip files store
function dataRoot(): string {
	return path.resolve(__dirname, "../../test/resources/archives");
}

// Path of the zipfile in archives
const zipPathOf = (id: string): string => path.join(dataRoot(), `${id}.zip`);

// Check if given zipfile exist
async function zipExists(id: string): Promise<boolean> {
	try {
		await fs.access(zipPathOf(id));
		return true;
	} catch {
		return false;
	}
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
