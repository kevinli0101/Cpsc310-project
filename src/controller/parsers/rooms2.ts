import JSZip = require("jszip");
import { Room } from "../FacadeData";
import { GeocodingService } from "../GeocodingService";
import { parse5, isTag, findAll } from "../utils/html";

type BuildingIndexDetails = { fullname: string; shortname: string; address: string };
type BuildingRoomDetails = { number: string; seats: number; furniture: string; type: string; href: string };
type BuildingGeoDetails = { lat: number; lon: number };
// type FullBuildingDetails = BuildingIndexDetails & BuildingRoomDetails & BuildingGeoDetails;

/**
 * Parse the entire rooms dataset from a zip.
 */
export async function parseRoomsFromZip(zip: JSZip): Promise<Room[]> {
	const files = Object.keys(zip.files);
	const indexFile = files.find((f) => /index\.htm$/i.test(f)); // FIXME: use endswith?
	if (!indexFile) throw new Error("No index file found."); // FIXME: use InsightError?

	const roomFiles = files.filter((k) =>
		/(^|\/)campus\/discover\/buildings-and-classrooms\/(?!index)[^/]+\.htm$/i.test(k)
	);

	const indexHtml = await zip.file(indexFile)!.async("string");
	const buildingIndexMap = parseIndexHtml(indexHtml);
	const buildingRoomsMap = await parseRoomPages(zip, roomFiles);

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
	if (tables.length === 0) return {};

	const rows = findAll(tables[0], (n) => isTag(n, "tr"));
	const indexDetailsMap: Record<string, BuildingIndexDetails> = {};

	for (const row of rows.slice(1)) {
		const tdArray = findAll(row, (n) => isTag(n, "td"));
		const tdDetails = findTDdetails(tdArray);
		indexDetailsMap[tdDetails.shortname] = tdDetails;
	}

	return indexDetailsMap;
}

// Find td element with attribute class = views-field views-field-field-building-code
function findTDdetails(tdArray: any[]): BuildingIndexDetails {
	let shortname = "";
	let fullname = "";
	let address = "";
	for (const td of tdArray) {
		const tdClass = td.attrs[0].value;
		switch (tdClass) {
			case "views-field views-field-field-building-code": // FIXME: trim the class value
				shortname = td.childNodes[0].value.trim();
				break;
			case "views-field views-field-title":
				fullname = td.childNodes[1].childNodes[0].value.trim(); // FIXME: avoid hardcoding
				break;
			case "views-field views-field-field-building-address":
				address = td.childNodes[0].value.trim();
				break;
		}
	}
	return { fullname, shortname, address };
}

// Given list of html files and zip file, parse all and return map
// Map stores building shortname and room details, shortname from filepath
async function parseRoomPages(
	zip: JSZip,
	roomFiles: string[]
): Promise<Array<{ shortname: string; details: BuildingRoomDetails[] }>> {
	const tasks = roomFiles.map(async (filePath) => {
		const file = zip.file(filePath);
		if (!file) return null;
		const html = await file.async("string");
		const short = filePath.split("/").pop()?.split(".")[0] || "";
		const roomDetail: BuildingRoomDetails[] = parseRoomPage(html);
		if (roomDetail.length === 0) return null;
		return { shortname: short, details: roomDetail };
	});
	const results = await Promise.all(tasks);
	return results.filter((r) => r !== null);
}

// Given an html page for a room, parse the details
function parseRoomPage(html: string): BuildingRoomDetails[] {
	const document = parse5.parse(html);
	const tables = findAll(document, (n) => isTag(n, "table"));
	if (tables.length === 0) return [];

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
		const tdClass = td.attrs[0].value;
		switch (tdClass) {
			case "views-field views-field-field-room-number": // FIXME: trim the class value
				number = td.childNodes[1].childNodes[0].value.trim(); // FIXME: avoid hardcoding
				break;
			case "views-field views-field-field-room-capacity":
				seats = Number(td.childNodes[0].value.trim());
				break;
			case "views-field views-field-field-room-furniture": // FIXME: obtain these values from theads
				furniture = td.childNodes[0].value.trim();
				break;
			case "views-field views-field-field-room-type":
				type = td.childNodes[0].value.trim();
				break;
			case "views-field views-field-nothing": // note: different from index.html nothing
				href = td.childNodes[1].attrs[0].value; // attrs {name: "href", value: "..."}
				break;
		}
	}
	return { number, seats, furniture, type, href };
}
