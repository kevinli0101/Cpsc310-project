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

import { QueryHelpers } from "./QueryHelpers";
import { DatasetRow, Section, Room } from "./FacadeData";
const DATA_DIR = path.resolve("./data");

/**
 * Writes dataset to disk given dataset id, kind and rows to the data folder
 * If data folder does not exist, creates a new folder
 * additional info here
 */
export async function writeDatasetToDisk(id: string, kind: InsightDatasetKind, rows: DatasetRow[]): Promise<void> {
	await fs.mkdir(DATA_DIR, { recursive: true });

	const fileName: string = id + ".json";
	const filePath: string = path.join(DATA_DIR, fileName);

	const datasetKind: InsightDatasetKind = kind;
	const datasetRows: Object[] = [];
	for (const row of rows) {
		datasetRows.push(row.toObject());
	}

	const payload = {
		kind: datasetKind,
		rows: datasetRows,
	};

	const textToWrite: string = JSON.stringify(payload);
	await fs.writeFile(filePath, textToWrite);
}

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
export default class InsightFacade implements IInsightFacade {
	private _datasets: Map<string, InsightDataset> = new Map<string, InsightDataset>();

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		this.assertIdFormat(id);
		this.assertIdNew(id);
		await this.assertNotExistsOnDisk(id);

		let zip: JSZip;
		try {
			const buf = Buffer.from(content, "base64");
			zip = await JSZip.loadAsync(buf);
		} catch {
			throw new InsightError("Invalid content");
		}

		const rowsAny: DatasetRow[] = await this.parseRowsByKind(zip, kind);

		if (rowsAny.length === 0) {
			throw new InsightError("Invalid content: no valid rows.");
		}

		// Call writeDatasetToDisk to store it into cache
		await writeDatasetToDisk(id, kind, rowsAny);

		const numRows: number = rowsAny.length;
		const ds: DatasetObject = new DatasetObject(id, kind, numRows);
		ds.sections = rowsAny;

		this._datasets.set(id, ds);

		const keysArray: string[] = [];
		this._datasets.forEach((_v: InsightDataset, k: string) => {
			keysArray.push(k);
		});
		return keysArray;
	}

	private async parseRowsByKind(zip: JSZip, kind: InsightDatasetKind): Promise<DatasetRow[]> {
		const rows: DatasetRow[] = [];

		if (kind === InsightDatasetKind.Sections) {
			const list: Section[] = await this.parseSectionsFromZip(zip);
			for (const item of list) {
				rows.push(item);
			}
		} else if (kind === InsightDatasetKind.Rooms) {
			const listRoom: Room[] = await parseRoomsFromZip(zip);
			for (const item of listRoom) {
				rows.push(item);
			}
		} else {
			throw new InsightError("Unsupported dataset kind");
		}

		return rows;
	}

	private async assertNotExistsOnDisk(id: string): Promise<void> {
		// Check for id in disk/cache
		const filePath: string = path.join(DATA_DIR, id + ".json");
		try {
			await fs.access(filePath); // If successfully access, then it is duplicate and throw the error.
			throw new InsightError("Duplicate ID!");
		} catch (e: any) {
			if (!(e?.code === "ENOENT")) {
				// If error in access is not for a Non-existent file, throw that error
				throw e;
			}
		}
	}

	private assertIdFormat(id: string): void {
		const regex: RegExp = /^(?!\s*$)[^\s_]+$/;
		const match: RegExpMatchArray | null = id.match(regex);
		if (match === null) {
			throw new InsightError("Invalid ID!");
		}
	}

	private assertIdNew(id: string): void {
		if (this._datasets.has(id)) {
			throw new InsightError("Duplicate ID!");
		}
	}

	public async removeDataset(id: string): Promise<string> {
		this.assertIdFormat(id);

		const filePath: string = path.join(DATA_DIR, id + ".json");
		let existedSomewhere: boolean = false;

		// First check the dataset for existence.
		if (this._datasets.has(id)) {
			this._datasets.delete(id);
			existedSomewhere = true; // variable for showing successful remove
		}

		// Delete the file in disk.
		try {
			await fs.unlink(filePath); // unlink is the function for deleting
			existedSomewhere = true; // Show successful remove (no matter dataset remove or not, either one is true the result is true)
		} catch (e: any) {
			if (!(e?.code === "ENOENT")) {
				// Avoiding other error than not exist file.
				throw e;
			}
		}

		// check if both place doesn't exist the file.
		if (!existedSomewhere) {
			throw new NotFoundError("Dataset not found");
		}

		return id;
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		const runQuery = new QueryHelpers(this._datasets as any);
		return runQuery.run(query as any);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		const result: InsightDataset[] = [];
		const seenIds = new Set<string>();

		// Retrieve from local
		this._datasets.forEach((ds: InsightDataset, id: string) => {
			const item: InsightDataset = { id: id, kind: ds.kind, numRows: ds.numRows };
			result.push(item);
			seenIds.add(id);
		});

		// Retrieve from disk
		const fromDisk = await this.collectDatasetsFromDisk(seenIds); // Get all the none duplicate id
		for (const ds of fromDisk) {
			if (!seenIds.has(ds.id)) {
				const item: InsightDataset = { id: ds.id, kind: ds.kind, numRows: ds.numRows };
				result.push(item);
				seenIds.add(ds.id);
			}
		}

		return result;
	}

	// Get the dataset from Disk with no duplicate id.
	private async collectDatasetsFromDisk(seen: Set<string>): Promise<InsightDataset[]> {
		const out: InsightDataset[] = [];

		await fs.mkdir(DATA_DIR, { recursive: true }); // ensure the path exist

		const entries = await fs.readdir(DATA_DIR, { withFileTypes: true }); // Read the Dirent which contains the name and isFile in it.

		const candidates: Array<{ id: string; filePath: string }> = [];

		// check the files in Disk
		for (const ent of entries) {
			if (!ent.isFile()) {
				// Check if it is a file.
				continue;
			}
			if (!ent.name.endsWith(".json")) {
				// Check if it is a json file (when we add it into the Disk we enforce it to be json)
				continue;
			}

			const id = path.parse(ent.name).name;

			if (seen.has(id)) {
				// Check if the id is duplicate for listing.
				continue;
			}

			const filePath = path.join(DATA_DIR, ent.name);
			candidates.push({ id, filePath });
		}

		const tasks: Array<Promise<InsightDataset | null>> = [];
		// read the all the file
		for (const c of candidates) {
			tasks.push(this.readDatasetFile(c.filePath, c.id));
		}

		const results = await Promise.all(tasks);
		for (const r of results) {
			if (r !== null) {
				out.push(r);
			}
		}
		return out;
	}

	// read the file
	private async readDatasetFile(filePath: string, id: string): Promise<InsightDataset | null> {
		try {
			const text: string = await fs.readFile(filePath, "utf8");
			const parsedUnknown: unknown = JSON.parse(text);

			if (!(parsedUnknown !== null && typeof parsedUnknown === "object")) {
				return null;
			}

			const kindUnknown: unknown = (parsedUnknown as any).kind;
			const kindIsValid: boolean =
				kindUnknown === InsightDatasetKind.Sections || kindUnknown === InsightDatasetKind.Rooms;
			if (!kindIsValid) {
				return null;
			}

			const rowsUnknown: unknown = (parsedUnknown as any).rows;
			if (!Array.isArray(rowsUnknown)) {
				return null;
			}

			return {
				id: id,
				kind: kindUnknown as InsightDatasetKind,
				numRows: (rowsUnknown as any[]).length,
			};
		} catch {
			// If is fail we ignore the file.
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
				const s: Section | null = Section.parseObject(row as any);
				if (s) sections.push(s);
			}
		}

		return sections;
	}
}

// TODO: rooms data type, use JSZip and parse5 together
async function parseRoomsFromZip(zip: JSZip): Promise<Room[]> {
	// const entries = zip.filter((fullPath, file) => {
	// 	if (file.dir) return false;
	// 	const p = fullPath.toLowerCase();
	// 	if (p.includes("__macosx/")) return false;
	// 	return p.startsWith("courses/");
	// });
	//
	// const texts = await Promise.all(entries.map(async (e) => e.async("string").catch(() => null)));
	//
	// const rooms: Room[] = [];
	// for (const t of texts) {
	// 	if (!t) continue;
	// 	let obj: unknown;
	// 	try {
	// 		obj = JSON.parse(t);
	// 	} catch {
	// 		continue;
	// 	}
	//
	// 	const rows: unknown[] = Array.isArray((obj as any)?.result) ? ((obj as any).result as unknown[]) : [];
	//
	// 	for (const row of rows) {
	// 		const r: Room | null = Room.parseObject(row as any);
	// 		if (r) rooms.push(r);
	// 	}
	// }
	//
	// return rooms;
	throw new Error("parseRoomsFromZip Not implemented");
}

// NOTE: leave this here because InsightDataset and InsightDatasetKind may introduce coupling
class DatasetObject implements InsightDataset {
	public id: string;
	public kind: InsightDatasetKind;
	public numRows: number;
	private rows: DatasetRow[];

	constructor(id: string, kind: InsightDatasetKind, numRows: number) {
		this.id = id;
		this.kind = kind;
		this.numRows = numRows;
		this.rows = [];
	}

	public get sections(): DatasetRow[] {
		return this.rows;
	}

	public set sections(value: DatasetRow[]) {
		this.rows = value;
	}
}
