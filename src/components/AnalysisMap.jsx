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
import GeoJsonPanel from "./GeoJsonPanel";
import { validatePolygon } from "../utils/geo";
import { LEGEND_GRADIENT } from "../utils/colorScale";
import { TRAFFIC_COLORS, TRAFFIC_LABELS } from "../config/layers";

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
    layers
}) {
    const [drawing, setDrawing] = useState(false);
    const [notice, setNotice] = useState("");
    const [stats, setStats] = useState(null);
    const [opacity, setOpacity] = useState(0.75);

    const fittedKeyRef = useRef(null);

    if (!analysisId) {
        fittedKeyRef.current = null;
    }

    const canClose = !closed && points.length >= 3;

    const validation = closed ? validatePolygon(points) : null;
    const invalid = validation && !validation.valid;

    const hasAnyLayer =
        layers.hasImage || layers.indexNames.length > 0 || layers.hasTraffic;

    const showIndexLegend = layers.show.index && stats;
    const showTrafficLegend = layers.show.traffic && layers.hasTraffic;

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
        if (drawing && index === 0 && canClose) {
            closePolygon();
        }
    }

    // текст и тон сводки в боковой панели
    let summary;

    if (notice) {
        summary = { tone: "error", text: notice };
    } else if (closed && invalid) {
        summary = { tone: "error", text: validation.error };
    } else if (closed) {
        summary = {
            tone: "ok",
            text: `Область выбрана: ${points.length} вершин, ≈ ${validation.areaKm2.toFixed(1)} км². Вершины можно перетаскивать.`
        };
    } else if (points.length > 0) {
        summary = {
            tone: "info",
            text:
                points.length < 3
                    ? `Поставлено точек: ${points.length}. Нужно минимум 3.`
                    : `Точек: ${points.length}. Кликните по первой точке или нажмите «Замкнуть».`
        };
    } else {
        summary = {
            tone: "info",
            text: "Нажмите «Рисовать» и кликайте по карте, чтобы отметить территорию."
        };
    }

    const fitProps = { fitKey: analysisId, fittedKeyRef };

    return (
        <section className="workspace">
            <div className="workspace-main">
                <div className={`map-card ${drawing ? "drawing" : ""}`}>
                    <MapContainer
                        center={[53.9, 27.5667]}
                        zoom={7}
                        scrollWheelZoom
                        className="analysis-map"
                    >
                        <TileLayer
                            className="osm-tiles"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        <ClickHandler
                            enabled={drawing && !closed}
                            onAdd={addPoint}
                        />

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

                        {/* порядок снизу вверх: снимок → индекс → светофор */}
                        {layers.show.image && layers.buffers.image && (
                            <RasterLayer
                                buffer={layers.buffers.image}
                                mode="rgb"
                                opacity={1}
                                zIndex={1}
                                {...fitProps}
                            />
                        )}

                        {layers.show.index && layers.buffers.index && (
                            <RasterLayer
                                key={layers.selectedIndex}
                                buffer={layers.buffers.index}
                                mode="gray"
                                opacity={opacity}
                                zIndex={2}
                                onStats={setStats}
                                {...fitProps}
                            />
                        )}

                        {layers.show.traffic && layers.buffers.traffic && (
                            <RasterLayer
                                buffer={layers.buffers.traffic}
                                mode="traffic"
                                opacity={opacity}
                                zIndex={3}
                                {...fitProps}
                            />
                        )}
                    </MapContainer>

                    {/* плашки поверх карты */}
                    {drawing && (
                        <div className="map-overlay map-hint">
                            ✎ Режим рисования · точек: {points.length}
                        </div>
                    )}

                    {layers.loading && (
                        <div className="map-overlay map-badge">
                            Загрузка слоя…
                        </div>
                    )}

                    {(showIndexLegend || showTrafficLegend) && (
                        <div className="map-overlay map-legend">
                            {showIndexLegend && (
                                <div className="legend-block">
                                    <strong>{layers.selectedIndex}</strong>

                                    <div className="legend">
                                        <span>{formatValue(stats.min)}</span>
                                        <div
                                            className="legend-bar"
                                            style={{
                                                background: LEGEND_GRADIENT
                                            }}
                                        />
                                        <span>{formatValue(stats.max)}</span>
                                    </div>
                                </div>
                            )}

                            {showTrafficLegend && (
                                <div className="legend-block">
                                    <strong>Светофор</strong>

                                    <div className="traffic-legend">
                                        {TRAFFIC_COLORS.map((color, i) => (
                                            <span key={color}>
                                                <i style={{ background: color }} />
                                                {TRAFFIC_LABELS[i]}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <GeoJsonPanel
                    points={points}
                    onPointsChange={onPointsChange}
                    closed={closed}
                    onClosedChange={onClosedChange}
                />
            </div>

            <aside className="workspace-side">
                <section className="panel tool-panel">
                    <h2 className="tool-title">
                        <span className="step">1</span>
                        Область анализа
                    </h2>

                    <div className="tool-buttons">
                        <button
                            type="button"
                            className={`tool-btn ${drawing ? "active" : "primary"}`}
                            onClick={() => setDrawing((v) => !v)}
                            disabled={closed}
                        >
                            <span className="tool-icon">✎</span>
                            {drawing ? "Остановить рисование" : "Рисовать"}
                        </button>

                        <button
                            type="button"
                            className="tool-btn"
                            onClick={closePolygon}
                            disabled={!canClose}
                        >
                            <span className="tool-icon">✓</span>
                            Замкнуть
                        </button>

                        <button
                            type="button"
                            className="tool-btn"
                            onClick={undoPoint}
                            disabled={!points.length}
                        >
                            <span className="tool-icon">↶</span>
                            Отменить точку
                        </button>

                        <button
                            type="button"
                            className="tool-btn danger"
                            onClick={clearPoints}
                            disabled={!points.length}
                        >
                            <span className="tool-icon">✕</span>
                            Очистить
                        </button>
                    </div>

                    <div className={`area-summary ${summary.tone}`}>
                        {summary.text}
                    </div>
                </section>

                <section className="panel tool-panel">
                    <h2 className="tool-title">
                        <span className="step">2</span>
                        Слои карты
                    </h2>

                    {!hasAnyLayer ? (
                        <p className="section-description">
                            Слои появятся после завершения анализа.
                        </p>
                    ) : (
                        <div className="layer-list">
                            {layers.hasImage && (
                                <div className="layer-item">
                                    <label className="check">
                                        <input
                                            type="checkbox"
                                            checked={layers.show.image}
                                            onChange={() =>
                                                layers.toggle("image")
                                            }
                                        />
                                        Итоговый снимок
                                    </label>
                                </div>
                            )}

                            {layers.indexNames.length > 0 && (
                                <div className="layer-item">
                                    <label className="check">
                                        <input
                                            type="checkbox"
                                            checked={layers.show.index}
                                            onChange={() =>
                                                layers.toggle("index")
                                            }
                                        />
                                        Индекс
                                    </label>

                                    <select
                                        value={layers.selectedIndex ?? ""}
                                        onChange={(e) =>
                                            layers.setSelectedIndex(
                                                e.target.value
                                            )
                                        }
                                        disabled={!layers.show.index}
                                    >
                                        {layers.indexNames.map((name) => (
                                            <option key={name} value={name}>
                                                {name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {layers.hasTraffic && (
                                <div className="layer-item">
                                    <label className="check">
                                        <input
                                            type="checkbox"
                                            checked={layers.show.traffic}
                                            onChange={() =>
                                                layers.toggle("traffic")
                                            }
                                        />
                                        Светофор
                                    </label>
                                </div>
                            )}

                            <div className="layer-slider">
                                <span>
                                    Прозрачность индекса и светофора:{" "}
                                    {Math.round(opacity * 100)}%
                                </span>

                                <input
                                    type="range"
                                    min="0.1"
                                    max="1"
                                    step="0.05"
                                    value={opacity}
                                    onChange={(e) =>
                                        setOpacity(Number(e.target.value))
                                    }
                                />
                            </div>
                        </div>
                    )}
                </section>
            </aside>
        </section>
    );
}