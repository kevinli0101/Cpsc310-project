import "./App.css";
import { useState } from "react";
import DatasetUpload from "./components/DatasetUpload.jsx";
import DatasetTable from "./components/DatasetTable.jsx";
import DatasetInsights from "./components/DatasetInsights.jsx";

function App() {
	const [refreshTable, setRefreshTable] = useState(false);

	const handleDatasetsChanged = () => {
		setRefreshTable((prev) => !prev);
	};

	return (
		<div className="app-root">
			<header className="app-header">
				<h1 className="app-title">team136 - Marcus Haoyuan Fleming</h1>
			</header>

			<main className="app-main">
				<div className="app-main-left">
					<DatasetUpload onDatasetsChanged={handleDatasetsChanged} />
				</div>

				<div className="app-main-right">
					<DatasetTable refreshTable={refreshTable} />
					<DatasetInsights />
				</div>
			</main>
		</div>
	);
}

export default App;
