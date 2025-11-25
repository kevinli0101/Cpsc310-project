import { useState } from "react";
import "./App.css";
import { DatasetTable } from "./components/DatasetTable.jsx";
import { DatasetUpload } from "./components/DatasetUpload.jsx";
import { DatasetInsights } from "./components/DatasetInsights.jsx";

function App() {
	const [count, setCount] = useState(0);

	return (
		<>
			<h1>team136 - Marcus Haoyuan Fleming</h1>
			<div className="container">
				<div className="container">
					<div>
						<button onClick={() => setCount((count) => count + 1)}>Placeholder for useState, count is {count}</button>
						<DatasetUpload />
					</div>
					<div>
						<DatasetTable />
					</div>
				</div>
			</div>
			<div className={"center"}>
				<DatasetInsights />
			</div>
		</>
	);
}

export default App;
