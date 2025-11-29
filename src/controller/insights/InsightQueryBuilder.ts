/**
 * Constants representing the available insight types for dataset analysis
 */
export const InsightType = {
	TOP_FAILED_PROFESSORS: 1,
	WORST_DEPARTMENTS: 2,
	TOP_COURSES: 3,
} as const;

export type InsightTypeValue = (typeof InsightType)[keyof typeof InsightType];

export interface InsightQueryBuilder {
	buildQuery(datasetId: string): object;
}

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

export class InsightQueryFactory {
	public static getQueryBuilder(type: InsightTypeValue): InsightQueryBuilder {
		switch (type) {
			case InsightType.TOP_FAILED_PROFESSORS:
				return new TopFailedProfessorsQuery();
			case InsightType.WORST_DEPARTMENTS:
				return new WorstDepartmentsByAvgQuery();
			case InsightType.TOP_COURSES:
				return new TopCoursesByAvgQuery();
			default:
				throw new Error("Invalid insight type");
		}
	}
}
