function DatasetUpload() {
	return (
		<div className="card">
			<h2 className="card-title">Upload / Manage Datasets</h2>
			<p className="card-subtitle">Upload a ZIP file, then give it an ID so the backend can store it.</p>

			<div className="field-group">
				<label className="field-label">ZIP file</label>
				<div className="form-row">
					<input type="file" className="file-input text-input" />
					<button className="btn-primary">Upload Dataset</button>
				</div>
				<p className="status-text">Upload status: Not implemented</p>
			</div>

			<div className="field-group">
				<label className="field-label">Add dataset</label>
				<div className="form-row">
					<input className="text-input" placeholder="Enter dataset ID" />
					<button className="btn-primary">Add Dataset</button>
				</div>
				<p className="status-text">Add status: Not implemented</p>
			</div>

			<div className="field-group">
				<label className="field-label">Remove dataset</label>
				<div className="form-row">
					<input className="text-input" placeholder="Dataset ID to remove" />
					<button className="btn-primary">Delete Dataset</button>
				</div>
				<p className="status-text">Remove status: Not implemented</p>
			</div>

			<p className="helper-text">
				ZIP requirements: must follow the course dataset specification provided in the assignment.
			</p>
		</div>
	);
}

export default DatasetUpload;
