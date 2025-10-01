import { IInsightFacade, InsightDataset, InsightDatasetKind, InsightError, InsightResult } from "./IInsightFacade";
import JSZip from "jszip";
// import { fail } from "node:assert";

import { promises as fs } from "fs";
import path from "path";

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
		// Check for duplicates
		if (this._datasets.map((ds) => ds.id).includes(id)) {
			throw new InsightError("Duplicate ID!");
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
		if (relPath.startsWith("__MACOSX/")) return false;
		return true;
	});

	const sections: Section[] = [];

	for (const e of entries) {
		let text: string;
		try {
			text = await e.async("string");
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
async function safeUnlink(p: string) {
	try {
		await fs.unlink(p);
	} catch {
	}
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
	const year = String(r.Section).toLowerCase() === "overall" ? 1900 : Number(r.Year);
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
async function ensureDir(p: string) {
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
const zipPathOf = (id: string) => path.join(dataRoot(), `${id}.zip`);

// Check if given zipfile exist
async function zipExists(id: string): Promise<boolean> {
	try {
		await fs.access(zipPathOf(id));
		return true;
	} catch {
		return false;
	}
}

// Section Object for Querying
class Section {
	private _uuid: string;
	private _id: string;
	private _title: string;
	private _instructor: string;
	private _dept: string;
	private _year: number;
	private _course: string;
	private _avg: number;
	private _pass: number;
	private _fail: number;
	private _audit: number;

	constructor(
		uuid: string,
		id: string,
		title: string,
		instructor: string,
		dept: string,
		year: number,
		course: string,
		avg: number,
		pass: number,
		_fail: number,
		audit: number
	) {
		this._uuid = uuid;
		this._id = id;
		this._title = title;
		this._instructor = instructor;
		this._dept = dept;
		this._year = year;
		this._course = course;
		this._avg = avg;
		this._pass = pass;
		this._fail = _fail;
		this._audit = audit;
	}

	public get uuid(): string {
		return this._uuid;
	}

	public set uuid(value: string) {
		this._uuid = value;
	}

	public get id(): string {
		return this._id;
	}

	public set id(value: string) {
		this._id = value;
	}

	public get title(): string {
		return this._title;
	}

	public set title(value: string) {
		this._title = value;
	}

	public get instructor(): string {
		return this._instructor;
	}

	public set instructor(value: string) {
		this._instructor = value;
	}

	public get dept(): string {
		return this._dept;
	}

	public set dept(value: string) {
		this._dept = value;
	}

	public get year(): number {
		return this._year;
	}

	public set year(value: number) {
		this._year = value;
	}

	public get course(): string {
		return this._course;
	}

	public set course(value: string) {
		this._course = value;
	}

	public get avg(): number {
		return this._avg;
	}

	public set avg(value: number) {
		this._avg = value;
	}

	public get pass(): number {
		return this._pass;
	}

	public set pass(value: number) {
		this._pass = value;
	}

	public get fail(): number {
		return this._fail;
	}

	public set fail(value: number) {
		this._fail = value;
	}

	public get audit(): number {
		return this._audit;
	}

	public set audit(value: number) {
		this._audit = value;
	}
}

// Testing object for Sections
class DummySection {
	private _uuid: string;
	private _id: string;
	private _title: string;
	private _instructor: string;
	private _dept: string;
	private _year: number;
	private _course: string;
	private _avg: number;
	private _pass: number;
	private _fail: number;
	private _audit: number;

	constructor() {
		this._uuid = "dummy";
		this._id = "dummy";
		this._title = "dummy";
		this._instructor = "dummy";
		this._dept = "dummy";
		this._year = 0;
		this._course = "dummy";
		this._avg = 0;
		this._pass = 0;
		this._fail = 0;
		this._audit = 0;
	}

	public get uuid(): string {
		return this._uuid;
	}

	public set uuid(value: string) {
		this._uuid = value;
	}

	public get id(): string {
		return this._id;
	}

	public set id(value: string) {
		this._id = value;
	}

	public get title(): string {
		return this._title;
	}

	public set title(value: string) {
		this._title = value;
	}

	public get instructor(): string {
		return this._instructor;
	}

	public set instructor(value: string) {
		this._instructor = value;
	}

	public get dept(): string {
		return this._dept;
	}

	public set dept(value: string) {
		this._dept = value;
	}

	public get year(): number {
		return this._year;
	}

	public set year(value: number) {
		this._year = value;
	}

	public get course(): string {
		return this._course;
	}

	public set course(value: string) {
		this._course = value;
	}

	public get avg(): number {
		return this._avg;
	}

	public set avg(value: number) {
		this._avg = value;
	}

	public get pass(): number {
		return this._pass;
	}

	public set pass(value: number) {
		this._pass = value;
	}

	public get fail(): number {
		return this._fail;
	}

	public set fail(value: number) {
		this._fail = value;
	}

	public get audit(): number {
		return this._audit;
	}

	public set audit(value: number) {
		this._audit = value;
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
