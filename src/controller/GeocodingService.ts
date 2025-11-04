import * as http from "http";
const TEAM = "project_team136";
const HOST = "cs310.students.cs.ubc.ca";
const PORT = 11316;
const DEFAULT_TIMEOUT_MS = 2000;

export class GeocodingService {
	private static cache = new Map<string, Promise<{ lat: number; lon: number }>>();

	public static async getCoordinates(address: string): Promise<{ lat: number; lon: number }> {
		const key = address?.trim().toLowerCase();
		if (!key) return { lat: 0, lon: 0 };

		const cached = this.cache.get(key);
		if (cached) return cached;

		const path = `/api/v1/project_team/${TEAM}/${encodeURIComponent(address)}`;
		const options: http.RequestOptions = { hostname: HOST, port: PORT, path, method: "GET" };

		const p = new Promise<{ lat: number; lon: number }>((resolve) => {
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
			req.setTimeout(DEFAULT_TIMEOUT_MS, () => {
				req.destroy();
				resolve({ lat: 0, lon: 0 });
			});
			req.on("error", () => resolve({ lat: 0, lon: 0 }));
			req.end();
		});

		this.cache.set(key, p);
		return p;
	}
}
