import { useRef, useState } from "react";

import {
    MapContainer,
    Marker,
    Polygon,
    Polyline,
    TileLayer,
    useMapEvents
} from "react-leaflet";
import L from "leaflet";

import RasterLayer from "./RasterLayer";
import { validatePolygon } from "../utils/geo";
import { LEGEND_GRADIENT } from "../utils/colorScale";

const vertexIcon = L.divIcon({
    className: "vertex-icon",
    iconSize: [14, 14],
    iconAnchor: [7, 7]
});

const firstVertexIcon = L.divIcon({
    className: "vertex-icon vertex-first",
    iconSize: [20, 20],
    iconAnchor: [10, 10]
});

function ClickHandler({ enabled, onAdd }) {
    useMapEvents({
        click(event) {
            if (enabled) {
                onAdd([event.latlng.lat, event.latlng.lng]);
            }
        }
    });

    return null;
}

function formatValue(value) {
    return Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(2);
}

export default function AnalysisMap({
    analysisId,
    points,
    onPointsChange,
    closed,
    onClosedChange,
    raster,
    rasterLoading,
    indexNames,
    selectedIndex,
    onSelectIndex
}) {
    const [drawing, setDrawing] = useState(false);
    const [notice, setNotice] = useState("");
    const [stats, setStats] = useState(null);
    const [opacity, setOpacity] = useState(0.75);
    const fittedKeyRef = useRef(null);
    const canClose = !closed && points.length >= 3;
    const validation = closed ? validatePolygon(points) : null;
    const invalid = validation && !validation.valid;

    if (!analysisId) {
        fittedKeyRef.current = null;
    }

    function addPoint(point) {
        if (closed) return;

        setNotice("");
        onPointsChange([...points, point]);
    }

    function movePoint(index, latlng) {
        onPointsChange(
            points.map((p, i) =>
                i === index ? [latlng.lat, latlng.lng] : p
            )
        );
    }

    function closePolygon() {
        if (!canClose) return;

        const result = validatePolygon(points);

        if (!result.valid) {
            setNotice(result.error);
            return;
        }

        setNotice("");
        onClosedChange(true);
        setDrawing(false);
    }

    function undoPoint() {
        setNotice("");
        onPointsChange(points.slice(0, -1));
        onClosedChange(false);
    }

    function clearPoints() {
        setNotice("");
        onPointsChange([]);
        onClosedChange(false);
        setDrawing(false);
    }

    function handleVertexClick(index) {
        // клик по первой вершине замыкает полигон
        if (drawing && index === 0 && canClose) {
            closePolygon();
        }
    }

    return (
        <section className="panel">
            <div className="panel-heading">
                <h2>Карта территории</h2>

                <div className="map-toolbar">
                    <button
                        type="button"
                        className={drawing ? "" : "secondary-button"}
                        onClick={() => setDrawing((v) => !v)}
                        disabled={closed}
                    >
                        {drawing ? "Остановить" : "Рисовать"}
                    </button>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={closePolygon}
                        disabled={!canClose}
                    >
                        Замкнуть
                    </button>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={undoPoint}
                        disabled={!points.length}
                    >
                        Отменить точку
                    </button>

                    <button
                        type="button"
                        className="secondary-button"
                        onClick={clearPoints}
                        disabled={!points.length}
                    >
                        Очистить
                    </button>
                </div>
            </div>

            {drawing && (
                <p className="section-description">
                    Кликайте по карте, чтобы добавить вершины.{" "}
                    {points.length < 3
                        ? `Нужно минимум 3 точки (сейчас ${points.length}).`
                        : "Кликните по первой точке или нажмите «Замкнуть»."}
                </p>
            )}

            {closed && !invalid && (
                <p className="section-description">
                    Полигон замкнут. Вершины можно перетаскивать.
                </p>
            )}

            {(notice || invalid) && (
                <p className="error-message">
                    {notice || validation.error}
                </p>
            )}

            {indexNames.length > 0 && (
                <div className="raster-controls">
                    <label htmlFor="rasterIndex">Индекс на карте:</label>

                    <select
                        id="rasterIndex"
                        value={selectedIndex ?? ""}
                        onChange={(e) => onSelectIndex(e.target.value)}
                    >
                        {indexNames.map((name) => (
                            <option key={name} value={name}>
                                {name}
                            </option>
                        ))}
                    </select>

                    <label htmlFor="rasterOpacity">Прозрачность:</label>
                    <input
                        id="rasterOpacity"
                        className="opacity-slider"
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        value={opacity}
                        onChange={(e) => setOpacity(Number(e.target.value))}
                    />

                    {rasterLoading && <span>Загрузка слоя...</span>}

                    {stats && (
                        <div className="legend">
                            <span>{formatValue(stats.min)}</span>
                            <div
                                className="legend-bar"
                                style={{ background: LEGEND_GRADIENT }}
                            />
                            <span>{formatValue(stats.max)}</span>
                        </div>
                    )}
                </div>
            )}

            <div className={`map-container ${drawing ? "drawing" : ""}`}>
                <MapContainer
                    center={[53.9, 27.5667]}
                    zoom={7}
                    scrollWheelZoom
                    className="analysis-map"
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <ClickHandler enabled={drawing && !closed} onAdd={addPoint} />

                    {closed ? (
                        <Polygon
                            positions={points}
                            pathOptions={{
                                color: invalid ? "#b42318" : "#286b45",
                                fillOpacity: 0.12
                            }}
                        />
                    ) : (
                        <>
                            {points.length >= 2 && (
                                <Polyline
                                    positions={points}
                                    pathOptions={{ color: "#286b45" }}
                                />
                            )}

                            {/* пунктир-подсказка: куда замкнётся полигон */}
                            {points.length >= 3 && (
                                <Polyline
                                    positions={[
                                        points[points.length - 1],
                                        points[0]
                                    ]}
                                    pathOptions={{
                                        color: "#286b45",
                                        dashArray: "6 8",
                                        opacity: 0.6
                                    }}
                                />
                            )}
                        </>
                    )}

                    {points.map((point, index) => (
                        <Marker
                            key={index}
                            position={point}
                            icon={
                                index === 0 && canClose
                                    ? firstVertexIcon
                                    : vertexIcon
                            }
                            draggable
                            eventHandlers={{
                                click: () => handleVertexClick(index),
                                dragend: (e) =>
                                    movePoint(index, e.target.getLatLng())
                            }}
                        />
                    ))}

                    {raster && (
                        <RasterLayer
                            buffer={raster}
                            opacity={opacity}
                            onStats={setStats}
                            fitKey={analysisId}
                            fittedKeyRef={fittedKeyRef}
                        />
                    )}
                </MapContainer>
            </div>
        </section>
    );
}