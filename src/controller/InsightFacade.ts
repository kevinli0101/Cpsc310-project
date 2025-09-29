import { IInsightFacade, InsightDataset, InsightDatasetKind, InsightResult } from "./IInsightFacade";

/**
 * This is the main programmatic entry point for the project.
 * Method documentation is in IInsightFacade
 *
 */
export default class InsightFacade implements IInsightFacade {
	public async addDataset(id: string, content: string, kind: InsightDatasetKind): Promise<string[]> {
		// TODO: Remove this once you implement the methods!

		throw new Error(
			`InsightFacadeImpl::addDataset() is unimplemented! - id=${id}; content=${content?.length}; kind=${kind}`
		);
	}

	public async removeDataset(id: string): Promise<string> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::removeDataset() is unimplemented! - id=${id};`);
	}

	public async performQuery(query: unknown): Promise<InsightResult[]> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::performQuery() is unimplemented! - query=${query};`);
	}

	public async listDatasets(): Promise<InsightDataset[]> {
		// TODO: Remove this once you implement the methods!
		throw new Error(`InsightFacadeImpl::listDatasets is unimplemented!`);
	}

	static InnerClass = class Dataset {
		uuid: string; // Unique identifier (from `id`)
		id: string; // Course ID (e.g., "cpsc310")
		title: string;
		instructor: string;
		dept: string;
		year: number; // 1900 if section === "overall"
		course: string; // Course number, e.g., "310"
		avg: number;
		pass: number;
		fail: number;
		audit: number;

		constructor(
			uuid: string,
			id: string,
			title: string,
			instructor: string,
			dept: string,
			year: number,
			course: string,
			avg: number,
			pass: number,
			fail: number,
			audit: number
		) {
			this.uuid = uuid;
			this.id = id;
			this.title = title;
			this.instructor = instructor;
			this.dept = dept;
			this.year = year;
			this.course = course;
			this.avg = avg;
			this.pass = pass;
			this.fail = fail;
			this.audit = audit;
		}

		getUuid(): string {
			return this.uuid;
		}

		getId(): string {
			return this.uuid;
		}
	};
}

