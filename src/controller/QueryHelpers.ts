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

		// Use dataset’s section array as our working data
		let rows: any[] = [];
		if (ds?.sections) {
			rows = ds.sections;
		}

		// Apply WHERE filter
		const filtered = rows.filter((row) => this.evalWhere(query.WHERE, row, datasetId));
		if (filtered.length > this.MAX_ROW_SIZE) throw new ResultTooLargeError("Query has too many results (>5000");

		const afterTransform = runTransformations(query, filtered, datasetId);

		// Keep only the requested columns
		const cols: string[] = query.OPTIONS.COLUMNS;
		const result: InsightResult[] = afterTransform.map((row) => this.getRows(row, cols, datasetId));

		// Apply ORDER if specified
		const order = query.OPTIONS.ORDER;
		if (order !== undefined) this.applyOrderInPlace(result, order);

		return result;
	}

	private verifyQuery(query: any): void {
		// Helper to verify query structure
		// Validate that query is an object with WHERE and OPTIONS
		if (typeof query !== "object" || query === null) throw new InsightError("Query must be an object");
		if (!query.WHERE) throw new InsightError("Query is missing WHERE");
		if (!query.OPTIONS) throw new InsightError("Query is missing OPTIONS");
		if (!query.OPTIONS.COLUMNS || !Array.isArray(query.OPTIONS.COLUMNS) || query.OPTIONS.COLUMNS.length === 0) {
			throw new InsightError("COLUMNS must be a non-empty array");
		}

		// Only allow valid keys
		const allowed = ["WHERE", "OPTIONS", "TRANSFORMATIONS"];
		for (const k of Object.keys(query)) {
			if (!allowed.includes(k)) {
				throw new InsightError("Invalid top-level key: " + k);
			}
		}

		// OPTIONS must only contain COLUMNS or ORDER
		const allowedOptions = ["COLUMNS", "ORDER"];
		if (query.OPTIONS) {
			for (const k of Object.keys(query.OPTIONS)) {
				if (!allowedOptions.includes(k)) {
					throw new InsightError("Invalid OPTIONS key: " + k);
				}
			}
		}

		// ORDER key must be in COLUMNS
		if (query.OPTIONS.ORDER && !query.TRANSFORMATIONS) {
			if (!query.OPTIONS.COLUMNS.includes(query.OPTIONS.ORDER)) {
				throw new InsightError("ORDER key not specified in COLUMNS");
			}
		}
	}

	private extractDatasetId(q: any): string {
		// Try to detect dataset id from COLUMNS first
		let cols: any[] = [];
		if (q.OPTIONS && Array.isArray(q.OPTIONS.COLUMNS)) {
			cols = q.OPTIONS.COLUMNS;
		}
		for (const c of cols) {
			if (c.includes("_")) return c.split("_", 1)[0];
		}
		throw new InsightError("Cannot infer dataset id");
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

		// Validate numeric fields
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

	// FIXME: refactor switch case, maybe using a map
	// eslint-disable-next-line @ubccpsc310/descriptive/max-lines-per-function
	private getField(row: any, qualifiedKey: string, datasetId: string): any {
		// Map a qualified key (e.g "sections_avg") to the corresponding field in the row
		const parts = qualifiedKey.split("_");
		if (parts.length !== 2 || parts[0] !== datasetId) {
			throw new InsightError("Invalid key: " + qualifiedKey);
		}
		const f = parts[1];
		switch (f) {
			case "dept":
				return row.dept;
			case "id":
				return row.id;
			case "title":
				return row.title;
			case "instructor":
				return row.instructor;
			case "uuid":
				return row.uuid;
			case "year":
				return row.year;
			case "avg":
				return row.avg;
			case "pass":
				return row.pass;
			case "fail":
				return row.fail;
			case "audit":
				return row.audit;
			// Rooms fields
			case "fullname":
				return row.fullname;
			case "shortname":
				return row.shortname;
			case "number":
				return row.number;
			case "name":
				return row.name;
			case "address":
				return row.address;
			case "lat":
				return row.lat;
			case "lon":
				return row.lon;
			case "seats":
				return row.seats;
			case "type":
				return row.type;
			case "furniture":
				return row.furniture;
			case "href":
				return row.href;
			default:
				return undefined;
		}
	}

	private matchesIS(value: string, pattern: string): boolean {
		// Supports wildcards * at start and/or end of pattern
		if (pattern === "*") return true;

		if (pattern.includes("*")) {
			if (!/^\*?[^*]+\*?$/.test(pattern)) {
				// AI generated
				throw new InsightError("Invalid wildcard use in query");
			}
		}

		const starts = pattern[0] === "*";
		const ends = pattern[pattern.length - 1] === "*";
		let startIndex = 0;
		let endIndex = pattern.length;

		if (starts) {
			startIndex = 1;
		}

		if (ends) {
			endIndex = pattern.length - 1;
		}

		const core = pattern.substring(startIndex, endIndex);
		if (starts && ends) return value.indexOf(core) !== -1;
		if (starts) return value.endsWith(core);
		if (ends) return value.startsWith(core);
		return value === core;
	}

	private getRows(row: any, columns: string[], datasetId: string): InsightResult {
		// Build a new result object containing only requested columns
		const output: any = {};
		for (const col of columns) {
			if (col in row) {
				output[col] = row[col];
			} else if (col.indexOf("_") !== -1) {
				output[col] = this.getField(row, col, datasetId);
			} else output[col] = row[col];
		}
		return output as InsightResult;
	}

	private applyOrderInPlace(results: InsightResult[], order: any): void {
		// Written by AI: START
		const arr = results.map((r, i) => ({ r, i }));
		const cmpAny = (a: any, b: any): number => (a === b ? 0 : a < b ? -1 : 1);

		arr.sort((a, b) => {
			if (typeof order === "string") {
				const c = cmpAny(a.r[order], b.r[order]);
				return c !== 0 ? c : a.i - b.i;
			} else if (typeof order === "object" && Array.isArray(order.keys)) {
				const dir = order.dir === "DOWN" ? -1 : 1;
				for (const key of order.keys) {
					const c = cmpAny(a.r[key], b.r[key]);
					if (c !== 0) return dir * c;
				}
				return a.i - b.i;
			} else {
				throw new Error("Invalid ORDER format");
			}
		});

		for (let i = 0; i < results.length; i++) results[i] = arr[i].r;
		// Written by AI: END
	}
}
