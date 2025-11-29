import { useState } from "react";
import { Bar } from "react-chartjs-2";
import {
	Chart as ChartJS,
	CategoryScale,
	LinearScale,
	BarElement,
	Title,
	Tooltip,
	Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function DatasetInsights() {
	const [datasetId, setDatasetId] = useState("");
	const [insight1Status, setInsight1Status] = useState("");
	const [insight2Status, setInsight2Status] = useState("");
	const [insight3Status, setInsight3Status] = useState("");
	const [insight1Data, setInsight1Data] = useState(null);
	const [insight2Data, setInsight2Data] = useState(null);
	const [insight3Data, setInsight3Data] = useState(null);

	const handleDatasetIdChange = (event) => {
		setDatasetId(event.target.value);
	};

	const loadInsight = async (insightType, setData, setStatus) => {
		if (!datasetId.trim()) {
			setStatus("Please enter a valid dataset ID");
			return;
		}

		setStatus("Loading...");
		setData(null);

		try {
			const response = await fetch(`/1.0/datasets/${datasetId}/insights/${insightType}`);
			const data = await response.json();

			if (data.success) {
				setData(data.data);
				setStatus("Loaded successfully!");
			} else {
				setStatus(`Error: ${data.message}`);
			}
		} catch (error) {
			setStatus(`Failed to load: ${error}`);
		}
	};

	const handleLoadInsight1 = (event) => {
		event.preventDefault();
		loadInsight(1, setInsight1Data, setInsight1Status);
	};

	const handleLoadInsight2 = (event) => {
		event.preventDefault();
		loadInsight(2, setInsight2Data, setInsight2Status);
	};

	const handleLoadInsight3 = (event) => {
		event.preventDefault();
		loadInsight(3, setInsight3Data, setInsight3Status);
	};

	const chartOptions = {
		responsive: true,
		maintainAspectRatio: false,
		plugins: {
			legend: {
				display: false,
			},
			title: {
				display: false,
			},
		},
		scales: {
			x: {
				ticks: {
					color: "#cbd5e1",
					font: {
						size: 11,
					},
				},
				grid: {
					color: "rgba(148, 163, 184, 0.1)",
				},
			},
			y: {
				ticks: {
					color: "#cbd5e1",
					font: {
						size: 11,
					},
				},
				grid: {
					color: "rgba(148, 163, 184, 0.1)",
				},
			},
		},
	};

	const getChart1Data = () => {
		if (!insight1Data) return null;

		return {
			labels: insight1Data.map((row, i) => `${i + 1}. ${row[`${datasetId}_instructor`] || "Unknown"}`),
			datasets: [
				{
					label: "Number of Fails",
					data: insight1Data.map((row) => row.overallFail),
					backgroundColor: "rgba(235, 94, 40, 0.8)",
					borderColor: "rgba(235, 94, 40, 1)",
					borderWidth: 1,
				},
			],
		};
	};

	const getChart2Data = () => {
		if (!insight2Data) return null;

		return {
			labels: insight2Data.map((row, i) => `${i + 1}. ${row[`${datasetId}_dept`]}`),
			datasets: [
				{
					label: "Average Grade",
					data: insight2Data.map((row) => row.deptAvg),
					backgroundColor: "rgba(235, 94, 40, 0.8)",
					borderColor: "rgba(235, 94, 40, 1)",
					borderWidth: 1,
				},
			],
		};
	};

	const getChart3Data = () => {
		if (!insight3Data) return null;

		return {
			labels: insight3Data.map((row, i) => `${i + 1}. ${row[`${datasetId}_dept`]} ${row[`${datasetId}_id`]}`),
			datasets: [
				{
					label: "Average Grade",
					data: insight3Data.map((row) => row.avgGrade),
					backgroundColor: "rgba(235, 94, 40, 0.8)",
					borderColor: "rgba(235, 94, 40, 1)",
					borderWidth: 1,
				},
			],
		};
	};

	return (
		<div className="card insights-panel">
			<h2 className="card-title">Dataset Insights</h2>
			<p className="card-subtitle">Enter a dataset ID to request insight plots about that dataset.</p>

			<div className="field-group">
				<div className="form-row">
					<input
						className="text-input"
						placeholder="Enter dataset ID"
						value={datasetId}
						onChange={handleDatasetIdChange}
					/>
				</div>
			</div>

			<div className="insights-grid">
				<div className="insight-card">
					<strong>Insight 1: Top 5 Professors with Most Student Fails</strong>
					<button className="btn-primary insight-btn" onClick={handleLoadInsight1}>
						Load Insight 1
					</button>
					{insight1Status && <p className="status-text">{insight1Status}</p>}
					{insight1Data ? (
						<div className="chart-container">
							<Bar data={getChart1Data()} options={chartOptions} />
						</div>
					) : (
						<p>No insights yet</p>
					)}
				</div>
				<div className="insight-card">
					<strong>Insight 2: Top 5 Departments with Worst Average Grades</strong>
					<button className="btn-primary insight-btn" onClick={handleLoadInsight2}>
						Load Insight 2
					</button>
					{insight2Status && <p className="status-text">{insight2Status}</p>}
					{insight2Data ? (
						<div className="chart-container">
							<Bar data={getChart2Data()} options={chartOptions} />
						</div>
					) : (
						<p>No insights yet</p>
					)}
				</div>
				<div className="insight-card">
					<strong>Insight 3: Top 5 Courses with Highest Average Grade</strong>
					<button className="btn-primary insight-btn" onClick={handleLoadInsight3}>
						Load Insight 3
					</button>
					{insight3Status && <p className="status-text">{insight3Status}</p>}
					{insight3Data ? (
						<div className="chart-container">
							<Bar data={getChart3Data()} options={chartOptions} />
						</div>
					) : (
						<p>No insights yet</p>
					)}
				</div>
			</div>
		</div>
	);
}

export default DatasetInsights;
