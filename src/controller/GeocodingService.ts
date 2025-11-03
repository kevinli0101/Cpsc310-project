import * as http from "http";
const TEAM = "YOUR_TEAM";
const HOST = "cs310.students.cs.ubc.ca";
const PORT = 11316;
const TIMEOUT_MS = 2000;

export class GeocodingService {
	public static async getCoordinates(address: string): Promise<{ lat: number; lon: number }> {
		const path = `/api/v1/project_team/${TEAM}/${encodeURIComponent(address)}`;
		const options: http.RequestOptions = { hostname: HOST, port: PORT, path, method: "GET" };

		const result = await new Promise<{ lat: number; lon: number }>((resolve) => {
			const req = http.request(options, (res) => {
				let body = "";
				res.setEncoding("utf8");
				res.on("data", (chunk) => (body += chunk));
				res.on("end", () => {
					try {
						const data = JSON.parse(body);
						if (typeof data.lat === "number" && typeof data.lon === "number") {
							resolve({ lat: data.lat, lon: data.lon });
						} else {
							resolve({ lat: 0, lon: 0 });
						}
					} catch {
						resolve({ lat: 0, lon: 0 });
					}
				});
			});
			req.setTimeout(TIMEOUT_MS, () => {
				req.destroy();
				resolve({ lat: 0, lon: 0 });
			});
			req.on("error", () => resolve({ lat: 0, lon: 0 }));
			req.end();
		});

		return result;
	}
}
