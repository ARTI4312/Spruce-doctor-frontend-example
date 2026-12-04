
const INDEX_INFO = {
    NDVI: "Нормализованный разностный вегетационный индекс",
    NDMI: "Нормализованный разностный индекс влажности",
    PRI: "Фотохимический индекс отражения",
    CIrededge: "Индекс содержания хлорофилла по красному краю"
};

export default function ResultsList({
    analysisId,
    results,
    onDownload,
    onDownloadArchive,
    downloading
}) {
    if (!analysisId) {
        return null;
    }

    return (
        <section className="panel">
            <div className="panel-heading">
                <div>
                    <h2>Результаты анализа</h2>
                    <p className="section-description">
                        Спутниковые индексы в формате GeoTIFF.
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

            {results.length === 0 ? (
                <p className="empty-results">
                    Результаты пока отсутствуют.
                </p>
            ) : (
                <div className="results-list">
                    {results.map((result) => (
                        <div
                            className="result-item"
                            key={result.id ?? result.indexName}
                        >
                            <div>
                                <strong>{result.indexName}</strong>
                                <p>
                                    {INDEX_INFO[result.indexName] ??
                                        "Результат анализа"}
                                </p>
                                <small>{result.fileName}</small>
                            </div>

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
                    ))}
                </div>
            )}
        </section>
    );
}
