import express, { Application, Request, Response } from "express";
import cors from "cors";
import { IInsightFacade, InsightDatasetKind } from "../controller/IInsightFacade";
import { Log } from "@ubccpsc310/project-support";
import InsightFacade from "../controller/InsightFacade";
import { getContentFromArchives } from "../../test/TestUtil";

export default class Server {
	private port: number;
	public express: Application;
	private facade: IInsightFacade;

	private BAD_REQUEST: number = 400;

	// Constructs the server
	// NOTES:
	// JSON parser must be before raw parser bc of wildcard matching
	// enable cors in request headers to allow cross-origin HTTP requests
	constructor(port: number) {
		this.port = port;
		this.express = express();

		this.express.use(express.json());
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
			} catch {
				// Error is type unknown, not sure how to handle this, so for now just a generic error message
				return res.status(this.BAD_REQUEST).json({ success: false, message: "Error adding dataset" });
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

	/** Submits (POST) a query for a sections dataset to the InsightFacade API
	 * Takes request of format
	 * {
	 *   id: string,
	 *   type: number (1, 2, or 3)
	 * }
	 * Returns response of format
	 * {
	 *   success: bool,
	 *   message: string
	 * }
	 */
	private registerPerformQueryRoute(): void {
		this.express.get("/1.0/datasets/:id/insights/:type", async (req: Request, res: Response) => {
			// let result: string;
			//
			// try {
			// 	const id = req.params.id;
			// 	result = await this.facade.performQuery(query);
			// } catch {
			// 	return res.status(this.BAD_REQUEST).json({ success: false, message: "Error adding dataset" });
			// }
			// return res.json({ success: true, message: result });
			// note: implement strategy pattern to avoid switch on type, create new files/classes that build queries
			return res.json({ success: false, message: "To be implemented" });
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
