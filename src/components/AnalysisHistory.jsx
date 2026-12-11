
import { useCallback, useEffect, useState } from "react";

import {
    getAllAnalyses,
    getAllForestAnalyses,
    MAX_PAGE_SIZE
} from "../api/analysisApi";

import { getTrafficStatus } from "../utils/trafficStatus";

function formatPeriodDate(value) {
    if (!value) return "—";

    if (Array.isArray(value)) {
        const [year, month, day] = value;

        return new Date(year, month - 1, day).toLocaleDateString("ru-RU");
    }

    return new Date(value).toLocaleDateString("ru-RU");
}

function formatDate(value) {
    if (value === null || value === undefined) return "—";

    let date;

    if (typeof value === "number") {
        date = new Date(value * 1000);
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("ru-RU");
}

function getStatusLabel(status) {
    const statuses = {
        PENDING: "Ожидает",
        PROCESSING: "Выполняется",
        COMPLETED: "Завершён",
        FAILED: "Ошибка"
    };

    return statuses[status] ?? status;
}

export default function AnalysisHistory({
                                            onSelect,
                                            selectedAnalysisId,
                                            refreshKey
                                        }) {
    const [items, setItems] = useState([]);
    const [page, setPage] = useState(1);

    const pageSize = MAX_PAGE_SIZE;

    const [totalPages, setTotalPages] = useState(0);
    const [totalItems, setTotalItems] = useState(0);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [trafficTasksByAnalysisId, setTrafficTasksByAnalysisId] = useState({});

    const loadTrafficTasks = useCallback(async () => {
        try {
            const tasks = await getAllForestAnalyses();

            const tasksByAnalysisId = {};

            if (Array.isArray(tasks)) {
                tasks.forEach(task => {
                    const sourceId = task.sourceAnalysisId;

                    if (!sourceId) return;

                    const existing = tasksByAnalysisId[sourceId];

                    const taskDate = new Date(
                        task.updatedAt ?? task.createdAt ?? 0
                    ).getTime();

                    const existingDate = existing
                        ? new Date(
                            existing.updatedAt ?? existing.createdAt ?? 0
                        ).getTime()
                        : 0;

                    if (!existing || taskDate > existingDate) {
                        tasksByAnalysisId[sourceId] = task;
                    }
                });
            }

            setTrafficTasksByAnalysisId(tasksByAnalysisId);
        } catch (error) {
            console.error(
                "Не удалось загрузить задачи Forest Analysis:",
                error
            );

            setTrafficTasksByAnalysisId({});
        }
    }, []);

    const loadHistory = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const [response] = await Promise.all([
                getAllAnalyses(page, pageSize),
                loadTrafficTasks()
            ]);

            setItems(
                Array.isArray(response.items) ? response.items : []
            );

            setTotalPages(response.totalPages ?? 0);
            setTotalItems(response.totalItems ?? 0);
        } catch (err) {
            setError(
                err.message || "Не удалось загрузить историю анализов"
            );
        } finally {
            setLoading(false);
        }
    }, [page, pageSize, loadTrafficTasks]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory, refreshKey]);

    function handlePreviousPage() {
        setPage(current => Math.max(1, current - 1));
    }

    function handleNextPage() {
        setPage(current => Math.min(totalPages, current + 1));
    }

    return (
        <section className="analysis-history">
            <div className="history-header">
                <div>
                    <h2>История анализов</h2>
                    <p>Всего анализов: {totalItems}</p>
                </div>

                <button
                    className="history-refresh-button"
                    onClick={loadHistory}
                    disabled={loading}
                >
                    Обновить
                </button>
            </div>

            {error && (
                <div className="history-error">
                    {error}
                </div>
            )}

            {loading && items.length === 0 ? (
                <p className="history-message">
                    Загрузка истории...
                </p>
            ) : items.length === 0 ? (
                <p className="history-message">
                    Анализы пока отсутствуют.
                </p>
            ) : (
                <>
                    <div className="history-table-wrapper">
                        <table className="history-table">
                            <thead>
                            <tr>
                                <th>ID анализа</th>
                                <th>Начало периода</th>
                                <th>Конец периода</th>
                                <th>Облачность</th>
                                <th>Создан</th>
                                <th>Статус</th>
                                <th>Светофор</th>
                                <th></th>
                            </tr>
                            </thead>

                            <tbody>
                            {items.map(item => {
                                const trafficStatus = getTrafficStatus(
                                    trafficTasksByAnalysisId[item.id]
                                );

                                return (
                                    <tr
                                        key={item.id}
                                        className={
                                            selectedAnalysisId === item.id
                                                ? "selected-row"
                                                : ""
                                        }
                                    >
                                        <td title={item.id}>
                                            {item.id.slice(0, 8)}...
                                        </td>

                                        <td>
                                            {formatPeriodDate(item.dateStart)}
                                        </td>

                                        <td>
                                            {formatPeriodDate(item.dateEnd)}
                                        </td>

                                        <td>{item.cloudMax}%</td>

                                        <td>
                                            {formatDate(item.createdAt)}
                                        </td>

                                        <td>
                                                <span
                                                    className={`history-status status-${item.status?.toLowerCase()}`}
                                                >
                                                    {getStatusLabel(item.status)}
                                                </span>
                                        </td>

                                        <td>
                                                <span
                                                    className={`history-status traffic-${trafficStatus.className}`}
                                                >
                                                    {trafficStatus.label}
                                                </span>
                                        </td>

                                        <td>
                                            <button
                                                className="history-open-button"
                                                onClick={() => onSelect(item.id)}
                                                disabled={
                                                    item.id === selectedAnalysisId
                                                }
                                            >
                                                {item.id === selectedAnalysisId
                                                    ? "Выбран"
                                                    : "Открыть"}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            </tbody>
                        </table>
                    </div>

                    <div className="history-pagination">
                        <button
                            onClick={handlePreviousPage}
                            disabled={page <= 1 || loading}
                        >
                            Назад
                        </button>

                        <span>
                            Страница {page} из {totalPages}
                        </span>

                        <button
                            onClick={handleNextPage}
                            disabled={page >= totalPages || loading}
                        >
                            Далее
                        </button>
                    </div>
                </>
            )}
        </section>
    );
}
