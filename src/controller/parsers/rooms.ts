import JSZip = require("jszip");
import * as parse5 from "parse5";
import { Room } from "../FacadeData";
import { GeocodingService } from "../GeocodingService";
import { isTag, findAll, textContent } from "../utils/html";
import { InsightError } from "../IInsightFacade";

type BuildingIndexDetails = { fullname: string; shortname: string; address: string; filehref: string };
type BuildingRoomDetails = { number: string; seats: number; furniture: string; type: string; href: string };
type BuildingGeoDetails = { lat: number; lon: number };

/**
 * Parse the entire rooms dataset from a zip.
 */
export async function parseRoomsFromZip(zip: JSZip): Promise<Room[]> {
	const files = Object.keys(zip.files);
	const indexFile = files.find((f) => /index\.htm$/i.test(f)); // FIXME: use endswith?
	if (!indexFile) throw new InsightError("No index file found.");

	const indexHtml = await zip.file(indexFile)!.async("string");
	const buildingIndexMap = parseIndexHtml(indexHtml);
	const buildingRoomsMap = await parseRoomPages(zip, buildingIndexMap);

	const addrSet = new Set<string>();
	for (const item of Object.values(buildingIndexMap)) {
		addrSet.add(item.address);
	}
	const buildingGeoCache = new Map<string, BuildingGeoDetails>();
	const promises = Array.from(addrSet).map(async (addr) => {
		try {
			const coords = await GeocodingService.getCoordinates(addr);
			buildingGeoCache.set(addr, coords);
		} catch {
			buildingGeoCache.set(addr, { lat: 0, lon: 0 });
		}
	});
	await Promise.all(promises);

	return makeRooms(buildingRoomsMap, buildingIndexMap, buildingGeoCache);
}

function makeRooms(buildingRoomsMap: any, buildingIndexMap: any, buildingGeoCache: any): Room[] {
	const rooms: Room[] = [];

	for (const { shortname, details } of buildingRoomsMap) {
		const building = buildingIndexMap[shortname];
		if (!building) continue;

		const geo = buildingGeoCache.get(building.address);
		if (!geo) continue;

		for (const d of details) {
			const name: string = building.shortname + "_" + d.number;
			rooms.push(
				new Room(
					building.fullname,
					building.shortname,
					d.number,
					name,
					building.address,
					geo.lat,
					geo.lon,
					d.seats,
					d.type,
					d.furniture,
					d.href
				)
			);
		}
	}
	return rooms;
}

// Parse the index.html file
function parseIndexHtml(indexHtml: string): Record<string, BuildingIndexDetails> {
	const document = parse5.parse(indexHtml);
	const tables = findAll(document, (n) => isTag(n, "table"));
	if (!tables.length) return {};

	const rows = findAll(tables[0], (n) => isTag(n, "tr"));
	const indexDetailsMap: Record<string, BuildingIndexDetails> = {};

	for (const row of rows.slice(1)) {
		const tdArray = findAll(row, (n) => isTag(n, "td"));
		const tdDetails = findTDdetails(tdArray);
		if (tdDetails.shortname) indexDetailsMap[tdDetails.shortname] = tdDetails;
	}

	return indexDetailsMap;
}

// Find td element with attribute class = views-field views-field-field-building-code
function findTDdetails(tdArray: any[]): BuildingIndexDetails {
	let shortname = "";
	let fullname = "";
	let address = "";
	let filehref = "";
	for (const td of tdArray) {
		const tdClass = td.attrs[0].value;
		switch (tdClass) {
			case "views-field views-field-field-building-code": // FIXME: trim the class value
				shortname = textContent(td);
				break;
			case "views-field views-field-title":
				fullname = textContent(td);
				const a = findAll(td, (n) => isTag(n, "a"))[0];
				filehref = a?.attrs?.find((x: any) => x.name === "href")?.value ?? "";
				break;
			case "views-field views-field-field-building-address":
				address = textContent(td);
				break;
		}
	}
	return { fullname, shortname, address, filehref };
}

// Given list of html files and zip file, parse all and return map
// Map stores building shortname and room details, shortname from filepath
async function parseRoomPages(
	zip: JSZip,
	buildingIndexMap: Record<string, BuildingIndexDetails>
): Promise<Array<{ shortname: string; details: BuildingRoomDetails[] }>> {
	const tasks = Object.values(buildingIndexMap).map(async (bDetails) => {
		if (!bDetails.filehref) return null;
		const file = zip.file(bDetails.filehref.replace(/^\.\//, ""));
		if (!file) return null;

		const html = await file.async("string");
		const roomDetails: BuildingRoomDetails[] = parseRoomPage(html);
		if (!roomDetails.length) return null;
		return { shortname: bDetails.shortname, details: roomDetails };
	});
	const results = await Promise.all(tasks);
	return results.filter((r) => r !== null);
}

// Given an html page for a room, parse the details
function parseRoomPage(html: string): BuildingRoomDetails[] {
	const document = parse5.parse(html);
	const tables = findAll(document, (n) => isTag(n, "table"));
	if (!tables.length) return [];

	const rows = findAll(tables[0], (n) => isTag(n, "tr"));
	const result: BuildingRoomDetails[] = [];
	for (const row of rows.slice(1)) {
		const tdArray = findAll(row, (n) => isTag(n, "td"));
		const tdDetails: BuildingRoomDetails = findTDdetailsRoom(tdArray);
		result.push(tdDetails);
	}

	return result;
}

// Find td element with attribute class = views-field views-field-field-building-code
// TODO: Merge with other findTDdetails method OR use the other indexing helper
function findTDdetailsRoom(tdArray: any[]): BuildingRoomDetails {
	let number = "";
	let seats: number = 0;
	let furniture = "";
	let type = "";
	let href = "";
	for (const td of tdArray) {
		const tdClass = td.attrs?.find((a: any) => a.name === "class")?.value ?? "";
		switch (tdClass) {
			case "views-field views-field-field-room-number":
				number = textContent(td);
				break;
			case "views-field views-field-field-room-capacity":
				seats = parseInt(textContent(td)) || 0;
				break;
			case "views-field views-field-field-room-furniture":
				furniture = textContent(td);
				break;
			case "views-field views-field-field-room-type":
				type = textContent(td);
				break;
			case "views-field views-field-nothing": // note: different from index.html nothing
				const a = findAll(td, (n) => isTag(n, "a"))[0];
				href = a?.attrs?.find((x: any) => x.name === "href")?.value ?? "";
				break;
		}
	}
	return { number, seats, furniture, type, href };
}
