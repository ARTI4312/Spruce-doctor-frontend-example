
import RasterLayer from "../RasterLayer";

export default function MapRasterLayers({ layers, opacity, fitProps }) {
    let activeBuffer = null;
    let activeOpacity = opacity;
    let activeKey = null;

    if (layers.activeLayer === "image") {
        activeBuffer = layers.buffers.image;
        activeOpacity = 1;
        activeKey = "image";
    } else if (layers.activeLayer === "index") {
        activeBuffer = layers.buffers.index;
        activeKey = `index-${layers.selectedIndex}`;
    } else if (layers.activeLayer === "traffic") {
        activeBuffer = layers.buffers.traffic;
        activeKey = "traffic";
    }

    if (!activeBuffer) {
        return null;
    }

    console.log("[Raster DEBUG]", {
        activeLayer: layers.activeLayer,
        selectedIndex: layers.selectedIndex,
        bufferExists: Boolean(activeBuffer),
        bufferSize: activeBuffer?.byteLength,
        bufferFirstBytes: activeBuffer
            ? Array.from(new Uint8Array(activeBuffer.slice(0, 16)))
            : null
    });

    return (
        <RasterLayer
            key={activeKey}
            buffer={activeBuffer}
            opacity={activeOpacity}
            zIndex={1}
            {...fitProps}
        />
    );
}
