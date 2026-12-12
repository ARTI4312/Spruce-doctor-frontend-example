import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import parseGeoraster from "georaster";
import proj4 from "proj4";

window.proj4 = proj4;

proj4.defs("EPSG:32634", "+proj=utm +zone=34 +datum=WGS84 +units=m +no_defs");
proj4.defs("EPSG:32635", "+proj=utm +zone=35 +datum=WGS84 +units=m +no_defs");
proj4.defs("EPSG:32636", "+proj=utm +zone=36 +datum=WGS84 +units=m +no_defs");

let paneCounter = 0;

function getProjString(projection) {
    if (!projection) return "EPSG:4326";
    if (typeof projection === "number") return `EPSG:${projection}`;
    return String(projection);
}

function buildOverlayDataUrl(georaster, colorFn) {
    const {
        width,
        height,
        xmin,
        ymax,
        pixelWidth,
        pixelHeight,
        values,
        noDataValue
    } = georaster;

    const srcProj = getProjString(georaster.projection);
    const dstProj = "EPSG:3857";

    if (srcProj === dstProj || srcProj === "EPSG:4326") {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        const imgData = ctx.createImageData(width, height);
        const data = imgData.data;
        const bandsCount = values.length;

        for (let row = 0; row < height; row++) {
            for (let col = 0; col < width; col++) {
                const pixelValues = new Array(bandsCount);
                let isNoData = true;

                for (let b = 0; b < bandsCount; b++) {
                    const v = values[b][row][col];
                    pixelValues[b] = v;
                    if (v !== null && v !== undefined && !Number.isNaN(v) && v !== noDataValue) {
                        isNoData = false;
                    }
                }

                const idx = (row * width + col) * 4;
                if (isNoData) {
                    data[idx + 3] = 0;
                    continue;
                }

                const color = colorFn ? colorFn(pixelValues) : null;
                if (!color) {
                    data[idx + 3] = 0;
                    continue;
                }

                const rgba = parseColorToRgba(color);
                data[idx] = rgba[0];
                data[idx + 1] = rgba[1];
                data[idx + 2] = rgba[2];
                data[idx + 3] = rgba[3];
            }
        }

        ctx.putImageData(imgData, 0, 0);

        const ymin = ymax - height * pixelHeight;
        const xmax = xmin + width * pixelWidth;

        let southWest;
        let northEast;
        if (srcProj === "EPSG:4326") {
            southWest = L.latLng(ymin, xmin);
            northEast = L.latLng(ymax, xmax);
        } else {
            const sw = proj4(dstProj, "EPSG:4326", [xmin, ymin]);
            const ne = proj4(dstProj, "EPSG:4326", [xmax, ymax]);
            southWest = L.latLng(sw[1], sw[0]);
            northEast = L.latLng(ne[1], ne[0]);
        }

        return {
            url: canvas.toDataURL("image/png"),
            bounds: L.latLngBounds(southWest, northEast)
        };
    }

    const ymin = ymax - height * pixelHeight;
    const xmax = xmin + width * pixelWidth;

    const cornersSrc = [
        [xmin, ymin],
        [xmax, ymin],
        [xmin, ymax],
        [xmax, ymax]
    ];

    const cornersMerc = cornersSrc.map(pt => proj4(srcProj, dstProj, pt));
    const mercXMin = Math.min(...cornersMerc.map(p => p[0]));
    const mercXMax = Math.max(...cornersMerc.map(p => p[0]));
    const mercYMin = Math.min(...cornersMerc.map(p => p[1]));
    const mercYMax = Math.max(...cornersMerc.map(p => p[1]));

    const scale = Math.min(1, 2048 / Math.max(width, height));
    const outW = Math.max(1, Math.round(width * scale));
    const outH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    const imgData = ctx.createImageData(outW, outH);
    const data = imgData.data;

    const mercStepX = (mercXMax - mercXMin) / outW;
    const mercStepY = (mercYMax - mercYMin) / outH;
    const bandsCount = values.length;
    const toSrc = proj4(dstProj, srcProj);

    for (let r = 0; r < outH; r++) {
        const my = mercYMax - (r + 0.5) * mercStepY;
        for (let c = 0; c < outW; c++) {
            const mx = mercXMin + (c + 0.5) * mercStepX;
            const [sx, sy] = toSrc.forward([mx, my]);

            const srcCol = Math.floor((sx - xmin) / pixelWidth);
            const srcRow = Math.floor((ymax - sy) / pixelHeight);

            const idx = (r * outW + c) * 4;

            if (srcCol < 0 || srcCol >= width || srcRow < 0 || srcRow >= height) {
                data[idx + 3] = 0;
                continue;
            }

            const pixelValues = new Array(bandsCount);
            let isNoData = true;

            for (let b = 0; b < bandsCount; b++) {
                const v = values[b][srcRow][srcCol];
                pixelValues[b] = v;
                if (v !== null && v !== undefined && !Number.isNaN(v) && v !== noDataValue) {
                    isNoData = false;
                }
            }

            if (isNoData) {
                data[idx + 3] = 0;
                continue;
            }

            const color = colorFn ? colorFn(pixelValues) : null;
            if (!color) {
                data[idx + 3] = 0;
                continue;
            }

            const rgba = parseColorToRgba(color);
            data[idx] = rgba[0];
            data[idx + 1] = rgba[1];
            data[idx + 2] = rgba[2];
            data[idx + 3] = rgba[3];
        }
    }

    ctx.putImageData(imgData, 0, 0);

    const sw4326 = proj4(dstProj, "EPSG:4326", [mercXMin, mercYMin]);
    const ne4326 = proj4(dstProj, "EPSG:4326", [mercXMax, mercYMax]);

    return {
        url: canvas.toDataURL("image/png"),
        bounds: L.latLngBounds(
            L.latLng(sw4326[1], sw4326[0]),
            L.latLng(ne4326[1], ne4326[0])
        )
    };
}

const colorCache = new Map();

function parseColorToRgba(color) {
    if (colorCache.has(color)) {
        return colorCache.get(color);
    }

    let res = [0, 0, 0, 255];

    if (color.startsWith("#")) {
        const hex = color.slice(1);
        if (hex.length === 3) {
            res = [
                parseInt(hex[0] + hex[0], 16),
                parseInt(hex[1] + hex[1], 16),
                parseInt(hex[2] + hex[2], 16),
                255
            ];
        } else if (hex.length === 6 || hex.length === 8) {
            res = [
                parseInt(hex.slice(0, 2), 16),
                parseInt(hex.slice(2, 4), 16),
                parseInt(hex.slice(4, 6), 16),
                hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 255
            ];
        }
    } else if (color.startsWith("rgb")) {
        const nums = color.match(/[\d.]+/g);
        if (nums && nums.length >= 3) {
            res = [
                Number(nums[0]),
                Number(nums[1]),
                Number(nums[2]),
                nums[3] !== undefined ? Math.round(Number(nums[3]) * 255) : 255
            ];
        }
    }

    colorCache.set(color, res);
    return res;
}

export default function RasterLayer({
    buffer,
    opacity = 1,
    zIndex = 1,
    fitKey,
    fittedKeyRef,
    pixelValuesToColorFn
}) {
    const map = useMap();
    const overlayRef = useRef(null);
    const georasterRef = useRef(null);

    const opacityRef = useRef(opacity);
    opacityRef.current = opacity;

    const colorFnRef = useRef(pixelValuesToColorFn);
    colorFnRef.current = pixelValuesToColorFn;

    useEffect(() => {
        if (!buffer) {
            return;
        }

        let cancelled = false;
        let createdOverlay = null;

        paneCounter += 1;
        const paneName = `raster-pane-${paneCounter}`;
        const pane = map.createPane(paneName);
        pane.style.zIndex = String(400 + zIndex);

        const initLayer = async () => {
            try {
                const georaster = await parseGeoraster(buffer.slice(0));
                if (cancelled) return;

                georasterRef.current = georaster;

                const { url, bounds } = buildOverlayDataUrl(
                    georaster,
                    colorFnRef.current
                );

                if (cancelled) return;

                createdOverlay = L.imageOverlay(url, bounds, {
                    opacity: opacityRef.current,
                    pane: paneName,
                    interactive: false,
                    className: "raster-crisp-overlay"
                });

                createdOverlay.addTo(map);
                overlayRef.current = createdOverlay;

                if (!fittedKeyRef || fittedKeyRef.current !== fitKey) {
                    map.fitBounds(bounds, { padding: [24, 24] });
                    if (fittedKeyRef) {
                        fittedKeyRef.current = fitKey;
                    }
                }
            } catch (error) {
                if (!cancelled) {
                    console.error("Не удалось отобразить GeoTIFF:", error);
                }
            }
        };

        initLayer();

        return () => {
            cancelled = true;

            if (createdOverlay && map.hasLayer(createdOverlay)) {
                map.removeLayer(createdOverlay);
            }

            if (overlayRef.current === createdOverlay) {
                overlayRef.current = null;
            }

            georasterRef.current = null;

            const existingPane = map.getPane(paneName);
            if (existingPane) {
                existingPane.remove();
            }

            if (map._panes) {
                delete map._panes[paneName];
            }
        };
    }, [buffer, map, zIndex, fitKey, fittedKeyRef]);

    useEffect(() => {
        if (!overlayRef.current || !georasterRef.current) return;

        try {
            const { url } = buildOverlayDataUrl(
                georasterRef.current,
                pixelValuesToColorFn
            );
            overlayRef.current.setUrl(url);
        } catch (error) {
            console.error("Ошибка перерисовки растра:", error);
        }
    }, [pixelValuesToColorFn]);

    useEffect(() => {
        if (overlayRef.current) {
            overlayRef.current.setOpacity(opacity);
        }
    }, [opacity]);

    return null;
}