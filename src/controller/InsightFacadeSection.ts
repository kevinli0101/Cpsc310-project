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

	public static toObject(s: Section): Object {
		return {
			uuid: s.uuid,
			id: s.id,
			title: s.title,
			instructor: s.instructor,
			dept: s.dept,
			year: s.year,
			avg: s.avg,
			pass: s.pass,
			fail: s.fail,
			audit: s.audit,
		};
	}

	// Create a Section object from a JSON section from file
	public static parseObject(obj: any): Section {
		return new Section(
			obj.uuid,
			obj.id,
			obj.title,
			obj.instructor,
			obj.dept,
			obj.year,
			obj.avg,
			obj.pass,
			obj.fail,
			obj.audit
		);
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
