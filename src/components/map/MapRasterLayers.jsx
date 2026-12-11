
import RasterLayer from "../RasterLayer";

export default function MapRasterLayers({ layers, opacity, fitProps }) {
    const { activeLayer, buffers, selectedIndex } = layers;

    const selectedBuffer =
        activeLayer === "image"
            ? buffers.image
            : activeLayer === "index"
                ? buffers.index
                : activeLayer === "traffic"
                    ? buffers.traffic
                    : null;

    console.log("[MapRasterLayers DEBUG]", {
        activeLayer,
        selectedIndex,
        imageBytes: buffers.image?.byteLength,
        indexBytes: buffers.index?.byteLength,
        trafficBytes: buffers.traffic?.byteLength,
        selectedBytes: selectedBuffer?.byteLength,
        selectedIsTraffic: selectedBuffer === buffers.traffic,
        selectedIsIndex: selectedBuffer === buffers.index
    });

    if (!selectedBuffer) {
        return null;
    }

    return (
        <RasterLayer
            key={
                activeLayer === "index"
                    ? `${activeLayer}-${selectedIndex}`
                    : activeLayer
            }
            buffer={selectedBuffer}
            opacity={activeLayer === "image" ? 1 : opacity}
            zIndex={1}
            {...fitProps}
        />
    );
}
