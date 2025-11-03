// Dataset Objects for Section and Room rows
export interface DatasetRow {
	toObject(): Object;
	// parseObject(obj: any): DatasetRow | null; // Removed temporarily, not sure if this should be included
}

// Section Object for Querying
export class Section implements DatasetRow {
	private _uuid: string; // Identifier for the section. 'id' in file
	private _id: string; // Course identifier. 'Course' in file
	private _title: string;
	private _instructor: string; // 'Professor' in file
	private _dept: string; // 'Subject' in file
	private _year: number;
	private _avg: number;
	private _pass: number;
	private _fail: number;
	private _audit: number;
	private static MIN_YEAR: number = 1900;

	constructor(
		uuid: string,
		id: string,
		title: string,
		instructor: string,
		dept: string,
		year: number,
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
		this._avg = avg;
		this._pass = pass;
		this._fail = _fail;
		this._audit = audit;
	}

	public toObject(): Object {
		return {
			uuid: this.uuid,
			id: this.id,
			title: this.title,
			instructor: this.instructor,
			dept: this.dept,
			year: this.year,
			avg: this.avg,
			pass: this.pass,
			fail: this.fail,
			audit: this.audit,
		};
	}

	/**
	 * Create a Section object given JSON array object
	 * If section id, Course or Subject is not specified the section is invalid
	 * Return null if JSON array is invalid
	 */
	public static parseObject(obj: any): Section | null {
		try {
			if (obj === null || typeof obj !== "object") {
				return null;
			}

			if (obj.id === undefined || obj.Course === undefined || obj.Subject === undefined) {
				return null;
			}

			const uuid = String(obj.id);
			const id = String(obj.Course);
			const title = obj.Title !== undefined ? String(obj.Title) : "";
			const instructor = obj.Professor ? String(obj.Professor) : "";
			const dept = String(obj.Subject);
			const year: number = this.parseYear(obj);
			const avg = parseFloat(String(obj.Avg)) || 0;
			const pass = parseInt(String(obj.Pass)) || 0;
			const fail = parseInt(String(obj.Fail)) || 0;
			const audit = parseInt(String(obj.Audit)) || 0;

			// if (!uuid || !id || !dept) return null;
			return new Section(uuid, id, title, instructor, dept, year, avg, pass, fail, audit);
		} catch {
			return null;
		}
	}

	private static parseYear(obj: any): number {
		const sectionName: string = obj.Section !== undefined ? String(obj.Section) : "";
		if (sectionName.toLowerCase() === "overall") {
			return this.MIN_YEAR;
		} else {
			const parsedYear: number = parseInt(String(obj.Year));
			return isNaN(parsedYear) ? this.MIN_YEAR : parsedYear;
		}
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

export class Room implements DatasetRow {
	private _fullname: string;
	private _shortname: string;
	private _number: string;
	private _name: string;
	private _address: string;
	private _lat: number;
	private _lon: number;
	private _seats: number;
	private _type: string;
	private _furniture: string;
	private _href: string;

	constructor(
		fullname: string,
		shortname: string,
		number: string,
		_name: string,
		address: string,
		lat: number,
		lon: number,
		seats: number,
		type: string,
		furniture: string,
		href: string
	) {
		this._fullname = fullname;
		this._shortname = shortname;
		this._number = number;
		this._name = _name;
		this._address = address;
		this._lat = lat;
		this._lon = lon;
		this._seats = seats;
		this._type = type;
		this._furniture = furniture;
		this._href = href;
	}

	public get fullname(): string {
		return this._fullname;
	}

	public set fullname(value: string) {
		this._fullname = value;
	}

	public get shortname(): string {
		return this._shortname;
	}

	public set shortname(value: string) {
		this._shortname = value;
	}

	public get number(): string {
		return this._number;
	}

	public set number(value: string) {
		this._number = value;
	}

	public get name(): string {
		return this._name;
	}

	public set name(value: string) {
		this._name = value;
	}

	public get address(): string {
		return this._address;
	}

	public set address(value: string) {
		this._address = value;
	}

	public get lat(): number {
		return this._lat;
	}

	public set lat(value: number) {
		this._lat = value;
	}

	public get lon(): number {
		return this._lon;
	}

	public set lon(value: number) {
		this._lon = value;
	}

	public get seats(): number {
		return this._seats;
	}

	public set seats(value: number) {
		this._seats = value;
	}

	public get type(): string {
		return this._type;
	}

	public set type(value: string) {
		this._type = value;
	}

	public get furniture(): string {
		return this._furniture;
	}

	public set furniture(value: string) {
		this._furniture = value;
	}

	public get href(): string {
		return this._href;
	}

	public set href(value: string) {
		this._href = value;
	}

	public toObject(): Object {
		return {
			fullname: this.fullname,
			shortname: this.shortname,
			number: this.number,
			name: this.name,
			address: this.address,
			lat: this.lat,
			lon: this.lon,
			seats: this.seats,
			type: this.type,
			furniture: this.furniture,
			href: this.href,
		};
	}

	public static parseObject(obj: any): Room | null {
		try {
			if (!obj || typeof obj !== "object") {
				return null;
			}

			return new Room(
				obj.fullname || "",
				obj.shortname || "",
				obj.number || "",
				obj.name || "",
				obj.address || "",
				parseFloat(obj.lat) || 0,
				parseFloat(obj.lon) || 0,
				parseInt(obj.seats) || 0,
				obj.type || "",
				obj.furniture || "",
				obj.href || ""
			);
		} catch {
			return null;
		}
	}
}
