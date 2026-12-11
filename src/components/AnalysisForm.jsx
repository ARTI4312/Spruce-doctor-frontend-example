import { useState } from "react";
import { pointsToFeature, validatePolygon } from "../utils/geo";

export default function AnalysisForm({ onCreate, loading, points, closed }) {
    const [dateStart, setDateStart] = useState("2025-05-01");
    const [dateEnd, setDateEnd] = useState("2025-09-30");
    const [cloudMax, setCloudMax] = useState(20);
    const [autoAnalysis, setAutoAnalysis] = useState(true);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (points.length < 3 || !closed) {
            setError(
                "Сначала отметьте и замкните область на карте."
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
            <h2>Параметры анализа</h2>
            <p className="section-description">
                Область берётся с карты. Задайте период и допустимую облачность.
            </p>

            <form onSubmit={handleSubmit}>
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

                <button
                    type="submit"
                    className="submit-button"
                    disabled={loading}
                >
                    {loading ? "Создание..." : "Запустить анализ"}
                </button>
            </form>
        </section>
    );
}