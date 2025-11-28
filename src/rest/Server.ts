import express, { Application, Request, Response } from "express";
import cors from "cors";
import { IInsightFacade, InsightDatasetKind } from "../controller/IInsightFacade";
import { Log } from "@ubccpsc310/project-support";
import InsightFacade from "../controller/InsightFacade";
import { InsightQueryFactory } from "../controller/insights/InsightQueryBuilder";

export default class Server {
	private port: number;
	public express: Application;
	private facade: IInsightFacade;

	private BAD_REQUEST: number = 400;
	private readonly MAX_INSIGHT_TYPE = 3;
	private readonly TOP_RESULTS_LIMIT = 5;

	// Constructs the server
	// NOTES:
	// JSON parser must be before raw parser bc of wildcard matching
	// enable cors in request headers to allow cross-origin HTTP requests
	constructor(port: number) {
		this.port = port;
		this.express = express();

		this.express.use(express.json({ limit: "20mb" }));
		this.express.use(express.raw({ type: "application/*", limit: "10mb" }));

		this.express.use(cors());

		this.facade = new InsightFacade();

		this.registerRoutes();
	}

	// Register all routes/endpoints for the router
	private registerRoutes(): void {
		this.registerEchoTestingRoute();
		this.registerListDatasetsRoute();
		this.registerAddDatasetRoute();
		this.registerRemoveDatasetRoute();
		this.registerPerformQueryRoute();
	}

	private registerEchoTestingRoute(): void {
		this.express.get("/echo/:msg", (req: Request, res: Response) => {
			const msg = req.params.msg;

			if (msg === "echo") {
				return res.status(this.BAD_REQUEST).json({ error: "Echo not allowed" });
			}

			return res.json({ message: msg });
		});
	}

	/** Retrieve datasets from the InsightFacade API
	 * No parameters
	 * */
	private registerListDatasetsRoute(): void {
		this.express.get("/1.0/datasets", async (req: Request, res: Response) => {
			const result = await this.facade.listDatasets();
			return res.json({ message: result });
		});
	}

	/** Add (POST) a sections dataset to the InsightFacade API
	 * Takes request of format
	 * {
	 *   params: {
	 *     id: string,
	 *   },
	 *   body: {
	 *     content: string, (base64 encoded)
	 *   }
	 * }
	 * Returns response of format
	 * {
	 *   success: bool,
	 *   message: string
	 * }
	 */
	private registerAddDatasetRoute(): void {
		this.express.post("/1.0/datasets/:id", async (req: Request, res: Response) => {
			let result: string[];
			try {
				const id: string = req.params.id;
				const content = req.body.content;
				result = await this.facade.addDataset(id, content, InsightDatasetKind.Sections);
			} catch (error) {
				// Error is type unknown, not sure how to handle this, so for now just a generic error message
				return res.status(this.BAD_REQUEST).json({ success: false, message: "Error adding dataset", error: error });
			}

			return res.json({ success: true, message: result.toString() });
		});
	}

	/** Remove (DELETE) a sections dataset from the InsightFacade API
	 * Takes request of format
	 * {
	 *   id: string
	 * }
	 * Returns response of format
	 * {
	 *   success: bool,
	 *   message: string
	 * }
	 */
	private registerRemoveDatasetRoute(): void {
		this.express.delete("/1.0/datasets/:id", async (req: Request, res: Response) => {
			let result: string;

			try {
				const id = req.params.id;
				result = await this.facade.removeDataset(id);
			} catch {
				return res.status(this.BAD_REQUEST).json({ success: false, message: "Error adding dataset" });
			}
			return res.json({ success: true, message: result });
		});
	}

	/** Submits a query for insights on a dataset to the InsightFacade API
	 * Takes request of format (GET):
	 * {
	 *   params: {
	 *     id: string,
	 *     type: number (1, 2, or 3)
	 *   }
	 * }
	 * Returns response of format
	 * {
	 *   success: bool,
	 *   data: InsightResult[] (top 5 results)
	 * }
	 */
	private registerPerformQueryRoute(): void {
		this.express.get("/1.0/datasets/:id/insights/:type", async (req: Request, res: Response) => {
			try {
				const id = req.params.id;
				const type = parseInt(req.params.type, 10);

				// Validate type parameter
				if (isNaN(type) || type < 1 || type > this.MAX_INSIGHT_TYPE) {
					return res.status(this.BAD_REQUEST).json({
						success: false,
						message: `Invalid insight type. Must be 1, 2, or ${this.MAX_INSIGHT_TYPE}`,
					});
				}

				// Build and execute query using strategy pattern
				const queryBuilder = InsightQueryFactory.getQueryBuilder(type);
				const query = queryBuilder.buildQuery(id);
				const result = await this.facade.performQuery(query);

				// Return top 5 results
				const topResults = result.slice(0, this.TOP_RESULTS_LIMIT);

				return res.json({ success: true, data: topResults });
			} catch (error: any) {
				return res.status(this.BAD_REQUEST).json({
					success: false,
					message: error?.message || "Error performing query",
				});
			}
		});
	}

	// The start function below was generated using AI
	public async start(): Promise<void> {
		return new Promise((resolve) => {
			this.express.listen(this.port, () => {
				Log.info(`Server listening on port ${this.port}`);
				resolve();
			});
		});
	}
}
