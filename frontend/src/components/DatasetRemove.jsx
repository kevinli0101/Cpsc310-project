import { useState } from "react";

function DatasetRemove({ onSuccess }) {
	const [datasetId, setDatasetId] = useState("");
	const [status, setStatus] = useState("");

	const handleDeleteClick = async () => {
		const id = datasetId.trim();

		if (!id) {
			setStatus("Please enter a dataset id.");
			return;
		}

		try {
			const response = await fetch(`http://localhost:4321/1.0/datasets/${encodeURIComponent(id)}`, {
				method: "DELETE",
			});

			const data = await response.json();

			if (response.ok && data.success) {
				setStatus(`Successfully removed dataset "${id}".`);
				setDatasetId("");

				if (onSuccess) {
					void onSuccess();
				}
			} else {
				setStatus(`Failed to remove "${id}": ${data.message ?? "Unknown error"}`);
			}
		} catch (err) {
			setStatus(`Failed to remove "${id}": network error`);
		}
	};

	return (
		<div style={{ marginTop: "1rem" }}>
			<h3>Remove a dataset</h3>
			<input
				type="text"
				placeholder="Enter dataset id"
				value={datasetId}
				onChange={(e) => setDatasetId(e.target.value)}
			/>
			<button onClick={handleDeleteClick}>Delete dataset</button>
			<p>{status}</p>
		</div>
	);
}

export default DatasetRemove;
