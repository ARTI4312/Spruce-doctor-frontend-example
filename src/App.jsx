import { useState } from "react";
import "./App.css";

import AnalysisForm from "./components/AnalysisForm";
import AnalysisDetails from "./components/AnalysisDetails";
import ResultsList from "./components/ResultsList";
import AnalysisHistory from "./components/AnalysisHistory";
import AnalysisSearch from "./components/AnalysisSearch";
import AnalysisMap from "./components/AnalysisMap";
import useAnalysis from "./hooks/useAnalysis";

export default function App() {
const [areaPoints, setAreaPoints] = useState([]);
const [areaClosed, setAreaClosed] = useState(false);

    const {
        raster,
        rasterLoading,
        indexNames,
        selectedIndex,
        setSelectedIndex,

        analysis,
        results,
        searchId,
        setSearchId,

        loading,
        refreshing,
        deleting,
        downloading,
        error,
        setError,

        historyRefreshKey,

        handleCreate,
        handleSearch,
        handleSelectAnalysis,
        handleRefresh,
        handleDelete,
        handleDownload,
        handleDownloadArchive
    } = useAnalysis();

    return (
        <main className="app-container">
            <header className="app-header">
                <div>
                    <span className="app-subtitle">
                        REMOTE SENSING ANALYSIS
                    </span>

                    <h1>
                        Система мониторинга состояния хвойных лесов
                    </h1>
                </div>
            </header>

            {error && (
                <div className="global-error">
                    <span>{error}</span>

                    <button
                        type="button"
                        onClick={() => setError("")}
                    >
                        ×
                    </button>
                </div>
            )}

            <div className="dashboard-grid">
                <AnalysisForm
                    onCreate={handleCreate}
                    loading={loading}
                    points={areaPoints}
                    onPointsChange={setAreaPoints}
                    closed={areaClosed}
                    onClosedChange={setAreaClosed}
                />

                <AnalysisMap
                    analysisId={analysis?.id}
                    points={areaPoints}
                    onPointsChange={setAreaPoints}
                    closed={areaClosed}
                    onClosedChange={setAreaClosed}
                    raster={raster}
                    rasterLoading={rasterLoading}
                    indexNames={indexNames}
                    selectedIndex={selectedIndex}
                    onSelectIndex={setSelectedIndex}
                />

                <section className="right-column">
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
                    />
                </section>
            </div>

            {analysis && (
                <ResultsList
                    analysisId={analysis.id}
                    results={results}
                    onDownload={handleDownload}
                    onDownloadArchive={handleDownloadArchive}
                    downloading={downloading}
                />
            )}

            <AnalysisHistory
                onSelect={handleSelectAnalysis}
                selectedAnalysisId={analysis?.id}
                refreshKey={historyRefreshKey}
            />
        </main>
    );
}