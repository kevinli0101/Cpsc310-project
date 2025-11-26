import { useState, useEffect } from "react";
function DatasetUpload() {
	const [uploadedFile, setUploadedFile] = useState("");
	const [uploadStatus, setUploadStatus] = useState("");

	const [datasetId, setDatasetId] = useState("");
	const [addStatus, setAddStatus] = useState("");

	const handleUploadFile = (event) => {
		const filePath = event.target.value;
		setUploadedFile(filePath);
		setUploadStatus("File uploaded");
	};

	const handleDatasetId = (event) => {
		const name = event.target.value;
		setDatasetId(name);
	};

	const handleAddSubmit = async (event) => {
		event.preventDefault();
		setAddStatus("Inserting animal sighting...");
		try {
			const response = await fetch("/1.0/datasets", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					// TODO: sort out JSON format
					id: datasetId,
					file: uploadedFile,
				}),
			});
			const responseData = await response.json();
			if (responseData.success) {
				setAddStatus(JSON.stringify("Added dataset!" + responseData.message));
			} else {
				setAddStatus("Error adding dataset: " + responseData.message);
			}
		} catch (error) {
			setAddStatus("Failed to add dataset:" + error);
		}
	};

	return (
		<div className="card">
			<h2 className="card-title">Upload / Manage Datasets</h2>
			<p className="card-subtitle">Upload a ZIP file, Specify an ID, then Add it!</p>

			<div className="field-group">
				<label className="field-label">ZIP file</label>
				<div className="form-row">
					<input type="file" className="file-input text-input" onChange={handleUploadFile} />
					<button className="btn-primary">Upload Dataset</button>
				</div>
				<p className="status-text">{uploadStatus}</p>
				<p className="helper-text">ZIP requirements: </p>
				<ul className="helper-text">
					<li>A valid dataset must contain at least one valid section</li>
					<li>A valid course is JSON formatted with at least one valid section</li>
					<li>A valid course contains valid sections within the `result` key</li>
					<li>A valid course is located in a folder called `courses/` in the zip's root directory</li>
					<li>A valid section contains all queryable fields</li>
				</ul>
			</div>

			<div className="field-group">
				<label className="field-label">Add dataset</label>
				<div className="form-row">
					<input className="text-input" placeholder="Enter dataset ID" onChange={handleDatasetId} />
					<button className="btn-primary" onClick={handleAddSubmit}>
						Add Dataset
					</button>
				</div>
				<ul className="helper-text">
					<li>An id is invalid if it contains an underscore, or is only whitespace characters</li>
					<li>
						If id is the same as the id of an already added dataset, the dataset should be rejected and not saved.
					</li>
				</ul>
				<p className="status-text">{addStatus}</p>
			</div>

			<div className="field-group">
				<label className="field-label">Remove dataset</label>
				<div className="form-row">
					<input className="text-input" placeholder="Dataset ID to remove" />
					<button className="btn-primary">Delete Dataset</button>
				</div>
				<p className="status-text">Remove status: Not implemented</p>
			</div>
		</div>
	);
}

export default DatasetUpload;
