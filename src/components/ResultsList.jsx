import { TRAFFIC_LIGHT_LAYER } from "../config/layers";

const INDEX_INFO = {
    NDVI: "Нормализованный разностный вегетационный индекс",
    NDMI: "Нормализованный разностный индекс влажности",
    PRI: "Фотохимический индекс отражения",
    CIrededge: "Индекс содержания хлорофилла по красному краю",
    [TRAFFIC_LIGHT_LAYER]:
        "Слой-светофор: оценка состояния леса по классам"
};

export default function ResultsList({
                                        analysisId,
                                        analysisStatus,
                                        results,
                                        onDownload,
                                        onDownloadArchive,
                                        downloading,
                                        trafficLightReady,
                                        calculating,
                                        onCalculateTrafficLight
                                    }) {
    if (!analysisId) {
        return null;
    }

    const completed = analysisStatus === "COMPLETED";

    const hasTrafficFile = results.some(
        result => result.indexName === TRAFFIC_LIGHT_LAYER
    );

    return (
        <section className="panel">
            <div className="panel-heading">
                <div>
                    <h2>Результаты анализа</h2>
                    <p className="section-description">
                        Спутниковые индексы и итоговая классификация
                        в формате GeoTIFF.
                    </p>
                </div>

                <button
                    type="button"
                    className="secondary-button"
                    onClick={onDownloadArchive}
                    disabled={!results.length || downloading !== null}
                >
                    Скачать ZIP
                </button>
            </div>

            {results.length === 0 && !completed ? (
                <p className="empty-results">
                    Результаты пока отсутствуют.
                </p>
            ) : (
                <div className="results-list">
                    {results
                        .filter(
                            result =>
                                result.indexName !== "FINAL_IMAGE"
                        )
                        .map(result => {
                            const isTraffic =
                                result.indexName === TRAFFIC_LIGHT_LAYER;

                            return (
                                <div
                                    className="result-item"
                                    key={result.id ?? result.indexName}
                                >
                                    <div>
                                        <strong>
                                            {result.indexName}

                                            {isTraffic && (
                                                <span className="mini-badge done">
                                                    рассчитан
                                                </span>
                                            )}
                                        </strong>

                                        <p>
                                            {INDEX_INFO[result.indexName] ??
                                                "Результат анализа"}
                                        </p>

                                        <small>{result.fileName}</small>
                                    </div>

                                    <div className="result-actions">
                                        {isTraffic && (
                                            <button
                                                type="button"
                                                className="secondary-button"
                                                onClick={() =>
                                                    onCalculateTrafficLight()
                                                }
                                                disabled={calculating}
                                            >
                                                {calculating
                                                    ? "Расчёт..."
                                                    : "Пересчитать"}
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={() =>
                                                onDownload(result.indexName)
                                            }
                                            disabled={downloading !== null}
                                        >
                                            {downloading === result.indexName
                                                ? "Скачивание..."
                                                : "Скачать GEOTIFF"}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                    {completed && !hasTrafficFile && (
                        <div className="result-item">
                            <div>
                                <strong>
                                    {TRAFFIC_LIGHT_LAYER}

                                    <span
                                        className={`mini-badge ${
                                            trafficLightReady ? "done" : ""
                                        }`}
                                    >
                                        {calculating
                                            ? "выполняется"
                                            : trafficLightReady
                                                ? "рассчитан"
                                                : "не рассчитан"}
                                    </span>
                                </strong>

                                <p>{INDEX_INFO[TRAFFIC_LIGHT_LAYER]}</p>
                            </div>

                            <div className="result-actions">
                                {trafficLightReady ? (
                                    <button
                                        type="button"
                                        className="secondary-button"
                                        onClick={() =>
                                            onDownload(TRAFFIC_LIGHT_LAYER)
                                        }
                                        disabled={downloading !== null}
                                    >
                                        {downloading === TRAFFIC_LIGHT_LAYER
                                            ? "Скачивание..."
                                            : "Скачать GEOTIFF"}
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => onCalculateTrafficLight(analysisId)}
                                        disabled={calculating}
                                    >
                                        {calculating
                                            ? "Расчёт..."
                                            : "Рассчитать"}
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}