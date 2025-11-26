function DatasetInsights() {
	return (
		<div className="card insights-panel">
			<h2 className="card-title">Dataset Insights</h2>
			<p className="card-subtitle">Enter a dataset ID to request three insight plots about that dataset.</p>

			<div className="field-group">
				<div className="form-row">
					<input className="text-input" placeholder="Enter dataset ID" />
					<button className="btn-primary">Gain insights</button>
				</div>
				<p className="status-text">Insight status: Not implemented</p>
			</div>

			<div className="insights-grid">
				<div className="insight-card">
					<strong>Insight plot 1</strong>
					<p>Placeholder for the first plot or graph.</p>
				</div>
				<div className="insight-card">
					<strong>Insight plot 2</strong>
					<p>Placeholder for the second plot or graph.</p>
				</div>
				<div className="insight-card">
					<strong>Insight plot 3</strong>
					<p>Placeholder for the third plot or graph.</p>
				</div>
			</div>
		</div>
	);
}

export default DatasetInsights;
