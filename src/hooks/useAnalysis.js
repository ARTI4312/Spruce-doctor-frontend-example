
import { useCallback, useEffect, useState } from "react";

import {
    createAnalysis as createAnalysisRequest,
    getAnalysis,
    getAnalysisResults,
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

    return {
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
