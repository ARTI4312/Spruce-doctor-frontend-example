import { useState } from "react";
import "./App.css";

import AnalysisForm from "./components/AnalysisForm";
import AnalysisDetails from "./components/AnalysisDetails";
import ResultsList from "./components/ResultsList";
import AnalysisHistory from "./components/AnalysisHistory";
import AnalysisSearch from "./components/AnalysisSearch";
import AnalysisMap from "./components/AnalysisMap";
import ThemeToggle from "./components/ThemeToggle";

import useAnalysis from "./hooks/useAnalysis";
import useMapLayers from "./hooks/useMapLayers";
import useTheme from "./hooks/useTheme";

export default function App() {
    const [areaPoints, setAreaPoints] = useState([]);
    const [areaClosed, setAreaClosed] = useState(false);

    const { theme, toggleTheme } = useTheme();

    const {
        analysis,
        results,
        forestTask,
        searchId,
        setSearchId,

        loading,
        refreshing,
        deleting,
        downloading,
        calculatingId,
        trafficLightReady,
        rasterVersion,
        error,
        setError,

        historyRefreshKey,

        handleCreate,
        handleSearch,
        handleSelectAnalysis,
        handleRefresh,
        handleDelete,
        handleDownload,
        handleDownloadArchive,
        handleCalculateTrafficLight
    } = useAnalysis();

    const layers = useMapLayers(
        analysis,
        results,
        forestTask,
        rasterVersion,
        setError
    );

    return (
        <main className="app-container">
            <header className="app-header">
                <span className="app-subtitle">
                    REMOTE SENSING ANALYSIS
                </span>

                <h1>Система мониторинга состояния хвойных лесов</h1>

                <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </header>

            {error && (
                <div className="global-error">
                    <span>{error}</span>

                    <button type="button" onClick={() => setError("")}>
                        ×
                    </button>
                </div>
            )}

            <AnalysisMap
                analysisId={analysis?.id}
                points={areaPoints}
                onPointsChange={setAreaPoints}
                closed={areaClosed}
                onClosedChange={setAreaClosed}
                layers={layers}
            />

            <div className="analysis-grid">
                <AnalysisForm
                    onCreate={handleCreate}
                    loading={loading}
                    points={areaPoints}
                    closed={areaClosed}
                />

                <div className="stack">
                    <AnalysisSearch
                        searchId={searchId}
                        onSearchIdChange={setSearchId}
                        onSearch={handleSearch}
                        refreshing={refreshing}
                    />

                    <AnalysisDetails
                        analysis={analysis}
                        onRefresh={handleRefresh}
                        onDelete={handleDelete}
                        refreshing={refreshing}
                        deleting={deleting}
                        trafficLightReady={trafficLightReady}
                    />
                </div>
            </div>

            {analysis && (
                <ResultsList
                    analysisId={analysis.id}
                    analysisStatus={analysis.status}
                    results={results}
                    onDownload={handleDownload}
                    onDownloadArchive={handleDownloadArchive}
                    downloading={downloading}
                    trafficLightReady={trafficLightReady}
                    calculating={calculatingId === analysis.id}
                    onCalculateTrafficLight={handleCalculateTrafficLight}
                />
            )}

            <AnalysisHistory
                onSelect={handleSelectAnalysis}
                selectedAnalysisId={analysis?.id}
                refreshKey={historyRefreshKey}
                onCalculateTrafficLight={handleCalculateTrafficLight}
                calculatingId={calculatingId}
            />
        </main>
    );
}