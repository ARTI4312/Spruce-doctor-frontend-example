import { useCallback, useEffect, useRef, useState } from "react";

import {
    calculateTrafficLight,
    createAnalysis as createAnalysisRequest,
    getAnalysis,
    getAnalysisResults,
    downloadAnalysisResult,
    downloadResultsArchive,
    deleteAnalysis
} from "../api/analysisApi";
import { TRAFFIC_LIGHT_LAYER } from "../config/layers";

function saveBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function useAnalysis() {
    const [analysis, setAnalysis] = useState(null);
    const [results, setResults] = useState([]);

    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
    const [searchId, setSearchId] = useState("");

    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [downloading, setDownloading] = useState(null);
    const [calculatingId, setCalculatingId] = useState(null);
    const [rasterVersion, setRasterVersion] = useState(0);

    const [error, setError] = useState("");

    const analysisIdRef = useRef(null);
    analysisIdRef.current = analysis?.id ?? null;

    const refreshAnalysis = useCallback(async (id) => {
        const task = await getAnalysis(id);
        const resultList = await getAnalysisResults(id);

        setAnalysis(task);
        setResults(Array.isArray(resultList) ? resultList : []);
        setSearchId(id);

        return task;
    }, []);

    const handleCreate = async (parameters) => {
        setLoading(true);
        setError("");

        try {
            const created = await createAnalysisRequest(parameters);

            await refreshAnalysis(created.id);

            setHistoryRefreshKey(current => current + 1);
        } catch (err) {
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (id) => {
        if (!id.trim()) return;

        setRefreshing(true);
        setError("");

        try {
            await refreshAnalysis(id.trim());
        } catch (err) {
            setError(err.message);
        } finally {
            setRefreshing(false);
        }
    };

    const handleSelectAnalysis = async (id) => {
        setRefreshing(true);
        setError("");

        try {
            await refreshAnalysis(id);
        } catch (err) {
            setError(err.message);
        } finally {
            setRefreshing(false);
        }
    };

    const handleRefresh = async () => {
        if (!analysis) return;

        setRefreshing(true);
        setError("");

        try {
            const previousStatus = analysis.status;
            const task = await refreshAnalysis(analysis.id);

            if (task.status !== previousStatus) {
                setHistoryRefreshKey(current => current + 1);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setRefreshing(false);
        }
    };

    const handleDelete = async () => {
        if (!analysis) return;

        const confirmed = window.confirm(
            "Вы действительно хотите удалить этот анализ и все его результаты?"
        );

        if (!confirmed) return;

        setDeleting(true);
        setError("");

        try {
            await deleteAnalysis(analysis.id);

            setAnalysis(null);
            setResults([]);
            setSearchId("");

            setHistoryRefreshKey(current => current + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setDeleting(false);
        }
    };

    const handleDownload = async (indexName) => {
        if (!analysis) return;

        setDownloading(indexName);
        setError("");

        try {
            const blob = await downloadAnalysisResult(
                analysis.id,
                indexName
            );

            saveBlob(blob, `${analysis.id}_${indexName}.geotiff`);
        } catch (err) {
            setError(err.message);
        } finally {
            setDownloading(null);
        }
    };

    const handleDownloadArchive = async () => {
        if (!analysis) return;

        setDownloading("ARCHIVE");
        setError("");

        try {
            const blob = await downloadResultsArchive(analysis.id);

            saveBlob(blob, `${analysis.id}_results.zip`);
        } catch (err) {
            setError(err.message);
        } finally {
            setDownloading(null);
        }
    };

    // Расчёт светофора: из результатов (id по умолчанию — выбранный анализ)
    // или из истории (id строки)
    const handleCalculateTrafficLight = async (id = analysis?.id) => {
        if (!id) return;

        setCalculatingId(id);
        setError("");

        try {
            await calculateTrafficLight(id);

            // ждём появления слоя (до ~3 минут), если бэкенд считает асинхронно
            let ready = false;

            for (let attempt = 0; attempt < 60 && !ready; attempt++) {
                const list = await getAnalysisResults(id);

                ready =
                    Array.isArray(list) &&
                    list.some((r) => r.indexName === TRAFFIC_LIGHT_LAYER);

                if (!ready) await sleep(3000);
            }

            if (!ready) {
                setError(
                    "Расчёт светофора ещё не завершён. Нажмите «Обновить» чуть позже."
                );
            }

            setRasterVersion(current => current + 1);

            if (id === analysisIdRef.current) {
                await refreshAnalysis(id);
            }

            setHistoryRefreshKey(current => current + 1);
        } catch (err) {
            setError(err.message);
        } finally {
            setCalculatingId(null);
        }
    };

    useEffect(() => {
        if (
            !analysis ||
            !["PENDING", "PROCESSING"].includes(analysis.status)
        ) {
            return;
        }

        let cancelled = false;

        const timeoutId = setTimeout(async () => {
            try {
                const task = await getAnalysis(analysis.id);

                if (cancelled) return;

                const resultList = await getAnalysisResults(analysis.id);

                if (cancelled) return;

                setAnalysis(task);
                setResults(Array.isArray(resultList) ? resultList : []);

                if (task.status !== analysis.status) {
                    setHistoryRefreshKey(current => current + 1);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            }
        }, 3000);

        return () => {
            cancelled = true;
            clearTimeout(timeoutId);
        };
    }, [analysis]);

    const trafficLightReady =
        results.some((r) => r.indexName === TRAFFIC_LIGHT_LAYER) ||
        Boolean(analysis?.trafficLightCalculated);

    return {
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
    };
}