function DatasetTable() {
	return (
		<div className="card">
			<div className="card-header-row">
				<div>
					<h2 className="card-title">Current Datasets</h2>
					<p className="card-subtitle">View all persisted datasets by ID, kind, and number of rows.</p>
				</div>
				<button className="btn-primary">Refresh Table</button>
			</div>

			<p className="status-text">Table status: Not implemented</p>

			<div className="table-wrapper">
				<table className="dataset-table">
					<thead>
						<tr>
							<th>Dataset ID</th>
							<th>Kind</th>
							<th>Number of Rows</th>
						</tr>
					</thead>
					<tbody>
						<tr>
							<td className="empty-cell" colSpan={3}>
								No datasets loaded yet.
							</td>
						</tr>
					</tbody>
				</table>
			</div>
		</div>
	);
}

export default DatasetTable;
