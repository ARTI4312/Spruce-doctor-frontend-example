import RasterLayer from "../RasterLayer";

// классы светофора: 1 - плохо, 2 - средне, 3 - хорошо
const TRAFFIC_COLORS = {
    1: "#d73027",
    2: "#fee08b",
    3: "#1a9850"
};

const INDEX_RANGES = {
    NDVI: [-1, 1]
};

function trafficColor(values) {
    return TRAFFIC_COLORS[values[0]] ?? null;
}

function makeGrayColor(min, max) {
    return (values) => {
        const v = values[0];
        if (v == null || Number.isNaN(v)) return null;
        const t = Math.min(1, Math.max(0, (v - min) / (max - min)));
        const g = Math.round(t * 255);
        return `rgb(${g},${g},${g})`;
    };
}

export default function MapRasterLayers({
    layers,
    opacity,
    fitProps
 }) {
    const { activeLayer, buffers, selectedIndex } = layers;

    const selectedBuffer = buffers[activeLayer];

    if (!selectedBuffer) {
        return null;
    }

    const layerKey =
        activeLayer === "index"
            ? `index:${selectedIndex}`
            : activeLayer;

    let colorFn;
    if (activeLayer === "traffic") {
        colorFn = trafficColor;
    } else if (activeLayer === "index") {
        const [min, max] = INDEX_RANGES[selectedIndex] ?? [-1, 1];
        colorFn = makeGrayColor(min, max);
    }

    return (
        <RasterLayer
            key={layerKey}
            buffer={selectedBuffer}
            opacity={opacity}
            pixelValuesToColorFn={colorFn}
            zIndex={1}
            {...fitProps}
        />
    );
}