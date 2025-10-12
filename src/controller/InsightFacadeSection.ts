//Json object for persistency
export type SectionDTO = {
	uuid: string;
	id: string;
	title: string;
	instructor: string;
	dept: string;
	year: number;
	avg: number;
	pass: number;
	fail: number;
	audit: number;
};

// Section Object for Querying
export class Section {
	private _uuid: string; // Identifier for the section; id in File
	private _id: string; // Course identifier; Course in File
	private _title: string;
	private _instructor: string; // Professor in file
	private _dept: string; // Subject in file
	private _year: number;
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

	// Create a Section object from json file
	public static fromJSON(d: SectionDTO): Section {
		return new Section(d.uuid, d.id, d.title, d.instructor, d.dept, d.year, d.avg, d.pass, d.fail, d.audit);
	}

	// Create an object from class Section to json file
	public toJSON(): SectionDTO {
		return {
			uuid: this._uuid,
			id: this._id,
			title: this._title,
			instructor: this._instructor,
			dept: this._dept,
			year: this._year,
			avg: this._avg,
			pass: this._pass,
			fail: this._fail,
			audit: this._audit,
		};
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

// Testing object for Sections
export class DummySection {
	private _uuid: string;
	private _id: string;
	private _title: string;
	private _instructor: string;
	private _dept: string;
	private _year: number;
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
