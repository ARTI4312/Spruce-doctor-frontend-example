
import StatusBadge from "./StatusBadge";

export default function AnalysisDetails({
    analysis,
    onRefresh,
    onDelete,
    refreshing,
    deleting
}) {
    if (!analysis) {
        return (
            <section className="panel empty-state">
                <h2>Анализ не выбран</h2>
                <p>
                    Создайте новый анализ или загрузите существующий
                    по его идентификатору.
                </p>
            </section>
        );
    }

    return (
        <section className="panel">
            <div className="panel-heading">
                <h2>Информация об анализе</h2>
                <StatusBadge status={analysis.status} />
            </div>

            <div className="analysis-info">
                <div>
                    <span>ID задачи</span>
                    <strong className="task-id">{analysis.id}</strong>
                </div>

                <div>
                    <span>Период анализа</span>
                    <strong>
                        {analysis.dateStart} — {analysis.dateEnd}
                    </strong>
                </div>

                <div>
                    <span>Максимальная облачность</span>
                    <strong>{analysis.cloudMax}%</strong>
                </div>

                <div>
                    <span>Создан</span>
                    <strong>
                        {analysis.createdAt
                            ? new Date(analysis.createdAt).toLocaleString()
                            : "—"}
                    </strong>
                </div>

                <div>
                    <span>Последнее обновление</span>
                    <strong>
                        {analysis.updatedAt
                            ? new Date(analysis.updatedAt).toLocaleString()
                            : "—"}
                    </strong>
                </div>
            </div>

            {analysis.errorMessage && (
                <div className="error-message">
                    {analysis.errorMessage}
                </div>
            )}

            <div className="actions">
                <button
                    type="button"
                    className="secondary-button"
                    onClick={onRefresh}
                    disabled={refreshing || deleting}
                >
                    {refreshing ? "Обновление..." : "Обновить"}
                </button>

                <button
                    type="button"
                    className="danger-button"
                    onClick={onDelete}
                    disabled={deleting || analysis.status === "PROCESSING"}
                >
                    {deleting ? "Удаление..." : "Удалить анализ"}
                </button>
            </div>
        </section>
    );
}
