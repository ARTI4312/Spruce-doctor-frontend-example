import RasterLayer from "../RasterLayer";

export default function MapRasterLayers({ layers, opacity, fitProps }) {
    const { activeLayer, buffers, selectedIndex } = layers;

    const selectedBuffer = buffers[activeLayer];

    if (!selectedBuffer) return null;

    // уникальный key => React полностью размонтирует старый RasterLayer
    const layerKey =
        activeLayer === "index"
            ? `index:${selectedIndex}`
            : activeLayer;

    return (
        <RasterLayer
            key={layerKey}
            buffer={selectedBuffer}
            opacity={opacity}
            zIndex={1}
            {...fitProps}
        />
    );
}