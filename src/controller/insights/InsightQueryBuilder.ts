// Base interface for insight query builders
export interface InsightQueryBuilder {
	buildQuery(datasetId: string): object;
}

// Insight 1: Top 5 professors with most students failed overall
export class TopFailedProfessorsQuery implements InsightQueryBuilder {
	public buildQuery(datasetId: string): object {
		return {
			WHERE: {
				NOT: {
					IS: {
						[`${datasetId}_instructor`]: "",
					},
				},
			},
			OPTIONS: {
				COLUMNS: [`${datasetId}_instructor`, "overallFail"],
				ORDER: {
					dir: "DOWN",
					keys: ["overallFail"],
				},
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_instructor`],
				APPLY: [
					{
						overallFail: {
							SUM: `${datasetId}_fail`,
						},
					},
				],
			},
		};
	}
}

// Insight 2: Top 5 departments with worst average grades
export class WorstDepartmentsByAvgQuery implements InsightQueryBuilder {
	public buildQuery(datasetId: string): object {
		return {
			WHERE: {},
			OPTIONS: {
				COLUMNS: [`${datasetId}_dept`, "deptAvg"],
				ORDER: {
					dir: "UP",
					keys: ["deptAvg"],
				},
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_dept`],
				APPLY: [
					{
						deptAvg: {
							AVG: `${datasetId}_avg`,
						},
					},
				],
			},
		};
	}
}

// Insight 3: Top 5 courses with highest average grades
export class TopCoursesByAvgQuery implements InsightQueryBuilder {
	public buildQuery(datasetId: string): object {
		return {
			WHERE: {},
			OPTIONS: {
				COLUMNS: [`${datasetId}_dept`, `${datasetId}_id`, "avgGrade"],
				ORDER: {
					dir: "DOWN",
					keys: ["avgGrade"],
				},
			},
			TRANSFORMATIONS: {
				GROUP: [`${datasetId}_dept`, `${datasetId}_id`],
				APPLY: [
					{
						avgGrade: {
							AVG: `${datasetId}_avg`,
						},
					},
				],
			},
		};
	}
}

// Factory to get the appropriate query builder
export class InsightQueryFactory {
	private static readonly INSIGHT_TYPE_TOP_FAILED_PROFESSORS = 1;
	private static readonly INSIGHT_TYPE_WORST_DEPARTMENTS = 2;
	private static readonly INSIGHT_TYPE_TOP_COURSES = 3;

	public static getQueryBuilder(type: number): InsightQueryBuilder {
		switch (type) {
			case InsightQueryFactory.INSIGHT_TYPE_TOP_FAILED_PROFESSORS:
				return new TopFailedProfessorsQuery();
			case InsightQueryFactory.INSIGHT_TYPE_WORST_DEPARTMENTS:
				return new WorstDepartmentsByAvgQuery();
			case InsightQueryFactory.INSIGHT_TYPE_TOP_COURSES:
				return new TopCoursesByAvgQuery();
			default:
				throw new Error("Invalid insight type");
		}
	}
}
