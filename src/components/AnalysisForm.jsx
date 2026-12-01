
import { useState } from "react";

const DEFAULT_GEOJSON = JSON.stringify({
    type: "Feature",
    properties: {},
    geometry: {
        type: "Polygon",
        coordinates: [[
            [27.0, 53.7],
            [27.6, 53.7],
            [27.6, 54.1],
            [27.0, 54.1],
            [27.0, 53.7]
        ]]
    }
}, null, 2);

export default function AnalysisForm({ onCreate, loading }) {
    const [geoJson, setGeoJson] = useState(DEFAULT_GEOJSON);
    const [dateStart, setDateStart] = useState("2025-05-01");
    const [dateEnd, setDateEnd] = useState("2025-09-30");
    const [cloudMax, setCloudMax] = useState(20);
    const [error, setError] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        let parsedGeoJson;

        try {
            parsedGeoJson = JSON.parse(geoJson);
        } catch {
            setError("GeoJSON содержит некорректный JSON.");
            return;
        }

        if (dateStart > dateEnd) {
            setError("Начальная дата не может быть позже конечной.");
            return;
        }

        if (cloudMax < 0 || cloudMax > 100) {
            setError("Облачность должна быть от 0 до 100.");
            return;
        }

        try {
            await onCreate({
                geoJson: JSON.stringify(parsedGeoJson),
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
                Укажите территорию и параметры спутникового анализа.
            </p>

            <form onSubmit={handleSubmit}>
                <label htmlFor="geoJson">GeoJSON территории</label>
                <textarea
                    id="geoJson"
                    className="geojson-input"
                    value={geoJson}
                    onChange={(e) => setGeoJson(e.target.value)}
                    required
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
