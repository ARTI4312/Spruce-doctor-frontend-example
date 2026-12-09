import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import parseGeoraster from "georaster";
import GeoRasterLayer from "georaster-layer-for-leaflet";
import proj4 from "proj4";

import { getGray } from "../utils/colorScale";
import { TRAFFIC_COLORS } from "../config/layers";

// georaster-layer-for-leaflet ищет proj4 в window (нужно для UTM и т.п.)
window.proj4 = proj4;

const clamp01 = (t) => Math.min(1, Math.max(0, t));

function isValid(value, noData) {
    return Number.isFinite(value) && value !== noData;
}

// Диапазон растяжки: 2–98 перцентили по валидным пикселям указанных каналов
function computeRange(georaster, bands) {
    const noData = georaster.noDataValue;
    const fallback = {
        min: Math.min(...bands.map((b) => georaster.mins?.[b] ?? 0)),
        max: Math.max(...bands.map((b) => georaster.maxs?.[b] ?? 1))
    };

    const samples = [];

    for (const b of bands) {
        const band = georaster.values?.[b];
        if (!band?.length) continue;

        const rows = band.length;
        const cols = band[0].length;
        const step = Math.max(
            1,
            Math.floor(Math.sqrt((rows * cols) / 100000))
        );

        for (let r = 0; r < rows; r += step) {
            for (let c = 0; c < cols; c += step) {
                const v = band[r][c];
                if (isValid(v, noData)) samples.push(v);
            }
        }
    }

    if (!samples.length) return fallback;

    samples.sort((a, b) => a - b);

    const min = samples[Math.floor(0.02 * (samples.length - 1))];
    const max = samples[Math.floor(0.98 * (samples.length - 1))];

    return max > min ? { min, max } : fallback;
}

function buildColorFn(georaster, mode, onStats) {
    const noData = georaster.noDataValue;

    if (mode === "traffic") {
        const base = Math.round(georaster.mins?.[0] ?? 0);

        return ([value]) => {
            if (!isValid(value, noData)) return null;

            const cls = Math.min(
                TRAFFIC_COLORS.length - 1,
                Math.max(0, Math.round(value) - base)
            );

            return TRAFFIC_COLORS[cls];
        };
    }

    if (mode === "rgb" && georaster.numberOfRasters >= 3) {
        const { min, max } = computeRange(georaster, [0, 1, 2]);
        const scale = (v) => Math.round(255 * clamp01((v - min) / (max - min)));

        return ([r, g, b]) => {
            if (![r, g, b].every((v) => isValid(v, noData))) return null;
            if (r === 0 && g === 0 && b === 0) return null; // чёрные края

            return `rgb(${scale(r)},${scale(g)},${scale(b)})`;
        };
    }

    // ч/б индекс
    const { min, max } = computeRange(georaster, [0]);

    onStats?.({ min, max });

    return ([value]) => {
        if (!isValid(value, noData)) return null;

        return getGray((value - min) / (max - min));
    };
}

export default function RasterLayer({
    buffer,
    mode = "gray",
    opacity = 1,
    zIndex = 1,
    onStats,
    fitKey,
    fittedKeyRef
}) {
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

                const layer = new GeoRasterLayer({
                    georaster,
                    opacity: opacityRef.current,
                    zIndex,
                    resolution: 256,
                    pixelValuesToColorFn: buildColorFn(
                        georaster,
                        mode,
                        (s) => onStatsRef.current?.(s)
                    )
                });

                layer.addTo(map);
                layerRef.current = layer;

                // наводим карту на область один раз для каждого анализа
                if (!fittedKeyRef || fittedKeyRef.current !== fitKey) {
                    map.fitBounds(layer.getBounds(), { padding: [24, 24] });

                    if (fittedKeyRef) fittedKeyRef.current = fitKey;
                }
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
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [buffer, mode, map]);

    useEffect(() => {
        layerRef.current?.setOpacity(opacity);
    }, [opacity]);

    return null;
}