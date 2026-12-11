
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

                createdLayer.addTo(map);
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
                layerRef.current = createdLayer;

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

                console.log("[AFTER REMOVE]", {
                    hasOldLayer: map.hasLayer(createdLayer),
                    rasterLayersCount: (() => {
                        let count = 0;
                        map.eachLayer(layer => {
                            if (layer instanceof GeoRasterLayer) count++;
                        });
                        return count;
                    })()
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
