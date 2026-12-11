
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import parseGeoraster from "georaster";
import GeoRasterLayer from "georaster-layer-for-leaflet";
import proj4 from "proj4";

window.proj4 = proj4;

export default function RasterLayer({
                                        buffer,
                                        opacity = 1,
                                        zIndex = 1,
                                        fitKey,
                                        fittedKeyRef
                                    }) {
    const map = useMap();

    const layerRef = useRef(null);
    const opacityRef = useRef(opacity);

    opacityRef.current = opacity;

    useEffect(() => {
        if (!buffer) return;

        let cancelled = false;
        let createdLayer = null;

        parseGeoraster(buffer.slice(0))
            .then(georaster => {
                console.log("[GEORASTER DEBUG]", {
                    width: georaster.width,
                    height: georaster.height,
                    projection: georaster.projection,
                    xmin: georaster.xmin,
                    xmax: georaster.xmax,
                    ymin: georaster.ymin,
                    ymax: georaster.ymax,
                    pixelWidth: georaster.pixelWidth,
                    pixelHeight: georaster.pixelHeight,
                    noDataValue: georaster.noDataValue,
                    mins: georaster.mins,
                    maxs: georaster.maxs,
                    numberOfRasters: georaster.numberOfRasters
                });

                if (cancelled) return;

                const noDataValue = georaster.noDataValue;

                // Делаем NoData прозрачным, сохраняя остальные значения.
                if (noDataValue !== null && noDataValue !== undefined) {
                    georaster.values = georaster.values.map(band =>
                        band.map(row =>
                            Array.from(row, value =>
                                value === noDataValue ? null : value
                            )
                        )
                    );

                    georaster.noDataValue = null;
                }

                if (cancelled) return;

                createdLayer = new GeoRasterLayer({
                    georaster,
                    opacity: opacityRef.current,
                    zIndex,
                    resolution: 256
                });

                const beforeAdd = [];

                map.eachLayer(layer => {
                    if (layer instanceof GeoRasterLayer) {
                        beforeAdd.push(layer);
                    }
                });

                console.log("[BEFORE ADD]", {
                    count: beforeAdd.length,
                    layers: beforeAdd
                });

                createdLayer.addTo(map);

                setTimeout(() => {
                    const containers = map.getContainer()
                        .querySelectorAll(".leaflet-layer");

                    const details = Array.from(containers).map((container, index) => {
                        const containerStyle = getComputedStyle(container);

                        return {
                            index,
                            className: container.className,
                            pane: container.parentElement?.className,
                            containerOpacity: containerStyle.opacity,
                            containerDisplay: containerStyle.display,

                            canvases: Array.from(
                                container.querySelectorAll("canvas")
                            ).map((canvas, canvasIndex) => {
                                const style = getComputedStyle(canvas);
                                const rect = canvas.getBoundingClientRect();

                                return {
                                    canvasIndex,
                                    width: canvas.width,
                                    height: canvas.height,
                                    cssWidth: style.width,
                                    cssHeight: style.height,
                                    opacity: style.opacity,
                                    display: style.display,
                                    visibility: style.visibility,
                                    left: Math.round(rect.left),
                                    top: Math.round(rect.top),
                                    right: Math.round(rect.right),
                                    bottom: Math.round(rect.bottom)
                                };
                            })
                        };
                    });

                    console.log(
                        "[RASTER CANVAS DETAILS]",
                        JSON.stringify(details, null, 2)
                    );
                }, 1000);
                const afterAdd = [];

                map.eachLayer(layer => {
                    if (layer instanceof GeoRasterLayer) {
                        afterAdd.push(layer);
                    }
                });

                console.log("[AFTER ADD]", {
                    count: afterAdd.length,
                    layers: afterAdd
                });

                layerRef.current = createdLayer;

                const rasterLayers = [];

                map.eachLayer(layer => {
                    if (layer instanceof GeoRasterLayer) {
                        rasterLayers.push(layer);
                    }
                });

                console.log("RASTER ADDED", {
                    currentLayer: createdLayer,
                    totalRasterLayers: rasterLayers.length,
                    rasterLayers
                });

                if (!fittedKeyRef || fittedKeyRef.current !== fitKey) {
                    map.fitBounds(createdLayer.getBounds(), {
                        padding: [24, 24]
                    });

                    if (fittedKeyRef) {
                        fittedKeyRef.current = fitKey;
                    }
                }
            })
            .catch(error => {
                if (!cancelled) {
                    console.error(
                        "Не удалось отобразить GeoTIFF:",
                        error
                    );
                }
            });

        return () => {
            cancelled = true;

            if (createdLayer && map.hasLayer(createdLayer)) {
                map.removeLayer(createdLayer);

                console.log("[LEAFLET DOM AFTER REMOVE]", {
                    layerContainers: map.getContainer()
                        .querySelectorAll(".leaflet-layer").length,
                    canvases: map.getContainer().querySelectorAll(
                        ".leaflet-layer canvas"
                    ).length
                });
            }

            if (layerRef.current === createdLayer) {
                layerRef.current = null;
            }
        };
    }, [buffer, map]);

    useEffect(() => {
        layerRef.current?.setOpacity(opacity);
    }, [opacity]);

    return null;
}
