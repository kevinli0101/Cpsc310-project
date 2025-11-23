import { Log } from "@ubccpsc310/project-support";
import Server from "./rest/Server";

// Code to start the server
Log.info("App - starting");

(async (): Promise<void> => {
	const port = 4321;
	const server = new Server(port);
	await server.start();
})();
