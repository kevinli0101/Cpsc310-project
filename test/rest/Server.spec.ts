import { expect } from "chai";
import request from "supertest";
import Server from "../../src/rest/Server";

describe("Server tests", () => {
	let server: Server;

	before(async () => {
		server = new Server(4321);
		await server.start();
	});

	it("GET /echo/hello should return { message: 'hello' }", async () => {
		const response = await request(server.express).get("/echo/hello");
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal({ message: "hello" });
	});

	it("GET /echo/echo should return error", async () => {
		const response = await request(server.express).get("/echo/echo");
		expect(response.status).to.equal(400);
		expect(response.body).to.deep.equal({ error: "Echo not allowed" });
	});
});
