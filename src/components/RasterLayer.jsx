import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import parseGeoraster from "georaster";
import GeoRasterLayer from "georaster-layer-for-leaflet";
import proj4 from "proj4";

import { getColor } from "../utils/colorScale";

// georaster-layer-for-leaflet ищет proj4 в window (нужно для UTM и т.п.)
window.proj4 = proj4;

function isValid(value, noData) {
    return Number.isFinite(value) && value !== noData;
}

// Диапазон растяжки: 2–98 перцентили по валидным пикселям
function computeRange(georaster) {
    const fallback = {
        min: georaster.mins?.[0] ?? 0,
        max: georaster.maxs?.[0] ?? 1
    };

    const band = georaster.values?.[0];
    if (!band?.length) return fallback;

    const noData = georaster.noDataValue;
    const rows = band.length;
    const cols = band[0].length;
    const step = Math.max(1, Math.floor(Math.sqrt((rows * cols) / 200000)));

    const samples = [];

    for (let r = 0; r < rows; r += step) {
        for (let c = 0; c < cols; c += step) {
            const v = band[r][c];
            if (isValid(v, noData)) samples.push(v);
        }
    }

    if (!samples.length) return fallback;

    samples.sort((a, b) => a - b);

    const min = samples[Math.floor(0.02 * (samples.length - 1))];
    const max = samples[Math.floor(0.98 * (samples.length - 1))];

    return max > min ? { min, max } : fallback;
}

export default function RasterLayer({
    buffer,
    opacity = 0.75,
    onStats,
    fitKey,
    fittedKeyRef
}){
    const map = useMap();

    const layerRef = useRef(null);
    const opacityRef = useRef(opacity);
    const onStatsRef = useRef(onStats);

    opacityRef.current = opacity;
    onStatsRef.current = onStats;

    useEffect(() => {
        if (!buffer) return;

        let cancelled = false;

        parseGeoraster(buffer.slice(0))
            .then((georaster) => {
                if (cancelled) return;

                const { min, max } = computeRange(georaster);
                const noData = georaster.noDataValue;

                const layer = new GeoRasterLayer({
                    georaster,
                    opacity: opacityRef.current,
                    resolution: 256,
                    pixelValuesToColorFn: ([value]) => {
                        if (!isValid(value, noData)) {
                            return null; // прозрачный пиксель
                        }

                        return getColor((value - min) / (max - min));
                    }
                });

                layer.addTo(map);
                layerRef.current = layer;

                const bounds = layer.getBounds();

                // наводим карту на область анализа один раз для каждого анализа
                if (!fittedKeyRef || fittedKeyRef.current !== fitKey) {
                    map.fitBounds(bounds, { padding: [24, 24] });

                    if (fittedKeyRef) fittedKeyRef.current = fitKey;
                }

                onStatsRef.current?.({ min, max });
            })
            .catch((err) => {
                console.error("Не удалось отрисовать GeoTIFF:", err);
            });

        return () => {
            cancelled = true;

            if (layerRef.current) {
                map.removeLayer(layerRef.current);
                layerRef.current = null;
            }

            onStatsRef.current?.(null);
        };
    }, [buffer, map]);

    // прозрачность меняем без пересоздания слоя
    useEffect(() => {
        layerRef.current?.setOpacity(opacity);
    }, [opacity]);

    return null;
}