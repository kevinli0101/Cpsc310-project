import "./App.css";
import DatasetUpload from "./components/DatasetUpload.jsx";
import DatasetTable from "./components/DatasetTable.jsx";
import DatasetInsights from "./components/DatasetInsights.jsx";

function App() {
	return (
		<div className="app-root">
			<header className="app-header">
				<h1 className="app-title">team136 - Marcus Haoyuan Fleming</h1>
				<button className="pill-button">Placeholder for useState, count is 0</button>
			</header>

			<main className="app-main">
				<div className="app-main-left">
					<DatasetUpload />
				</div>

				<div className="app-main-right">
					<DatasetTable />
					<DatasetInsights />
				</div>
			</main>
		</div>
	);
}

export default App;
