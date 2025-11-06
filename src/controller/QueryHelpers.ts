import { InsightError, InsightResult, ResultTooLargeError } from "./IInsightFacade";
import { runTransformations } from "./QueryTransform";

export class QueryHelpers {
	private datasets: Map<string, any>;
	private MAX_ROW_SIZE: number = 5000;
	private firstDataset: string = "";

	constructor(datasets: Map<string, any>) {
		this.datasets = datasets;
	}

	public run(query: any): InsightResult[] {
		this.verifyQuery(query);

		// Figure out which dataset this query is for
		const datasetId = this.extractDatasetId(query);
		this.firstDataset = datasetId;
		const ds = this.datasets.get(datasetId);
		if (!ds) throw new InsightError("Dataset not loaded: " + datasetId);

		const rows: any[] = Array.isArray(ds.sections) ? (ds.sections as any[]) : [];
		const filtered = rows.filter((row) => this.evalWhere(query.WHERE, row, datasetId));
		const afterTransform = runTransformations(query, filtered, datasetId);

		// Keep only the requested columns
		const cols: string[] = query.OPTIONS.COLUMNS;
		const result: InsightResult[] = afterTransform.map((row) => this.getRows(row, cols, datasetId));

		if (result.length > this.MAX_ROW_SIZE) {
			throw new ResultTooLargeError("Query has too many results (>5000)");
		}

		// Apply ORDER if specified
		const order = query.OPTIONS.ORDER;
		if (order !== undefined) this.applyOrderInPlace(result, order, cols);

		return result;
	}

	private verifyQuery(query: any): void {
		if (typeof query !== "object" || query === null) throw new InsightError("Query must be an object");
		if (!query.WHERE) throw new InsightError("Query is missing WHERE");
		if (!query.OPTIONS) throw new InsightError("Query is missing OPTIONS");
		if (!query.OPTIONS.COLUMNS || !Array.isArray(query.OPTIONS.COLUMNS) || query.OPTIONS.COLUMNS.length === 0) {
			throw new InsightError("COLUMNS must be a non-empty array");
		}

		// Top-level keys
		const allowed = ["WHERE", "OPTIONS", "TRANSFORMATIONS"];
		for (const k of Object.keys(query)) {
			if (!allowed.includes(k)) throw new InsightError("Invalid top-level key: " + k);
		}

		// OPTIONS keys
		const allowedOptions = ["COLUMNS", "ORDER"];
		for (const k of Object.keys(query.OPTIONS)) {
			if (!allowedOptions.includes(k)) throw new InsightError("Invalid OPTIONS key: " + k);
		}

		if (query.OPTIONS.ORDER !== undefined) {
			const order = query.OPTIONS.ORDER;
			const cols: string[] = query.OPTIONS.COLUMNS;

			if (typeof order === "string") {
				if (!cols.includes(order)) throw new InsightError("ORDER key not specified in COLUMNS");
			} else {
				if (typeof order !== "object" || order === null || Array.isArray(order)) {
					throw new InsightError("ORDER must be string or object");
				}
				const { dir, keys } = order;
				if (dir !== "UP" && dir !== "DOWN") throw new InsightError("ORDER.dir must be 'UP' or 'DOWN'");
				if (!Array.isArray(keys) || keys.length === 0) throw new InsightError("ORDER.keys must be non-empty array");
				for (const k of keys) {
					if (!cols.includes(k)) throw new InsightError(`ORDER key '${k}' not specified in COLUMNS`);
				}
			}
		}
	}

	private extractDatasetId(q: any): string {
		const pickId = (k: string): string | undefined => {
			const i = k.indexOf("_");
			return i > 0 ? k.slice(0, i) : undefined;
		};

		// 1) Try COLUMNS (may include id_field or only applykeys)
		const cols: any[] = Array.isArray(q?.OPTIONS?.COLUMNS) ? q.OPTIONS.COLUMNS : [];
		for (const c of cols) {
			const id = pickId(c);
			if (id) return id;
		}

		// 2) Try TRANSFORMATIONS.GROUP (always uses qualified keys)
		const group: any[] = Array.isArray(q?.TRANSFORMATIONS?.GROUP) ? q.TRANSFORMATIONS.GROUP : [];
		for (const g of group) {
			const id = pickId(g);
			if (id) return id;
		}

		// 3) Try WHERE (walk the filter tree)
		const fromWhere = this.findInWhere(q?.WHERE, pickId);
		if (fromWhere) return fromWhere;

		throw new InsightError("Cannot infer dataset id");
	}

	private findInWhere(node: any, pickId: (k: string) => string | undefined): string | undefined {
		if (!node || typeof node !== "object") return undefined;
		const keys = Object.keys(node);
		if (keys.length !== 1) return undefined;
		const op = keys[0];

		if (op === "AND" || op === "OR") {
			const arr = node[op];
			if (!Array.isArray(arr)) return undefined;
			for (const sub of arr) {
				const got = this.findInWhere(sub, pickId);
				if (got) return got;
			}
			return undefined;
		}

		if (op === "NOT") {
			return this.findInWhere(node.NOT, pickId);
		}

		if (op === "LT" || op === "GT" || op === "EQ" || op === "IS") {
			const cmp = node[op];
			if (cmp && typeof cmp === "object") {
				const k = Object.keys(cmp)[0];
				return pickId(k);
			}
		}
		return undefined;
	}

	private evalWhere(node: any, row: any, datasetId: string): boolean {
		if (datasetId !== this.firstDataset) throw new InsightError("Query references multiple datasets!");

		// Empty WHERE = match all rows
		if (!node || (typeof node === "object" && Object.keys(node).length === 0)) return true;
		const ops = Object.keys(node);
		if (ops.length !== 1) throw new InsightError("FILTER must have exactly one key");
		const op = ops[0];
		// Handle logical operators recursively
		if (op === "AND" || op === "OR") {
			const sub = node[op];
			if (!Array.isArray(sub)) {
				throw new InsightError(`${op} must be an array`);
			}
			if (sub.length === 0) {
				throw new InsightError(`${op} array cannot be empty`);
			}
			if (op === "AND") {
				return sub.every((cond) => this.evalWhere(cond, row, datasetId));
			}
			return sub.some((cond) => this.evalWhere(cond, row, datasetId));
		}
		if (op === "NOT") return !this.evalWhere(node.NOT, row, datasetId);

		if (op === "LT" || op === "GT" || op === "EQ") {
			return this.evalComparator(op, node[op], row, datasetId);
		}

		if (op === "IS") {
			return this.evalIs(node, row, datasetId);
		}

		return false;
	}

	private evalComparator(op: string, cmp: any, row: any, datasetId: string): boolean {
		if (!cmp || typeof cmp !== "object") {
			throw new InsightError(`${op} must compare an object`);
		}
		const keys = Object.keys(cmp);
		if (keys.length !== 1) {
			throw new InsightError(`${op} must have exactly one key`);
		}

		const field = keys[0];
		const value = cmp[field];
		const v = this.getField(row, field, datasetId);

		// Validate numeric fields (sections + rooms)
		const numeric = new Set(["avg", "pass", "fail", "audit", "year", "lat", "lon", "seats"]);
		const fieldName = field.split("_")[1];
		if (!numeric.has(fieldName)) {
			throw new InsightError(`${op} can only be used with numeric fields`);
		}
		if (typeof v !== "number" || typeof value !== "number") {
			throw new InsightError(`${op} requires numeric values`);
		}

		if (op === "LT") return v < value;
		if (op === "GT") return v > value;
		return v === value;
	}

	private evalIs(node: any, row: any, datasetId: string): boolean {
		const cmp = node.IS;
		const field = Object.keys(cmp)[0];
		const pattern = cmp[field];
		const v = this.getField(row, field, datasetId);
		if (typeof v !== "string") return false;
		if (typeof pattern !== "string") throw new InsightError("IS requires string");
		return this.matchesIS(v, pattern);
	}

	private static readonly FIELD_MAP: Record<string, string> = {
		// Sections
		dept: "dept",
		id: "id",
		title: "title",
		instructor: "instructor",
		uuid: "uuid",
		year: "year",
		avg: "avg",
		pass: "pass",
		fail: "fail",
		audit: "audit",
		// Rooms
		fullname: "fullname",
		shortname: "shortname",
		number: "number",
		name: "name",
		address: "address",
		lat: "lat",
		lon: "lon",
		seats: "seats",
		type: "type",
		furniture: "furniture",
		href: "href",
	};

	private getField(row: any, qualifiedKey: string, datasetId: string): any {
		// Map a qualified key (e.g., "sections_avg" / "rooms_fullname") to the row
		const parts = qualifiedKey.split("_");
		if (parts.length !== 2 || parts[0] !== datasetId) {
			throw new InsightError("Invalid key: " + qualifiedKey);
		}
		const f = parts[1];

		let val = Object.prototype.hasOwnProperty.call(QueryHelpers.FIELD_MAP, f)
			? (row as any)[QueryHelpers.FIELD_MAP[f]]
			: undefined;

		// If the row already carries the fully-qualified key (e.g., after GROUP/APPLY), use it.
		if (val === undefined && Object.prototype.hasOwnProperty.call(row, qualifiedKey)) {
			val = (row as any)[qualifiedKey];
		}
		return val;
	}

	private matchesIS(value: string, pattern: string): boolean {
		// Supports wildcards * at start and/or end of pattern
		if (pattern === "*") return true;

		if (pattern.includes("*")) {
			if (!/^\*?[^*]+\*?$/.test(pattern)) {
				throw new InsightError("Invalid wildcard use in query");
			}
		}

		const starts = pattern[0] === "*";
		const ends = pattern[pattern.length - 1] === "*";
		let startIndex = 0;
		let endIndex = pattern.length;

		if (starts) startIndex = 1;
		if (ends) endIndex = pattern.length - 1;

		const core = pattern.substring(startIndex, endIndex);
		if (starts && ends) return value.indexOf(core) !== -1;
		if (starts) return value.endsWith(core);
		if (ends) return value.startsWith(core);
		return value === core;
	}

	private getRows(row: any, columns: string[], datasetId: string): InsightResult {
		const out: any = {};
		for (const c of columns) {
			// If transformed row already has the exact key (GROUP key or applykey), use it directly.
			if (Object.prototype.hasOwnProperty.call(row, c)) {
				out[c] = row[c];
				continue;
			}
			// Otherwise resolve qualified dataset keys from the base row.
			if (c.includes("_")) {
				out[c] = this.getField(row, c, datasetId);
			} else {
				out[c] = row[c];
			}
		}
		return out as InsightResult;
	}

	private applyOrderInPlace(results: InsightResult[], order: any, columns: string[]): void {
		const cmp = (a: any, b: any): number => (a === b ? 0 : a < b ? -1 : 1);

		if (typeof order === "string") {
			if (!columns.includes(order)) throw new InsightError(`ORDER key '${order}' not in COLUMNS`);
			const arr = results.map((r, i) => ({ r, i }));
			arr.sort((a, b) => {
				const c = cmp(a.r[order], b.r[order]);
				return c !== 0 ? c : a.i - b.i;
			});
			for (let i = 0; i < results.length; i++) results[i] = arr[i].r;
			return;
		}

		if (typeof order !== "object" || order === null || Array.isArray(order)) {
			throw new InsightError("ORDER must be string or object");
		}
		const { dir, keys } = order;
		if (dir !== "UP" && dir !== "DOWN") throw new InsightError("ORDER.dir must be 'UP' or 'DOWN'");
		if (!Array.isArray(keys) || keys.length === 0) throw new InsightError("ORDER.keys must be non-empty array");
		for (const k of keys) if (!columns.includes(k)) throw new InsightError(`ORDER key '${k}' not in COLUMNS`);

		const sign = dir === "DOWN" ? -1 : 1;
		const arr = results.map((r, i) => ({ r, i }));
		arr.sort((a, b) => {
			for (const k of keys) {
				const c = cmp(a.r[k], b.r[k]);
				if (c !== 0) return sign * c;
			}
			return a.i - b.i;
		});
		for (let i = 0; i < results.length; i++) results[i] = arr[i].r;
	}
}
