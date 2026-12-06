import { useCallback, useEffect, useRef, useState } from "react";

import {
    createAnalysis as createAnalysisRequest,
    getAnalysis,
    getAnalysisResults,
    getResultRaster,
    downloadAnalysisResult,
    downloadResultsArchive,
    deleteAnalysis
} from "../api/analysisApi";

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

export default function useAnalysis() {
    const [selectedIndex, setSelectedIndex] = useState(null);
    const [raster, setRaster] = useState(null);
    const [rasterLoading, setRasterLoading] = useState(false);
    const rasterCache = useRef(new Map());
    const [analysis, setAnalysis] = useState(null);
    const [results, setResults] = useState([]);

    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
    const [searchId, setSearchId] = useState("");

    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [downloading, setDownloading] = useState(null);

    const [error, setError] = useState("");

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

    const indexNames = results.map((r) => r.indexName);
    const indexKey = indexNames.join(",");

    useEffect(() => {
        if (!analysis || analysis.status !== "COMPLETED" || !indexKey) {
            setRaster(null);
            return;
        }

        const names = indexKey.split(",");

        if (!names.includes(selectedIndex)) {
            setSelectedIndex(names[0]);
            return;
        }

        const cacheKey = `${analysis.id}:${selectedIndex}`;
        const cached = rasterCache.current.get(cacheKey);

        if (cached) {
            setRaster(cached);
            return;
        }

        let cancelled = false;

        setRaster(null);
        setRasterLoading(true);

        getResultRaster(analysis.id, selectedIndex)
            .then((buffer) => {
                if (cancelled) return;

                rasterCache.current.set(cacheKey, buffer);
                setRaster(buffer);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message);
            })
            .finally(() => {
                if (!cancelled) setRasterLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [analysis?.id, analysis?.status, indexKey, selectedIndex]);

    return {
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
    };
}
