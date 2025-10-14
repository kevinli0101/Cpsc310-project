import { InsightError, InsightResult, ResultTooLargeError } from "./IInsightFacade";

export class QueryHelpers {
	private datasets: Map<string, any>;
	private MAX_ROW_SIZE: number = 5000;

	constructor(datasets: Map<string, any>) {
		this.datasets = datasets;
	}

	public run(query: any): InsightResult[] {
		this.verifyQuery(query);

		// Figure out which dataset this query is for
		const datasetId = this.extractDatasetId(query);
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

		// Keep only the requested columns
		const cols: string[] = query.OPTIONS.COLUMNS;
		const result: InsightResult[] = filtered.map((row) => this.getRows(row, cols, datasetId));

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
		if (query.OPTIONS.ORDER) {
			if (!query.OPTIONS.COLUMNS.includes(query.OPTIONS.ORDER)) {
				throw new InsightError("ORDER key not specified in COLUMNS");
			}
		}

		// Verify that only one datasetId is referenced TODO
		// Reuse the findKey code below
	}

	// private findKey(node: any): string | null {
	// 	// Recursively search WHERE tree for first qualified key
	// 	if (!node || typeof node !== "object") return null;
	// 	const keys = Object.keys(node);
	// 	if (keys.length !== 1) return null;
	// 	const op = keys[0];
	// 	if (op === "AND" || op === "OR") {
	// 		for (const child of node[op] as any[]) {
	// 			const r = this.findKey(child);
	// 			if (r) return r;
	// 		}
	// 		return null;
	// 	}
	// 	if (op === "NOT") return this.findKey(node.NOT);
	// 	const cmpObj = node[op];
	// 	if (cmpObj && typeof cmpObj === "object") {
	// 		for (const k of Object.keys(cmpObj)) {
	// 			if (k.indexOf("_") !== -1) return k;
	// 		}
	// 	}
	// 	return null;
	// }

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
		// Empty WHERE = match all rows
		if (!node || (typeof node === "object" && Object.keys(node).length === 0)) return true;
		const ops = Object.keys(node);
		if (ops.length !== 1) return false;
		const op = ops[0];
		// Handle logical operators recursively
		if (op === "AND") {
			if (node.AND.length === 0) throw new InsightError("AND key cannot be empty");
			return (node.AND as any[]).every((c) => this.evalWhere(c, row, datasetId));
		}
		if (op === "OR") {
			if (node.OR.length === 0) throw new InsightError("OR key cannot be empty");
			return (node.OR as any[]).some((c) => this.evalWhere(c, row, datasetId));
		}
		if (op === "NOT") return !this.evalWhere(node.NOT, row, datasetId);

		if (op === "LT" || op === "GT" || op === "EQ") {
			const cmp = node[op];
			const field = Object.keys(cmp)[0];
			const value = cmp[field];
			const v = this.getField(row, field, datasetId); // TODO: better naming and error messages
			if (typeof v !== "number") throw new InsightError("LT, GT, EQ require a number");
			if (typeof value !== "number") throw new InsightError("LT, GT, EQ require a number");
			if (op === "LT") return v < value;
			if (op === "GT") return v > value;
			return v === value;
		}

		if (op === "IS") {
			return this.evalIs(node, row, datasetId);
		}

		return false;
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
			if (col.indexOf("_") !== -1) output[col] = this.getField(row, col, datasetId);
			else output[col] = row[col];
		}
		return output as InsightResult;
	}

	private applyOrderInPlace(results: InsightResult[], order: any): void {
		// Written by AI: START
		const arr = results.map((r, i) => ({ r, i }));
		const cmpAny = (a: any, b: any): number => (a === b ? 0 : a < b ? -1 : 1);

		const k = order;
		arr.sort((a, b) => {
			const c = cmpAny(a.r[k], b.r[k]);
			return c !== 0 ? c : a.i - b.i; // stable sort
		});

		for (let i = 0; i < results.length; i++) results[i] = arr[i].r;
		// Written by AI: END
	}
}
