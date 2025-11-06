// import JSZip = require("jszip");
// import { Room } from "../FacadeData";
// import { GeocodingService } from "../GeocodingService";
// import { parse5, isTag, getAttr, textContent, findAll, norm, pickText, P5Node } from "../utils/html";
// type Page = { key: string; html: string; short: string };
// type BuildingMeta = { fullname: string; shortname: string; address: string; href: string };
// type MetaPage = Page & BuildingMeta;
// type LatLon = { lat: number; lon: number };
//
// function getRoomPageKeys(files: string[]): string[] {
// 	const building = files.filter((k) => /(^|\/)campus\/discover\/buildings-and-classrooms\/[^/]+\.htm$/i.test(k));
// 	return building.length > 0 ? building : files.filter((k) => /\.htm$/i.test(k));
// }
//
// function detectRoomsTable(
// 	table: P5Node
// ): { idxNumber: number; idxSeats: number; idxFurniture: number; idxType: number } | null {
// 	const thead = findAll(table, (n) => isTag(n, "thead"))[0];
// 	let headerRow: P5Node | undefined = thead ? findAll(thead, (n) => isTag(n, "tr"))[0] : undefined;
// 	if (!headerRow) headerRow = findAll(table, (n) => isTag(n, "tr"))[0];
// 	if (!headerRow) return null;
//
// 	const headers = findAll(headerRow, (n) => isTag(n, "th") || isTag(n, "td"));
// 	const labels = headers.map((h) => norm(pickText(h)).toLowerCase());
// 	const idxNumber = labels.findIndex((t) => /(^|[\s-])(room|room number|number)([\s-]|$)/.test(t));
// 	const idxSeats = labels.findIndex((t) => /(seats?|capacity)/.test(t));
// 	const idxFurniture = labels.findIndex((t) => /(furniture)/.test(t));
// 	const idxType = labels.findIndex((t) => /(type|room type)/.test(t));
// 	if (idxNumber === -1 || idxSeats === -1) return null;
// 	return { idxNumber, idxSeats, idxFurniture, idxType };
// }
//
// export function extractBuildingMeta(doc: any, short: string, href: string): BuildingMeta {
// 	const h1 = findAll(doc, (n) => isTag(n, "h1"))[0];
// 	const fullname = norm(pickText(h1)) || short;
//
// 	const addrNode =
// 		findAll(doc, (n) => {
// 			const cls = (getAttr(n, "class") || "").toLowerCase();
// 			return /(building.*address|field.*building.*address|views.*building.*address)/.test(cls);
// 		})[0] || findAll(doc, (n) => /^address[:\s]*/i.test(norm(pickText(n)))).find(Boolean);
//
// 	const address = addrNode ? norm(pickText(addrNode)).replace(/^address[:\s]*/i, "") : "";
//
// 	return { fullname, shortname: short, address, href };
// }
//
// function selectRoomsTable(doc: any): { table: P5Node; info: NonNullable<ReturnType<typeof detectRoomsTable>> } | null {
// 	const tables = findAll(doc, (n) => isTag(n, "table"));
// 	for (const t of tables) {
// 		const info = detectRoomsTable(t);
// 		if (info) {
// 			return { table: t, info };
// 		}
// 	}
// 	return null;
// }
//
// function getCells(tr: P5Node): P5Node[] {
// 	return findAll(tr, (n) => isTag(n, "td"));
// }
//
// function cellGetter(tds: P5Node[]) {
// 	return (idx: number): P5Node | undefined => (idx >= 0 && idx < tds.length ? (tds[idx] as P5Node) : undefined);
// }
//
// function extractNumberAndHref(
// 	tdNum: P5Node | undefined,
// 	fallbackHref: string
// ): { number: string; href: string } | null {
// 	if (!tdNum) return null;
// 	const a = findAll(tdNum, (n) => isTag(n, "a"))[0];
// 	const number = norm(a ? textContent(a) : pickText(tdNum));
// 	if (!number) return null;
// 	const href = norm(a ? getAttr(a, "href") || "" : fallbackHref);
// 	return { number, href };
// }
//
// function parseSeatsFurType(
// 	tdSeats?: P5Node,
// 	tdFur?: P5Node,
// 	tdTyp?: P5Node
// ): { seats: number; furniture: string; type: string } {
// 	const seatsVal = parseInt(norm(pickText(tdSeats)), 10);
// 	return {
// 		seats: Number.isFinite(seatsVal) ? seatsVal : 0,
// 		furniture: norm(pickText(tdFur)),
// 		type: norm(pickText(tdTyp)),
// 	};
// }
//
// function rowToRoom(
// 	tr: P5Node,
// 	info: NonNullable<ReturnType<typeof detectRoomsTable>>,
// 	meta: { fullname: string; shortname: string; address: string; href: string },
// 	coordinates: { lat: number; lon: number }
// ): Room | null {
// 	const tds = getCells(tr);
// 	if (tds.length === 0) return null;
//
// 	const get = cellGetter(tds);
// 	const numHref = extractNumberAndHref(get(info.idxNumber), meta.href);
// 	if (!numHref) return null;
//
// 	const { seats, furniture, type } = parseSeatsFurType(
// 		get(info.idxSeats),
// 		info.idxFurniture >= 0 ? get(info.idxFurniture) : undefined,
// 		info.idxType >= 0 ? get(info.idxType) : undefined
// 	);
//
// 	const name = `${meta.shortname}_${numHref.number}`;
// 	return new Room(
// 		meta.fullname,
// 		meta.shortname,
// 		numHref.number,
// 		name,
// 		meta.address,
// 		coordinates.lat,
// 		coordinates.lon,
// 		seats,
// 		type,
// 		furniture,
// 		numHref.href
// 	);
// }
//
// function parseRoomsFromBuildingHtml(
// 	html: string,
// 	meta: { fullname: string; shortname: string; address: string; href: string },
// 	coordinates: { lat: number; lon: number }
// ): Room[] {
// 	const doc = parse5.parse(html) as any;
// 	const picked = selectRoomsTable(doc);
// 	if (!picked) return [];
// 	const { table, info } = picked;
//
// 	const body = findAll(table, (n) => isTag(n, "tbody"))[0] || table;
// 	const rows = findAll(body, (n) => isTag(n, "tr"));
//
// 	const out: Room[] = [];
// 	for (const tr of rows) {
// 		const r = rowToRoom(tr, info, meta, coordinates);
// 		if (r) out.push(r);
// 	}
// 	return out;
// }
//
// async function loadRoomPages(zip: JSZip, keys: string[]): Promise<Array<{ key: string; html: string; short: string }>> {
// 	const tasks = keys.map(async (key) => {
// 		const f = zip.file(key);
// 		if (!f) return null;
// 		const html = await f.async("string");
// 		const fileName = key.split("/").pop() || "";
// 		const short = fileName.replace(/\.html?$/i, "").toUpperCase();
// 		return { key, html, short };
// 	});
// 	return (await Promise.all(tasks)).filter(Boolean) as Array<{ key: string; html: string; short: string }>;
// }
//
// export async function parseRoomsFromZip(zip: JSZip): Promise<Room[]> {
// 	const files = Object.keys(zip.files);
// 	const keys = getRoomPageKeys(files);
//
// 	const pages: Page[] = await loadRoomPages(zip, keys);
//
// 	const metas: MetaPage[] = pages.map((p: Page) => {
// 		const doc = parse5.parse(p.html) as any;
// 		const meta = extractBuildingMeta(doc, p.short, p.key);
// 		return { ...p, ...meta };
// 	});
//
// 	const addrSet = new Set<string>();
// 	metas.forEach((meta) => {
// 		if (meta.address) addrSet.add(meta.address);
// 	});
//
// 	const geoCache = new Map<string, Promise<LatLon>>();
// 	addrSet.forEach((addr) => geoCache.set(addr, GeocodingService.getCoordinates(addr)));
//
// 	const roomTasks: Array<Promise<Room[]>> = metas.map(async (meta: MetaPage) => {
// 		let coords: LatLon = { lat: 0, lon: 0 };
// 		if (meta.address) {
// 			const p = geoCache.get(meta.address);
// 			if (p) coords = await p;
// 		}
// 		return parseRoomsFromBuildingHtml(meta.html, meta, coords);
// 	});
//
// 	const chunks = await Promise.all(roomTasks);
// 	return chunks.flat();
// }
