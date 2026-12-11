import { useEffect, useState } from "react";
import {
    featureToPoints,
    pointsToFeature,
    validatePolygon
} from "../utils/geo";

export default function GeoJsonPanel({
    points,
    onPointsChange,
    closed,
    onClosedChange
}) {
    const [text, setText] = useState("");
    const [error, setError] = useState("");
    const [copied, setCopied] = useState(false);

    // точки с карты -> текст GeoJSON
    useEffect(() => {
        setText(
            closed && points.length >= 3
                ? JSON.stringify(pointsToFeature(points), null, 2)
                : ""
        );
    }, [points, closed]);

    // ручное редактирование GeoJSON -> точки на карте
    function handleBlur() {
        if (!text.trim()) return;

        try {
            const parsed = featureToPoints(JSON.parse(text));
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

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // буфер обмена недоступен
        }
    }

    return (
        <details className="panel geojson-panel">
            <summary>
                <span>GeoJSON территории</span>
                <small>для опытных пользователей</small>
            </summary>

            <div className="geojson-body">
                <textarea
                    className="geojson-input"
                    value={text}
                    placeholder="Появится после того, как вы замкнёте полигон на карте. Можно вставить свой GeoJSON."
                    onChange={(e) => setText(e.target.value)}
                    onBlur={handleBlur}
                />

                {error && <p className="error-message">{error}</p>}

                <div className="geojson-actions">
                    <button
                        type="button"
                        className="secondary-button"
                        onClick={handleCopy}
                        disabled={!text}
                    >
                        {copied ? "Скопировано ✓" : "Копировать"}
                    </button>
                </div>
            </div>
        </details>
    );
}