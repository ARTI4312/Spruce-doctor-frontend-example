import { useState } from "react";
import "./App.css";
import ThemeToggle from "./components/ThemeToggle";
import useTheme from "./hooks/useTheme";

import AnalysisForm from "./components/AnalysisForm";
import AnalysisDetails from "./components/AnalysisDetails";
import ResultsList from "./components/ResultsList";
import AnalysisHistory from "./components/AnalysisHistory";
import AnalysisSearch from "./components/AnalysisSearch";
import AnalysisMap from "./components/AnalysisMap";

import useAnalysis from "./hooks/useAnalysis";
import useMapLayers from "./hooks/useMapLayers";

export default function App() {
    const { theme, toggleTheme } = useTheme();
    const [areaPoints, setAreaPoints] = useState([]);
    const [areaClosed, setAreaClosed] = useState(false);

    const {
        analysis,
        results,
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

    const layers = useMapLayers(analysis, results, rasterVersion, setError);

return (
    <>
      <header className="app-header">
        <div>
          <span className="app-subtitle">
            REMOTE SENSING ANALYSIS
          </span>

          <h1>
            Система мониторинга состояния хвойных лесов
          </h1>
        </div>

        <ThemeToggle theme={theme} onToggle={toggleTheme} />
      </header>

      <main className="app-container">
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
            layers={layers}
          />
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
    </>
  );
}