const TEAM_NUMBER = "136";
const HOST = "cs310.students.cs.ubc.ca";
const PORT = 11316;
type Coords = { lat: number; lon: number };

// Send GET request to http://cs310.students.cs.ubc.ca:11316/api/v1/project_team<TEAM NUMBER>/<ADDRESS>
// ie. http://cs310.students.cs.ubc.ca:11316/api/v1/project_team136/1822%20East%20Mall
export class GeocodingService {
	private static cache = new Map<string, Promise<{ lat: number; lon: number }>>();

	public static async getCoordinates(address: string): Promise<{ lat: number; lon: number }> {
		const url = `http://${HOST}:${PORT}/api/v1/project_team${TEAM_NUMBER}/${encodeURIComponent(address)}`;
		const response = await fetch(url);

		if (!response.ok) {
			throw new Error("http error");
		}

		const data: any = (await response.json()) as Coords;
		return data;
	}
}
