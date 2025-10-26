import Decimal from "decimal.js";
import { InsightError } from "./IInsightFacade";

export function runTransformations(query: any, filteredRows: any[], datasetId: string): any[] {
	const tf = query.TRANSFORMATIONS;
	if (!tf) return filteredRows;

	const columns = query?.OPTIONS?.COLUMNS;
	if (!Array.isArray(columns) || columns.length === 0) {
		throw new InsightError("COLUMNS must be a non-empty array");
	}

	const { groupKeys, applyRules } = validateAndNormalizeTransformations(tf, datasetId, columns);

	return applyTransformations(filteredRows, groupKeys, applyRules, datasetId);
}

// Validates TRANSFORMATIONS and normalizes APPLY rules
export function validateAndNormalizeTransformations(
	tf: any,
	datasetId: string,
	columnsProvided?: string[]
): { groupKeys: string[]; applyRules: any[]; applyKeysSet: Set<string> } {
	assertObj(tf, "TRANSFORMATIONS must be an object");

	const GROUP = tf.GROUP;
	const rawAPPLY = tf.APPLY ?? [];

	const groupKeys = validateGroup(GROUP, datasetId);
	const { applyRules, applyKeysSet } = parseApplyRules(rawAPPLY, datasetId);

	enforceNumericForAggregates(applyRules);
	if (columnsProvided) enforceColumnsSubset(columnsProvided, groupKeys, applyKeysSet);

	return { groupKeys, applyRules, applyKeysSet };
}

// Groups rows and applies aggregation per group
export function applyTransformations(rows: any[], groupKeys: string[], applyRules: any[], _datasetId: string): any[] {
	const groups = new Map<string, any[]>();
	for (const r of rows) {
		const parts = groupKeys.map((k) => getValue(r, k));
		const key = parts.map((v) => (typeof v === "number" ? `#n:${v}` : `#s:${v}`)).join("|");
		const arr = groups.get(key);
		if (arr) arr.push(r);
		else groups.set(key, [r]);
	}

	const out: any[] = [];
	for (const [, gRows] of groups.entries()) {
		const base: any = {};
		for (const k of groupKeys) base[k] = getValue(gRows[0], k);
		for (const rule of applyRules) base[rule.applyKey] = aggregate(rule, gRows);
		out.push(base);
	}
	return out;
}

// Helpers

function assertObj(v: any, msg: string): void {
	if (typeof v !== "object" || v === null || Array.isArray(v)) {
		throw new InsightError(msg);
	}
}

function validateGroup(GROUP: any, datasetId: string): string[] {
	if (!Array.isArray(GROUP) || GROUP.length === 0) {
		throw new InsightError("GROUP must be a non-empty array");
	}
	for (const g of GROUP) assertValidDatasetKey(g, datasetId);
	return GROUP.slice();
}

function parseApplyRules(rawAPPLY: any, datasetId: string): { applyRules: any[]; applyKeysSet: Set<string> } {
	if (!Array.isArray(rawAPPLY)) {
		throw new InsightError("APPLY must be an array");
	}

	const seen = new Set<string>();
	const rules: any[] = [];
	const validTokens = new Set(["MAX", "MIN", "AVG", "COUNT", "SUM"]);

	for (const obj of rawAPPLY) {
		assertObj(obj, "APPLYRULE must be an object");

		const applyKey = Object.keys(obj)[0];
		if (!applyKey) throw new InsightError("APPLYRULE missing applykey");
		if (applyKey.includes("_")) throw new InsightError("applykey cannot contain underscore");
		if (seen.has(applyKey)) throw new InsightError(`Duplicate applykey '${applyKey}'`);
		seen.add(applyKey);

		const inner = obj[applyKey];
		assertObj(inner, "APPLYRULE inner must be an object");

		const token = Object.keys(inner)[0];
		if (!validTokens.has(token)) throw new InsightError(`Invalid APPLY token '${token}'`);

		const key = inner[token];
		if (typeof key !== "string") throw new InsightError(`APPLY '${token}' requires a key string`);
		assertValidDatasetKey(key, datasetId);

		rules.push({ applyKey, token, key });
	}
	return { applyRules: rules, applyKeysSet: seen };
}

function enforceNumericForAggregates(applyRules: any[]): void {
	for (const r of applyRules) {
		if (r.token === "COUNT") continue;
		const sp = splitKey(r.key)!;
		if (!NUMERIC_FIELDS.has(sp.field)) {
			throw new InsightError(`${r.token} requires numeric key; got ${r.key}`);
		}
	}
}

function enforceColumnsSubset(columns: string[], groupKeys: string[], applyKeys: Set<string>): void {
	const allowed = new Set<string>([...groupKeys, ...applyKeys]);
	for (const c of columns) {
		if (!allowed.has(c)) {
			throw new InsightError(`COLUMNS contains key '${c}' not in GROUP or APPLY results`);
		}
	}
}

// Valid dataset fields
const NUMERIC_FIELDS = new Set<string>(["avg", "pass", "fail", "audit", "year", "lat", "lon", "seats"]);

const STRING_FIELDS = new Set<string>([
	"dept",
	"id",
	"instructor",
	"title",
	"uuid",
	"fullname",
	"shortname",
	"number",
	"name",
	"address",
	"type",
	"furniture",
	"href",
]);

function splitKey(k: string): { id: string; field: string } | null {
	if (typeof k !== "string") return null;
	const idx = k.indexOf("_");
	if (idx <= 0 || idx === k.length - 1) return null;
	return { id: k.slice(0, idx), field: k.slice(idx + 1) };
}

// Ensures key format and dataset consistency
function assertValidDatasetKey(k: string, datasetId: string): void {
	const sp = splitKey(k);
	if (!sp) throw new InsightError(`Invalid key format: ${k}`);
	if (sp.id !== datasetId) throw new InsightError(`Mixed datasets: ${k} not in ${datasetId}`);
	if (!NUMERIC_FIELDS.has(sp.field) && !STRING_FIELDS.has(sp.field)) {
		throw new InsightError(`Unknown field: ${sp.field}`);
	}
}

// Reads bare field value from row
function getValue(row: any, prefixedKey: string): any {
	const sp = splitKey(prefixedKey);
	if (!sp) throw new InsightError(`Invalid key: ${prefixedKey}`);
	return row[sp.field];
}

// Performs a single aggregation on a group
function aggregate(rule: any, rows: any[]): number {
	const values = rows.map((r) => getValue(r, rule.key));
	switch (rule.token) {
		case "MAX":
			return Math.max(...values);
		case "MIN":
			return Math.min(...values);
		case "SUM": {
			let total = new Decimal(0);
			for (const v of values) total = total.add(new Decimal(v));
			return Number(total.toFixed(2));
		}
		case "AVG": {
			let total = new Decimal(0);
			for (const v of values) total = total.add(new Decimal(v));
			const avg = total.toNumber() / values.length;
			return Number(avg.toFixed(2));
		}
		case "COUNT": {
			const uniq = new Set(values.map((v) => (typeof v === "number" ? `n:${v}` : `s:${v}`)));
			return uniq.size;
		}
		default:
			throw new InsightError(`Unknown APPLY token ${(rule as any).token}`);
	}
}
