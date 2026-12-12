import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";

import parseGeoraster from "georaster";
import GeoRasterLayer from "georaster-layer-for-leaflet";
import proj4 from "proj4";

window.proj4 = proj4;

let paneCounter = 0;

export default function RasterLayer({
                                        buffer,
                                        opacity = 1,
                                        zIndex = 1,
                                        fitKey,
                                        fittedKeyRef
                                    }) {
    const map = useMap();

    const layerRef = useRef(null);

    // актуальная прозрачность без перезапуска основного эффекта
    const opacityRef = useRef(opacity);
    opacityRef.current = opacity;

    useEffect(() => {
        if (!buffer) {
            return;
        }

        let cancelled = false;
        let createdLayer = null;

        // отдельный pane для каждого экземпляра слоя,
        // чтобы тайлы разных слоёв никогда не смешивались
        paneCounter += 1;
        const paneName = `raster-pane-${paneCounter}`;
        const pane = map.createPane(paneName);
        pane.style.zIndex = String(400 + zIndex);

        const createLayer = async () => {
            try {
                const georaster = await parseGeoraster(
                    buffer.slice(0)
                );

                if (cancelled) {
                    return;
                }

                const noDataValue = georaster.noDataValue;

                if (
                    noDataValue !== null &&
                    noDataValue !== undefined
                ) {
                    georaster.values = georaster.values.map(band =>
                        band.map(row =>
                            Array.from(row, value =>
                                value === noDataValue ? null : value
                            )
                        )
                    );

                    georaster.noDataValue = null;
                }

                if (cancelled) {
                    return;
                }

                createdLayer = new GeoRasterLayer({
                    georaster,
                    opacity: opacityRef.current,
                    pane: paneName,
                    resolution: 512,
                    resampleMethod: "nearest",
                    updateWhenZooming: false,
                    keepBuffer: 0
                });

                createdLayer.addTo(map);

                layerRef.current = createdLayer;

                console.log("[RASTER ADDED]", {
                    fitKey,
                    leafletId: createdLayer._leaflet_id,
                    bounds: createdLayer.getBounds()
                });

                if (!fittedKeyRef || fittedKeyRef.current !== fitKey) {
                    map.fitBounds(createdLayer.getBounds(), {
                        padding: [24, 24]
                    });

                    if (fittedKeyRef) {
                        fittedKeyRef.current = fitKey;
                    }
                }

                logRasterLayers(map, "AFTER ADD");

            } catch (error) {
                if (!cancelled) {
                    console.error(
                        "Не удалось отобразить GeoTIFF:",
                        error
                    );
                }
            }
        };

        createLayer();

        return () => {
            cancelled = true;

            if (createdLayer) {
                createdLayer.off();

                if (map.hasLayer(createdLayer)) {
                    map.removeLayer(createdLayer);
                }
            }

            if (layerRef.current === createdLayer) {
                layerRef.current = null;
            }

            // удаляем pane целиком вместе со всеми оставшимися тайлами
            const existingPane = map.getPane(paneName);

            if (existingPane) {
                existingPane.remove();
            }

            if (map._panes) {
                delete map._panes[paneName];
            }

            logRasterLayers(map, "AFTER REMOVE");
        };

    }, [
        buffer,
        map,
        zIndex,
        fitKey,
        fittedKeyRef
    ]);

    useEffect(() => {
        if (layerRef.current) {
            layerRef.current.setOpacity(opacity);
        }
    }, [opacity]);

    return null;
}

function logRasterLayers(map, stage) {
    const layers = [];

    map.eachLayer(layer => {
        if (layer instanceof GeoRasterLayer) {
            layers.push(layer._leaflet_id);
        }
    });

    console.log(`[${stage}]`, {
        count: layers.length,
        layerIds: layers
    });
}
