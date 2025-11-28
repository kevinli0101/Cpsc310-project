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

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

function DatasetInsights() {
	const [datasetId, setDatasetId] = useState("");
	const [insightStatus, setInsightStatus] = useState("Not implemented");
	const [insight1Data, setInsight1Data] = useState(null);
	const [insight2Data, setInsight2Data] = useState(null);
	const [insight3Data, setInsight3Data] = useState(null);

	const handleDatasetIdChange = (event) => {
		setDatasetId(event.target.value);
	};

	const handleGainInsights = async (event) => {
		event.preventDefault();

		if (!datasetId.trim()) {
			setInsightStatus("Please enter a valid dataset ID");
			return;
		}

		setInsightStatus("Loading insights...");
		setInsight1Data(null);
		setInsight2Data(null);
		setInsight3Data(null);

		try {
			// Fetch all three insights
			const [response1, response2, response3] = await Promise.all([
				fetch(`/1.0/datasets/${datasetId}/insights/1`),
				fetch(`/1.0/datasets/${datasetId}/insights/2`),
				fetch(`/1.0/datasets/${datasetId}/insights/3`),
			]);

			const data1 = await response1.json();
			const data2 = await response2.json();
			const data3 = await response3.json();

			if (data1.success && data2.success && data3.success) {
				setInsight1Data(data1.data);
				setInsight2Data(data2.data);
				setInsight3Data(data3.data);
				setInsightStatus("Successfully loaded insights!");
			} else {
				const errorMsg = data1.message || data2.message || data3.message || "Unknown error";
				setInsightStatus("Error loading insights: " + errorMsg);
			}
		} catch (error) {
			setInsightStatus("Failed to load insights: " + error);
		}
	};

	// Chart.js configuration for consistent styling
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

	// Prepare chart data for Insight 1: Top 5 Professors with Most Fails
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

	// Prepare chart data for Insight 2: Top 5 Departments with Worst Average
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

	// Prepare chart data for Insight 3: Top 5 Courses with Highest Average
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
			<p className="card-subtitle">Enter a dataset ID to request three insight plots about that dataset.</p>

			<div className="field-group">
				<div className="form-row">
					<input
						className="text-input"
						placeholder="Enter dataset ID"
						value={datasetId}
						onChange={handleDatasetIdChange}
					/>
					<button className="btn-primary" onClick={handleGainInsights}>
						Gain insights
					</button>
				</div>
				<p className="status-text">Insight status: {insightStatus}</p>
			</div>

			<div className="insights-grid">
				<div className="insight-card">
					<strong>Insight plot 1: Top 5 Professors with Most Student Fails</strong>
					{insight1Data ? (
						<div className="chart-container">
							<Bar data={getChart1Data()} options={chartOptions} />
						</div>
					) : (
						<p>No insights yet</p>
					)}
				</div>
				<div className="insight-card">
					<strong>Insight plot 2: Top 5 Departments with Worst Average Grades</strong>
					{insight2Data ? (
						<div className="chart-container">
							<Bar data={getChart2Data()} options={chartOptions} />
						</div>
					) : (
						<p>No insights yet</p>
					)}
				</div>
				<div className="insight-card">
					<strong>Insight plot 3: Top 5 Courses with Highest Average Grade</strong>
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
