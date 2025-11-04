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
import { DatasetRow } from "./FacadeData";
import { parseSectionsFromZip } from "./parsers/sections";
import { parseRoomsFromZip } from "./parsers/rooms";
import { writeDatasetToDisk, collectDatasetsFromDisk, DATA_DIR_PATH } from "./utils/storage";

type ParseFn = (zip: JSZip) => Promise<DatasetRow[]>;

class DatasetObject implements InsightDataset {
	public id: string;
	public kind: InsightDatasetKind;
	public numRows: number;
	public sections: DatasetRow[] = [];
	constructor(id: string, kind: InsightDatasetKind, numRows: number) {
		this.id = id;
		this.kind = kind;
		this.numRows = numRows;
	}
}

export default class InsightFacade implements IInsightFacade {
	private _datasets = new Map<string, InsightDataset>();

	private getParser(kind: InsightDatasetKind): ParseFn {
		if (kind === InsightDatasetKind.Sections) return parseSectionsFromZip as ParseFn;
		if (kind === InsightDatasetKind.Rooms) return parseRoomsFromZip as ParseFn;
		throw new InsightError("Unsupported dataset kind");
	}

	private assertIdFormat(id: string): void {
		const regex = /^(?!\s*$)[^\s_]+$/;
		if (!regex.test(id)) throw new InsightError("Invalid ID!");
	}
	private assertIdNew(id: string): void {
		if (this._datasets.has(id)) throw new InsightError("Duplicate ID!");
	}
	private async assertNotExistsOnDisk(id: string): Promise<void> {
		const filePath = path.join(DATA_DIR_PATH, id + ".json");
		try {
			await fs.access(filePath);
			throw new InsightError("Duplicate ID!");
		} catch (e: any) {
			if (!(e?.code === "ENOENT")) throw e;
		}
	}

	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		this.assertIdFormat(id);
		this.assertIdNew(id);
		await this.assertNotExistsOnDisk(id);

		let zip: JSZip;
		try {
			zip = await JSZip.loadAsync(Buffer.from(content, "base64"));
		} catch {
			throw new InsightError("Invalid content");
		}

		const rows = await this.getParser(kind)(zip);
		if (rows.length === 0) throw new InsightError("Invalid content: no valid rows.");

		await writeDatasetToDisk(id, kind, rows);
		const ds = new DatasetObject(id, kind, rows.length);
		ds.sections = rows;
		this._datasets.set(id, ds);

		return Array.from(this._datasets.keys()).sort((a, b) => a.localeCompare(b));
	}

	public async removeDataset(id: string): Promise<string> {
		this.assertIdFormat(id);
		const filePath = path.join(DATA_DIR_PATH, id + ".json");
		let existed = false;
		if (this._datasets.delete(id)) existed = true;
		try {
			await fs.unlink(filePath);
			existed = true;
		} catch (e: any) {
			if (!(e?.code === "ENOENT")) throw e;
		}
		if (!existed) throw new NotFoundError("Dataset not found");
		return id;
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		const result: InsightDataset[] = [];
		const seen = new Set<string>();
		this._datasets.forEach((ds, id) => {
			result.push({ id, kind: ds.kind, numRows: ds.numRows });
			seen.add(id);
		});
		const fromDisk = await collectDatasetsFromDisk(seen);
		for (const ds of fromDisk) if (!seen.has(ds.id)) result.push(ds);
		result.sort((a, b) => a.id.localeCompare(b.id));
		return result;
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		const runQuery = new QueryHelpers(this._datasets as any);
		return runQuery.run(query as any);
	}
}
