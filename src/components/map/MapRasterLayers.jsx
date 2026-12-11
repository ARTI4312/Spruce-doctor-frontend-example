
import RasterLayer from "../RasterLayer";

export default function MapRasterLayers({
                                            layers,
                                            opacity,
                                            fitProps
                                        }) {
    const { activeLayer, buffers, selectedIndex } = layers;

    const selectedBuffer = {
        image: buffers.image,
        index: buffers.index,
        traffic: buffers.traffic
    }[activeLayer];

    if (!selectedBuffer) {
        return null;
    }

    return (
        <RasterLayer
            key={
                activeLayer === "index"
                    ? `index-${selectedIndex}`
                    : activeLayer
            }
            buffer={selectedBuffer}
            opacity={activeLayer === "image" ? 1 : opacity}
            zIndex={1}
            {...fitProps}
        />
    );
}