import { useEffect, useState } from "react";

function DatasetTable({ refreshTable }) {
	const [datasets, setDatasets] = useState([]);
	const [listDatasetStatus, setListDatasetStatus] = useState("");

	const fetchDatasets = async () => {
		try {
			const response = await fetch(`/1.0/datasets/`, {
				method: "GET",
				headers: { "Content-Type": "application/json" },
			});

			const responseData = await response.json();

			setDatasets(responseData.message || []);
			setListDatasetStatus(JSON.stringify("Successfully listed datasets!"));
		} catch (error) {
			setListDatasetStatus("Failed to lists datasets: " + error);
		}
	};

	const handleDatasetRefresh = async (event) => {
		event.preventDefault();
		void fetchDatasets();
	};

	useEffect(() => {
		void fetchDatasets();
	}, []);

	useEffect(() => {
		if (typeof refreshTable !== "undefined") {
			void fetchDatasets();
		}
	}, [refreshTable]);

	return (
		<div className="card">
			<div className="card-header-row">
				<div>
					<h2 className="card-title">Current Datasets</h2>
					<p className="card-subtitle">View all persisted datasets by ID, kind, and number of rows.</p>
				</div>
				<button className="btn-primary" onClick={handleDatasetRefresh}>
					Refresh Table
				</button>
			</div>

			<p className="status-text">{listDatasetStatus}</p>

			<div className="table-wrapper">
				<table className="dataset-table">
					<thead>
						<tr>
							<th>Dataset ID</th>
							<th>Number of Rows</th>
						</tr>
					</thead>
					<tbody>
						{datasets.length === 0 ? (
							<tr>
								<td className="empty-cell" colSpan={3}>
									No datasets loaded yet.
								</td>
							</tr>
						) : (
							datasets.map((ds) => (
								<tr key={ds.id}>
									<td>{ds.id}</td>
									<td>{ds.numRows}</td>
								</tr>
							))
						)}
					</tbody>
				</table>
			</div>
		</div>
	);
}

export default DatasetTable;
