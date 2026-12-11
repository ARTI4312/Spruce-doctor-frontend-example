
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

    console.log("Активный слой:", {
        activeLayer: layers.activeLayer,
        selectedIndex: layers.selectedIndex,
        show: layers.show,
        hasImageBuffer: Boolean(layers.buffers.image),
        hasIndexBuffer: Boolean(layers.buffers.index),
        hasTrafficBuffer: Boolean(layers.buffers.traffic)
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
