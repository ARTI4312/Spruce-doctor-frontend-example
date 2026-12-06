import { useEffect, useState } from "react";
import { featureToPoints, isSelfIntersecting, pointsToFeature } from "../utils/geo";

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
    const [error, setError] = useState("");

    //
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

            if (isSelfIntersecting(parsed)) {
                throw new Error("Границы полигона пересекаются.");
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

        if (points.length < 3) {
            setError("Нарисуйте на карте полигон (минимум 3 точки).");
            return;
        }

        if (!closed) {
            setError("Замкните полигон на карте (клик по первой точке или кнопка «Замкнуть»).");
            return;
        }

        if (isSelfIntersecting(points)) {
            setError("Границы полигона пересекаются.");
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
                cloudMax: Number(cloudMax)
            });
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <section className="panel">
            <h2>Новый анализ</h2>
            <p className="section-description">
                Нарисуйте территорию на карте или вставьте GeoJSON.
            </p>

            <form onSubmit={handleSubmit}>
                <label htmlFor="geoJson">GeoJSON территории</label>
                <textarea
                    id="geoJson"
                    className="geojson-input"
                    value={geoJson}
                    placeholder="Появится после того, как вы поставите 3+ точки на карте"
                    onChange={(e) => setGeoJson(e.target.value)}
                    onBlur={handleGeoJsonBlur}
                />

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

                {error && <p className="error-message">{error}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? "Создание..." : "Запустить анализ"}
                </button>
            </form>
        </section>
    );
}