export default function LayerPanel({
                                       layers,
                                       hasAnyLayer,
                                       opacity,
                                       setOpacity
                                   }) {
    return (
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
                                    type="radio"
                                    name="map-layer"
                                    checked={layers.activeLayer === "image"}
                                    onChange={() =>
                                        layers.setActiveLayer("image")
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
                                    type="radio"
                                    name="map-layer"
                                    checked={layers.activeLayer === "index"}
                                    onChange={() => {
                                        console.log("[LayerPanel] Выбран слой index");
                                        layers.setActiveLayer("index");
                                    }}
                                />
                                Индекс
                            </label>

                            <select
                                value={layers.selectedIndex ?? ""}
                                onChange={event =>
                                    layers.setSelectedIndex(event.target.value)
                                }
                                disabled={layers.activeLayer !== "index"}
                            >
                                {layers.indexNames.map(name => (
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
                                    type="radio"
                                    name="map-layer"
                                    checked={layers.activeLayer === "traffic"}
                                    onChange={() => {
                                        console.log("[LayerPanel] Выбран слой traffic");
                                        layers.setActiveLayer("traffic");
                                    }}
                                />
                                Светофор
                            </label>
                        </div>
                    )}

                    {layers.activeLayer !== "image" && (
                        <div className="layer-slider">
                            <span>
                                Прозрачность слоя:{" "}
                                {Math.round(opacity * 100)}%
                            </span>

                            <input
                                type="range"
                                min="0.1"
                                max="1"
                                step="0.05"
                                value={opacity}
                                onChange={event =>
                                    setOpacity(Number(event.target.value))
                                }
                            />
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}