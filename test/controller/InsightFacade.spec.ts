import {
	IInsightFacade,
	InsightDatasetKind,
	InsightError,
	InsightResult,
	NotFoundError,
	ResultTooLargeError,
} from "../../src/controller/IInsightFacade";
import InsightFacade from "../../src/controller/InsightFacade";
import { Section, Room } from "../../src/controller/FacadeData";
import { clearDisk, getContentFromArchives, loadTestQuery } from "../TestUtil";
import * as path from "node:path";
import * as fs from "node:fs/promises";

const DATA_DIR: string = path.resolve(__dirname, "../../data");
import { expect, use } from "chai";
import chaiAsPromised from "chai-as-promised";

use(chaiAsPromised);

export interface ITestQuery {
	title?: string;
	input: unknown;
	errorExpected: boolean;
	expected: any;
}

describe("InsightFacade", function () {
	let facade: IInsightFacade;

	// Declare datasets used in tests. You should add more datasets like this!
	let sections: string;
	let aanbSections: string;
	let cpscSections: string;
	let emptySections: string;
	let campusRooms: string;

	before(async function () {
		// This block runs once and loads the datasets.
		sections = await getContentFromArchives("pair.zip");
		aanbSections = await getContentFromArchives("aanb.zip");
		cpscSections = await getContentFromArchives("cpsc.zip");
		emptySections = await getContentFromArchives("empty.zip");
		campusRooms = await getContentFromArchives("campus.zip");

		// Just in case there is anything hanging around from a previous run of the test suite
		await clearDisk();
	});

	describe("FacadeObjects", function () {
		it("create a Section Object", function () {
			const testSection = new Section("uuid", "id", "title", "instructor", "dept", 2025, 70, 50, 5, 5);
			expect(testSection.uuid).to.equal("uuid");
			expect(testSection.id).to.equal("id");
			expect(testSection.title).to.equal("title");
			expect(testSection.instructor).to.equal("instructor");
			expect(testSection.dept).to.equal("dept");
			expect(testSection.year).to.equal(2025);
			expect(testSection.avg).to.equal(70);
			expect(testSection.pass).to.equal(50);
			expect(testSection.fail).to.equal(5);
			expect(testSection.audit).to.equal(5);
		});

		it("set all Section object fields", function () {
			const testSection = new Section("uuid", "id", "title", "instructor", "dept", 2025, 70, 50, 5, 5);
			testSection.uuid = "abc";
			testSection.id = "123";
			testSection.title = "Software";
			testSection.instructor = "Trudeau";
			testSection.dept = "CPSC";
			testSection.year = 2030;
			testSection.avg = 100;
			testSection.pass = 1;
			testSection.fail = 0;
			testSection.audit = 0;
			expect(testSection.uuid).to.equal("abc");
			expect(testSection.id).to.equal("123");
			expect(testSection.title).to.equal("Software");
			expect(testSection.instructor).to.equal("Trudeau");
			expect(testSection.dept).to.equal("CPSC");
			expect(testSection.year).to.equal(2030);
			expect(testSection.avg).to.equal(100);
			expect(testSection.pass).to.equal(1);
			expect(testSection.fail).to.equal(0);
			expect(testSection.audit).to.equal(0);
		});

		it("create and set all Room object fields", function () {
			const testRoom = new Room(
				"fullname",
				"shortname",
				"number",
				"name",
				"address",
				0,
				0,
				0,
				"type",
				"furniture",
				"href"
			);
			testRoom.fullname = "P.A. Woodward Instructional Resources Centre";
			testRoom.shortname = "IRC";
			testRoom.number = "4";
			testRoom.name = "IRC_4";
			testRoom.address = "main mall";
			testRoom.lat = 100;
			testRoom.lon = 200;
			testRoom.seats = 100;
			testRoom.type = "hall";
			testRoom.furniture = "chairs and table";
			testRoom.href = "https://google.com";
			expect(testRoom.fullname).to.equal("P.A. Woodward Instructional Resources Centre");
			expect(testRoom.shortname).to.equal("IRC");
			expect(testRoom.number).to.equal("4");
			expect(testRoom.name).to.equal("IRC_4");
			expect(testRoom.address).to.equal("main mall");
			expect(testRoom.lat).to.equal(100);
			expect(testRoom.lon).to.equal(200);
			expect(testRoom.seats).to.equal(100);
			expect(testRoom.type).to.equal("hall");
			expect(testRoom.furniture).to.equal("chairs and table");
			expect(testRoom.href).to.equal("https://google.com");
		});
	});

	describe("AddDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});

		it("should reject with an empty dataset id", async function () {
			try {
				await facade.addDataset("", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should reject duplicate id that already exists on disk (new instance)", async function () {
			await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections); // add the data into the Disk
			const fresh: IInsightFacade = new InsightFacade(); // New instance which doesn't have aanb object in it file.
			// check it reject since there is same id in the Disk.
			try {
				await fresh.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should reject with an id containing only whitespace", async function () {
			try {
				await facade.addDataset(" ", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should reject with an id ending with an underscore", async function () {
			try {
				await facade.addDataset("aanb_", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should reject with an id starting with an underscore", async function () {
			try {
				await facade.addDataset("_aanb", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should reject with an id containing an underscore", async function () {
			try {
				await facade.addDataset("aanb_2", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should reject dataset with non-base64 content", async function () {
			try {
				await facade.addDataset("invalid", "not base64", InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should successfully add a dataset (first)", async function () {
			const result = await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
			expect(result).to.have.members(["aanb"]);
		});

		it("should fail to add a duplicate dataset", async function () {
			try {
				await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
				await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should successfully add a second dataset with same content", async function () {
			await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
			const result = await facade.addDataset("aanb2", aanbSections, InsightDatasetKind.Sections);
			expect(result).to.have.members(["aanb", "aanb2"]);
		});
		// NOTE: test below appears to take a long time (1991ms); sometimes fails
		it("should successfully add a second dataset with different content", async function () {
			await facade.addDataset("cpsc", cpscSections, InsightDatasetKind.Sections);
			const result = await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
			expect(result).to.have.members(["cpsc", "aanb"]);
		});

		it("should successfully persist added dataset", async function () {
			await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);

			const newFacade: IInsightFacade = new InsightFacade();
			try {
				await newFacade.removeDataset("aanb");
			} catch {
				expect.fail("Error should not have been thrown");
			}
		});

		it("should fail to add an empty dataset", async function () {
			try {
				await facade.addDataset("empty", emptySections, InsightDatasetKind.Sections);
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});

		it("should successfully add Rooms dataset", async function () {
			const result = await facade.addDataset("campus", campusRooms, InsightDatasetKind.Rooms);
			expect(result).to.have.members(["campus"]);
		});
	});

	describe("ListDatasets", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});
		// adding for checking the uncover branches.
		it("should ignore directories, non-json files, malformed json, and bad shape json", async function () {
			await fs.mkdir(DATA_DIR, { recursive: true });
			await fs.mkdir(path.join(DATA_DIR, "subdir"));
			await fs.writeFile(path.join(DATA_DIR, "readme.txt"), "hello");
			await fs.writeFile(path.join(DATA_DIR, "bad.json"), "not-json");
			await fs.writeFile(path.join(DATA_DIR, "badshape.json"), JSON.stringify({ kind: "sections", rows: {} }));
			const f = new InsightFacade();
			const datasets = await f.listDatasets();
			expect(datasets).to.be.empty;
		});
		it("should list datasets from disk in a fresh instance", async function () {
			await facade.addDataset("ubc", aanbSections, InsightDatasetKind.Sections);
			const fresh = new InsightFacade();
			const datasets = await fresh.listDatasets();
			expect(datasets).to.have.length(1);
			expect(datasets[0]).to.include({
				id: "ubc",
				kind: InsightDatasetKind.Sections,
			});
			expect(datasets[0].numRows).to.be.greaterThan(0);
		});
		it("should maintain same list after multiple calls", async function () {
			await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
			await facade.listDatasets();
			const fresh = new InsightFacade();
			await fresh.listDatasets();
			const datasets = await fresh.listDatasets();
			expect(datasets).to.have.length(1);
			expect(datasets[0]).to.include({
				id: "aanb",
				kind: InsightDatasetKind.Sections,
			});
			expect(datasets[0].numRows).to.be.greaterThan(0);
		});
		it("should successfully list an empty list", async function () {
			const datasets = await facade.listDatasets();

			expect(datasets).to.be.empty;
		});
		it("should successfully list one dataset", async function () {
			await facade.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
			const datasets = await facade.listDatasets();

			expect(datasets).to.be.length(1);
			// The two assertions below were referenced from ChatGPT
			expect(datasets[0]).include({
				id: "aanb",
				kind: InsightDatasetKind.Sections,
			});
			expect(datasets[0].numRows).greaterThan(0);
		});
		it("should successfully list rooms dataset", async function () {
			await facade.addDataset("campus", campusRooms, InsightDatasetKind.Rooms);
			const datasets = await facade.listDatasets();

			expect(datasets).to.be.length(1);
			expect(datasets[0]).include({
				id: "campus",
				kind: InsightDatasetKind.Rooms,
			});
			expect(datasets[0].numRows).equal(364); // number from Reference UI
		});
		it("should successfully list the big dataset", async function () {
			await facade.addDataset("ubc", sections, InsightDatasetKind.Sections);
			const datasets = await facade.listDatasets();

			expect(datasets).to.be.length(1);
			// The two assertions below were referenced from ChatGPT
			expect(datasets[0]).include({
				id: "ubc",
				kind: InsightDatasetKind.Sections,
			});
			expect(datasets[0].numRows).to.eq(64612);
		});
		it("should successfully list two datasets", async function () {
			await facade.addDataset("ubc", aanbSections, InsightDatasetKind.Sections);
			await facade.addDataset("ubc2", aanbSections, InsightDatasetKind.Sections);
			const datasets = await facade.listDatasets();

			expect(datasets).to.have.length(2);
			// The two lines below are from ChatGPT
			expect(datasets.map((d) => d.id)).to.have.members(["ubc", "ubc2"]);
			expect(datasets.every((d) => d.numRows > 0)).to.be.true;
		});
	});

	describe("RemoveDataset", function () {
		beforeEach(async function () {
			await clearDisk();
			facade = new InsightFacade();
		});
		// Adding to check the branch that throws and error but no ENOENT errors.
		it("should rethrow non-ENOENT fs errors (e.g., EISDIR)", async function () {
			await fs.mkdir(DATA_DIR, { recursive: true });
			// mkdir makes a directory except files
			await fs.mkdir(path.join(DATA_DIR, "weird.json"));
			const f = new InsightFacade();
			await expect(f.removeDataset("weird")).to.be.rejected;
		});
		it("should succeed removing when only in-memory exists and no file on disk (covers ENOENT branch)", async function () {
			const f = new InsightFacade();
			await f.addDataset("aanb", aanbSections, InsightDatasetKind.Sections);
			await fs.rm(path.join(DATA_DIR, "aanb.json"), { force: true });
			const removed = await f.removeDataset("aanb");
			expect(removed).to.equal("aanb");
			const after = await f.listDatasets();
			expect(after).to.be.empty;
		});
		it("should fail to remove non-existent dataset", async function () {
			try {
				await facade.removeDataset("ubc");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(NotFoundError);
			}
		});
		it("should fail to remove dataset with id containing underscore", async function () {
			try {
				await facade.removeDataset("ubc_");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should fail to remove dataset with only whitespace", async function () {
			try {
				await facade.removeDataset(" ");
				expect.fail("Should have thrown!");
			} catch (err) {
				expect(err).to.be.an.instanceOf(InsightError);
			}
		});
		it("should successfully remove dataset", async function () {
			await facade.addDataset("ubc", aanbSections, InsightDatasetKind.Sections);

			const removed = await facade.removeDataset("ubc");
			const datasets = await facade.listDatasets();

			const newFacade = new InsightFacade();
			const persistenceDatasets = await newFacade.listDatasets();

			expect(removed).equals("ubc");
			expect(datasets).is.empty;
			expect(persistenceDatasets).is.empty;
		});
		it("should successfully remove one dataset from two", async function () {
			await facade.addDataset("ubc", aanbSections, InsightDatasetKind.Sections);
			await facade.addDataset("ubc2", aanbSections, InsightDatasetKind.Sections);

			const removed = await facade.removeDataset("ubc");
			const datasets = await facade.listDatasets();
			// The line below was referenced using ChatGPT
			const expectedRows = datasets.find((d) => d.id === "ubc2")!.numRows;

			expect(removed).equals("ubc");
			expect(datasets).to.be.length(1);
			// The assertion below was generated using ChatGPT
			expect(datasets).to.deep.members([
				{
					id: "ubc2",
					kind: InsightDatasetKind.Sections,
					numRows: expectedRows,
				},
			]);
		});
	});

	describe("PerformQuery", function () {
		/**
		 * Loads the TestQuery specified in the test name and asserts the behaviour of performQuery.
		 *
		 * Note: the 'this' parameter is automatically set by Mocha and contains information about the test.
		 */
		async function checkQuery(this: Mocha.Context): Promise<void> {
			if (!this.test) {
				throw new Error(
					"Invalid call to checkQuery." +
						"Usage: 'checkQuery' must be passed as the second parameter of Mocha's it(..) function." +
						"Do not invoke the function directly."
				);
			}
			// Destructuring assignment to reduce property accesses
			const { input, expected, errorExpected } = await loadTestQuery(this.test.title);
			let result: InsightResult[] = []; // dummy value before being reassigned
			try {
				result = await facade.performQuery(input);
			} catch (err) {
				if (!errorExpected) {
					expect.fail(`performQuery threw unexpected error: ${err}`);
				}

				if (expected === "InsightError") {
					expect(err).to.be.an.instanceOf(InsightError);
				} else if (expected === "ResultTooLargeError") {
					expect(err).to.be.an.instanceOf(ResultTooLargeError);
				}
				return;
			}
			if (errorExpected) {
				expect.fail(`performQuery resolved when it should have rejected with ${expected}`);
			}

			expect(result).to.deep.members(expected);
		}

		before(async function () {
			facade = new InsightFacade();

			// Add the datasets to InsightFacade once.
			// Will *fail* if there is a problem reading ANY dataset.
			const loadDatasetPromises: Promise<string[]>[] = [
				facade.addDataset("sections", sections, InsightDatasetKind.Sections),
			];

			try {
				await Promise.all(loadDatasetPromises);
			} catch (err) {
				throw new Error(`In PerformQuery Before hook, dataset(s) failed to be added. \n${err}`);
			}
		});

		after(async function () {
			await clearDisk();
		});

		// Valid sections tests
		it("[valid_sections/simple.json] SELECT dept, avg WHERE avg > 97", checkQuery);
		it("[valid_sections/complex.json] SELECT title, avg, pass, instructor, complex", checkQuery);
		it("[valid_sections/valid_wildcard_end.json] dept WHERE dept = *sc AND avg WHERE avg > 95", checkQuery);
		it("[valid_sections/valid_wildcard_start.json] dept WHERE depth = c* AND avg WHERE avg > 97", checkQuery);
		it("[valid_sections/valid_full_or.json] Query testing 3 obj in OR and NOT OR", checkQuery);
		it("[valid_sections/all_columns.json] SELECT all WHERE dept = cpsc AND year !< 2015 AND audit != 0", checkQuery);
		it("[valid_sections/empty_result_gt_year.json] SELECT all WHERE avg > 200", checkQuery);
		it("[valid_sections/empty_result_gt_year.json] SELECT all WHERE avg > 200", checkQuery);
		it("[valid_sections/validListOverall.json] list overall", checkQuery);
		it("[valid_sections/getAverageOfCpscSectionsGroupedByTitle.json] avg cpsc group by title", checkQuery);

		// Valid rooms tests
		it("[valid_rooms/getCountOfRoomsGroupedByFullName.json] room count by name", checkQuery);
		it("[valid_rooms/getRoomsWithTablesAndMaxSeatsGT300SortedInDescending.json] max seats >300 descending", checkQuery);
		it("[valid_rooms/noFilterAllRooms.json] all rooms", checkQuery);
		it("[valid_rooms/sELECTAllWHEREShortname=CHBE.json] all columns for CHBE", checkQuery);

		// Invalid tests
		// structural
		it("[invalid/invalid_query_not_object.json] Query is not an object", checkQuery);
		it("[invalid/invalid_query_empty_object.json] Query is an empty object", checkQuery);
		it("[invalid/invalid_missing_where.json] Query missing WHERE", checkQuery);
		it("[invalid/invalid_missing_options.json] Query missing OPTIONS", checkQuery);
		it("[invalid/invalid_missing_columns.json] Query with OPTIONS missing COLUMNS", checkQuery);
		it("[invalid/invalid_toplevel_key.json] Query with invalid top-level key", checkQuery);
		it("[invalid/invalid_options_key.json] Query with invalid options key", checkQuery);
		it("[invalid/invalid_order_nin_col.json] Query with order key not in columns", checkQuery);
		it("[invalid/invalid_GT_key.json] Query with invalid key type in GT", checkQuery);
		it("[invalid/invalid_empty_or.json] Query with empty OR", checkQuery);
		it("[invalid/invalid_empty_and.json] Query with empty AND", checkQuery);

		// EBNF input/output
		it("[invalid/invalid_columns_empty.json] Query with no selected COLUMNS", checkQuery);
		it("[invalid/invalid_columns_empty.json] Query with COLUMNS as empty string", checkQuery);
		it("[invalid/invalid_key.json] Query with invalid key value", checkQuery);
		it("[invalid/invalid_dataset.json] Query referencing nonexistent dataset", checkQuery);
		it("[invalid/invalid_wildcard.json] Query with invalid wildcard", checkQuery);
		it("[invalid/invalid_large.json] Query with too many results", checkQuery);
		it(
			"[invalid/invalidHavingKeysInColumnsThatAreNotInTransformation.json] Query with mismatch COLUMNS and TRANSFORMATIONS",
			checkQuery
		);
	});
});
