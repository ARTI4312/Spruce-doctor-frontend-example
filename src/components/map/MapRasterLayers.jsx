import RasterLayer from "../RasterLayer";

// классы светофора: 1 - плохо, 2 - средне, 3 - хорошо
// (поправьте соответствие под свои данные)
const TRAFFIC_COLORS = {
    1: "#d73027",
    2: "#fee08b",
    3: "#1a9850"
};

function trafficColor(values) {
    return TRAFFIC_COLORS[values[0]] ?? null;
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

    // уникальный key => React полностью размонтирует старый RasterLayer
    // при смене слоя или выбранного индекса
    const layerKey =
        activeLayer === "index"
            ? `index:${selectedIndex}`
            : activeLayer;

    return (
        <RasterLayer
            key={layerKey}
            buffer={selectedBuffer}
            opacity={opacity}
            pixelValuesToColorFn={
                activeLayer === "traffic" ? trafficColor : undefined
            }
            zIndex={1}
            {...fitProps}
        />
    );
}