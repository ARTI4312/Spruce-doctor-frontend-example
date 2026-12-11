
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

        parseGeoraster(buffer.slice(0))
            .then(georaster => {
                if (cancelled) return;

                console.log("Информация о GeoTIFF:", {
                    numberOfRasters: georaster.numberOfRasters,
                    mins: georaster.mins,
                    maxs: georaster.maxs,
                    noDataValue: georaster.noDataValue
                });

                const layer = new GeoRasterLayer({
                    georaster,
                    opacity: opacityRef.current,
                    zIndex,
                    resolution: 256
                });

                layer.addTo(map);
                layerRef.current = layer;

                if (!fittedKeyRef || fittedKeyRef.current !== fitKey) {
                    map.fitBounds(layer.getBounds(), { padding: [24, 24] });

                    if (fittedKeyRef) {
                        fittedKeyRef.current = fitKey;
                    }
                }
            })
            .catch((err) => {
                console.error("Не удалось отобразить GeoTIFF:", err);
            });

        return () => {
            cancelled = true;

            if (layerRef.current) {
                map.removeLayer(layerRef.current);
                layerRef.current = null;
            }
        };
    }, [buffer, map]);

    useEffect(() => {
        layerRef.current?.setOpacity(opacity);
    }, [opacity]);

    return null;
}
