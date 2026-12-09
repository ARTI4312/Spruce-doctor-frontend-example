import { useEffect, useState } from "react";
import {
    featureToPoints,
    pointsToFeature,
    validatePolygon
} from "../utils/geo";

export default function AnalysisForm({
    onCreate,
    loading,
    points,
    onPointsChange,
    closed,
    onClosedChange
}) {
    const [geoJson, setGeoJson] = useState("");
    const [dateStart, setDateStart] = useState("2025-05-01");
    const [dateEnd, setDateEnd] = useState("2025-09-30");
    const [cloudMax, setCloudMax] = useState(20);
    const [autoAnalysis, setAutoAnalysis] = useState(true);
    const [error, setError] = useState("");

    const validation = closed ? validatePolygon(points) : null;

    // точки с карты -> текст GeoJSON
    useEffect(() => {
        setGeoJson(
            closed && points.length >= 3
                ? JSON.stringify(pointsToFeature(points), null, 2)
                : ""
        );
    }, [points, closed]);

    // ручное редактирование GeoJSON -> точки на карте
    function handleGeoJsonBlur() {
        if (!geoJson.trim()) return;

        try {
            const parsed = featureToPoints(JSON.parse(geoJson));
            const result = validatePolygon(parsed);

            if (!result.valid) {
                throw new Error(result.error);
            }

            onPointsChange(parsed);
            onClosedChange(true);
            setError("");
        } catch (err) {
            setError(err.message || "GeoJSON содержит некорректный JSON.");
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (points.length < 3 || !closed) {
            setError(
                "Нарисуйте на карте область и замкните её (клик по первой точке или кнопка «Замкнуть»)."
            );
            return;
        }

        const result = validatePolygon(points);

        if (!result.valid) {
            setError(result.error);
            return;
        }

        if (dateStart > dateEnd) {
            setError("Начальная дата не может быть позже конечной.");
            return;
        }

        try {
            await onCreate({
                geoJson: JSON.stringify(pointsToFeature(points)),
                dateStart,
                dateEnd,
                cloudMax: Number(cloudMax),
                autoAnalysis
            });
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <section className="panel">
            <h2>Новый анализ</h2>
            <p className="section-description">
                Нарисуйте территорию на карте и задайте параметры анализа.
            </p>

            <form onSubmit={handleSubmit}>
                <div
                    className={`area-summary ${
                        validation && !validation.valid ? "invalid" : ""
                    }`}
                >
                    {!closed && "Область не выбрана: нарисуйте её на карте."}

                    {closed && validation?.valid &&
                        `Область выбрана: ${points.length} вершин, ≈ ${validation.areaKm2.toFixed(1)} км².`}

                    {closed && validation && !validation.valid &&
                        validation.error}
                </div>

                <details className="geojson-details">
                    <summary>GeoJSON территории (для опытных пользователей)</summary>

                    <textarea
                        id="geoJson"
                        className="geojson-input"
                        value={geoJson}
                        placeholder="Появится после того, как вы замкнёте полигон на карте. Можно вставить свой GeoJSON."
                        onChange={(e) => setGeoJson(e.target.value)}
                        onBlur={handleGeoJsonBlur}
                    />
                </details>

                <div className="form-row">
                    <div>
                        <label htmlFor="dateStart">Начальная дата</label>
                        <input
                            id="dateStart"
                            type="date"
                            value={dateStart}
                            onChange={(e) => setDateStart(e.target.value)}
                            required
                        />
                    </div>

                    <div>
                        <label htmlFor="dateEnd">Конечная дата</label>
                        <input
                            id="dateEnd"
                            type="date"
                            value={dateEnd}
                            onChange={(e) => setDateEnd(e.target.value)}
                            required
                        />
                    </div>
                </div>

                <label htmlFor="cloudMax">
                    Максимальная облачность: {cloudMax}%
                </label>
                <input
                    id="cloudMax"
                    type="range"
                    min="0"
                    max="100"
                    value={cloudMax}
                    onChange={(e) => setCloudMax(e.target.value)}
                />

                <label className="check form-check">
                    <input
                        type="checkbox"
                        checked={autoAnalysis}
                        onChange={(e) => setAutoAnalysis(e.target.checked)}
                    />
                    Автоматически провести анализ (рассчитать слой-светофор)
                </label>

                {error && <p className="error-message">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Создание..." : "Запустить анализ"}
                </button>
            </form>
        </section>
    );
}