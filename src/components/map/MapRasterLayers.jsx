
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
