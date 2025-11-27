import { expect } from "chai";
import request from "supertest";
import Server from "../../src/rest/Server";
import { clearDisk, getContentFromArchives } from "../TestUtil";

describe("Server tests", () => {
	let server: Server;

	before(async () => {
		server = new Server(4321);
		await clearDisk();
		await server.start();
	});

	it("Basic success GET /echo/hello", async () => {
		const response = await request(server.express).get("/echo/hello");
		expect(response.status).to.equal(200);
		expect(response.body).to.deep.equal({ message: "hello" });
	});

	it("Basic error GET /echo/echo", async () => {
		const response = await request(server.express).get("/echo/echo");
		expect(response.status).to.equal(400);
		expect(response.body).to.deep.equal({ error: "Echo not allowed" });
	});

	it("GET /1.0/datasets should successfully list empty dataset", async () => {
		const response = await request(server.express).get("/1.0/datasets");

		expect(response.status).to.equal(200);
		expect(response.body).to.have.property("message");
		expect(response.body.message).to.deep.equal([]);
	});

	it("POST /1.0/datasets/aanb should successfully add dataset", async () => {
		const aanbSections = await getContentFromArchives("aanb.zip");

		const response = await request(server.express)
			.post("/1.0/datasets/aanb")
			.send({ content: aanbSections })
			.set("Content-Type", "application/json");

		expect(response.status).to.equal(200);
		expect(response.body).to.have.property("success", true);
		expect(response.body).to.have.property("message");
		expect(response.body.message).to.deep.equal("aanb");
	});

	it("POST /1.0/datasets/ should fail to add dataset (no id specified) with 404", async () => {
		const aanbSections = await getContentFromArchives("aanb.zip");

		const response = await request(server.express)
			.post("/1.0/datasets/")
			.send({ content: aanbSections })
			.set("Content-Type", "application/json");

		expect(response.status).to.equal(404);
	});

	it("POST /1.0/datasets/aanb_3 should fail to add dataset (underscore) with 400", async () => {
		const aanbSections = await getContentFromArchives("aanb.zip");

		const response = await request(server.express)
			.post("/1.0/datasets/aanb_3")
			.send({ content: aanbSections })
			.set("Content-Type", "application/json");

		expect(response.status).to.equal(400);
		expect(response.body).to.have.property("success", false);
		expect(response.body).to.have.property("message");
	});

	it("DELETE /1.0/datasets/aanb should successfully remove dataset", async () => {
		const aanbSections = await getContentFromArchives("aanb.zip");

		await request(server.express)
			.post("/1.0/datasets/aanb")
			.send({ content: aanbSections })
			.set("Content-Type", "application/json");

		const response = await request(server.express).delete("/1.0/datasets/aanb");

		expect(response.status).to.equal(200);
		expect(response.body).to.have.property("success", true);
		expect(response.body).to.have.property("message");
		expect(response.body.message).to.deep.equal("aanb");
	});

	// TODO: Test details & result not yet implemented, uncomment, add Dataset, resolve switch on Type
	// Compare it to reference UI result
	// it("POST /1.0/datasets/aanb/insights/1 should successfully query dataset for professors with most fails insight", async () => {
	// 	const aanbSections = await getContentFromArchives("cpsc.zip");
	//
	// 	await request(server.express)
	// 		.post("/1.0/datasets/cpsc")
	// 		.send({ content: aanbSections })
	// 		.set("Content-Type", "application/json");
	//
	// 	const response = await request(server.express).post("/1.0/datasets/cpsc/insights/1");
	//
	// 	expect(response.status).to.equal(200);
	// 	expect(response.body).to.have.property("success", true);
	// 	expect(response.body).to.have.property("message");
	// 	expect(response.body.message).to.deep.equal("aanb");
	// });
});
