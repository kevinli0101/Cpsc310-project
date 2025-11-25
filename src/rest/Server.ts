import express, { Application, Request, Response } from "express";
import cors from "cors";
import { Log } from "@ubccpsc310/project-support";

export default class Server {
	private port: number;
	public express: Application;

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

		this.registerRoutes();
	}

	private registerRoutes(): void {
		this.express.get("/echo/:msg", (req: Request, res: Response) => {
			const msg = req.params.msg;

			if (msg === "echo") {
				return res.status(this.BAD_REQUEST).json({ error: "Echo not allowed" });
			}

			return res.json({ message: msg });
		});
	}

	public async start(): Promise<void> {
		return new Promise((resolve) => {
			this.express.listen(this.port, () => {
				Log.info(`Server listening on port ${this.port}`);
				resolve();
			});
		});
	}
}
