
import { useCallback, useEffect, useRef, useState } from "react";

import {
    calculateTrafficLight,
    getForestAnalysis,
    getAllForestAnalyses,
    getForestAnalysisRaster,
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

const sleep = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms));


function extractForestTasks(response) {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.items)) {
        return response.items;
    }

    if (Array.isArray(response?.content)) {
        return response.content;
    }

    if (Array.isArray(response?.tasks)) {
        return response.tasks;
    }

    return [];
}


function findLatestForestTask(tasks, sourceAnalysisId) {
    return tasks
        .filter(task => task.sourceAnalysisId === sourceAnalysisId)
        .sort((a, b) => {
            return new Date(b.updatedAt ?? b.createdAt ?? 0) -
                new Date(a.updatedAt ?? a.createdAt ?? 0);
        })[0] ?? null;
}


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
    const [forestTask, setForestTask] = useState(null);
    const analysisIdRef = useRef(null);
    analysisIdRef.current = analysis?.id ?? null;
    const autoAnalysisRef = useRef(null);
    const refreshAnalysis = useCallback(async (id) => {
        const task = await getAnalysis(id);
        const resultList = await getAnalysisResults(id);

        setAnalysis(task);
        setResults(Array.isArray(resultList) ? resultList : []);
        setSearchId(id);

        try {
            const forestResponse = await getAllForestAnalyses();
            const forestTasks = extractForestTasks(forestResponse);

            const matchingForestTask = findLatestForestTask(
                forestTasks,
                id
            );

            setForestTask(matchingForestTask);
        } catch (err) {
            console.error(
                "Не удалось обновить состояние классификации:",
                err
            );

            setError(
                `Не удалось загрузить состояние классификации: ${err.message}`
            );
        }

        return task;
    }, []);

    const handleCreate = async (parameters) => {
        setLoading(true);
        setError("");

        try {
            const {
                autoAnalysis,
                ...analysisParameters
            } = parameters;

            const created = await createAnalysisRequest(analysisParameters);

            autoAnalysisRef.current = autoAnalysis
                ? created.id
                : null;

            await refreshAnalysis(created.id);

            setHistoryRefreshKey(current => current + 1);
        } catch (err) {
            autoAnalysisRef.current = null;
            setError(err.message);
            throw err;
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (id) => {
        if (!id.trim()) return;

        autoAnalysisRef.current = null;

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
        autoAnalysisRef.current = null;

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

    const handleCalculateTrafficLight = useCallback(async (sourceAnalysis) => {
        const sourceAnalysisId =
            typeof sourceAnalysis === "string"
                ? sourceAnalysis
                : sourceAnalysis?.id;

        if (!sourceAnalysisId) {
            setError("Не удалось определить ID исходного анализа");
            return;
        }

        setCalculatingId(sourceAnalysisId);
        setError("");

        try {

            let task = await calculateTrafficLight(sourceAnalysisId);

            if (sourceAnalysisId === analysisIdRef.current) {
                setForestTask(task);
            }

            const forestTaskId = task.id;

            for (let attempt = 0; attempt < 60; attempt++) {
                if (
                    task.status === "COMPLETED" ||
                    task.status === "FAILED"
                ) {
                    break;
                }

                await sleep(3000);

                task = await getForestAnalysis(forestTaskId);

                if (sourceAnalysisId === analysisIdRef.current) {
                    setForestTask(task);
                }
            }

            if (task.status === "FAILED") {
                throw new Error(
                    task.errorMessage || "Ошибка классификации леса"
                );
            }

            if (task.status !== "COMPLETED") {
                setError(
                    "Расчёт светофора ещё выполняется. " +
                    "Состояние задачи будет обновляться автоматически."
                );
                return;
            }

            if (sourceAnalysisId === analysisIdRef.current) {
                setRasterVersion(current => current + 1);
                await refreshAnalysis(sourceAnalysisId);
            }

            setHistoryRefreshKey(current => current + 1);

        } catch (err) {
            setError(err.message || "Ошибка расчёта светофора");
        } finally {
            setCalculatingId(null);
        }
    }, [refreshAnalysis]);

    const handleDelete = async () => {
        if (!analysis) return;

        const confirmed = window.confirm(
            "Вы действительно хотите удалить этот анализ и все его результаты?"
        );

        if (!confirmed) return;

        autoAnalysisRef.current = null;

        setDeleting(true);
        setError("");

        try {
            await deleteAnalysis(analysis.id);

            setAnalysis(null);
            setResults([]);
            setForestTask(null);
            setSearchId("");
            setRasterVersion(current => current + 1);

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
            let blob;

            if (indexName === TRAFFIC_LIGHT_LAYER) {
                if (
                    !forestTask?.id ||
                    forestTask.sourceAnalysisId !== analysis.id ||
                    forestTask.status !== "COMPLETED"
                ) {
                    throw new Error(
                        "Готовый результат светофора для этого анализа не найден"
                    );
                }

                const buffer = await getForestAnalysisRaster(forestTask.id);

                blob = new Blob([buffer], {
                    type: "image/tiff"
                });
            } else {
                blob = await downloadAnalysisResult(
                    analysis.id,
                    indexName
                );
            }

            saveBlob(blob, `${analysis.id}_${indexName}.geotiff`);
        } catch (err) {
            setError(err.message || "Не удалось скачать результат");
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

    useEffect(() => {
        const pendingAnalysisId = autoAnalysisRef.current;

        if (
            !pendingAnalysisId ||
            analysis?.id !== pendingAnalysisId
        ) {
            return;
        }

        if (analysis.status === "FAILED") {
            autoAnalysisRef.current = null;
            return;
        }

        if (analysis.status !== "COMPLETED") {
            return;
        }

        autoAnalysisRef.current = null;

        handleCalculateTrafficLight(pendingAnalysisId);

    }, [analysis, handleCalculateTrafficLight]);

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

    useEffect(() => {
        if (!forestTask?.id) {
            return;
        }

        if (
            forestTask.status !== "PENDING" &&
            forestTask.status !== "PROCESSING"
        ) {
            return;
        }

        if (calculatingId === forestTask.sourceAnalysisId) {
            return;
        }

        let cancelled = false;

        const poll = async () => {
            try {
                const updatedTask = await getForestAnalysis(forestTask.id);

                if (cancelled) return;

                setForestTask(updatedTask);

                if (updatedTask.status === "COMPLETED") {
                    setRasterVersion(current => current + 1);
                    setHistoryRefreshKey(current => current + 1);
                }

                if (updatedTask.status === "FAILED") {
                    setError(
                        updatedTask.errorMessage ||
                        "Ошибка классификации леса"
                    );

                    setHistoryRefreshKey(current => current + 1);
                }

            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            }
        };

        const intervalId = setInterval(poll, 3000);

        return () => {
            cancelled = true;
            clearInterval(intervalId);
        };

    }, [
        forestTask?.id,
        forestTask?.status,
        forestTask?.sourceAnalysisId,
        calculatingId
    ]);


    const trafficLightReady =
        forestTask?.sourceAnalysisId === analysis?.id &&
        forestTask?.status === "COMPLETED";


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
        handleCalculateTrafficLight,

        forestTask
    };
}
