
import RasterLayer from "../RasterLayer";

export default function MapRasterLayers({
                                            layers,
                                            opacity,
                                            fitProps
                                        }) {
    const { activeLayer, buffers } = layers;

    const selectedBuffer = buffers[activeLayer];

    if (!selectedBuffer) {
        return null;
    }

    return (
        <RasterLayer
            buffer={selectedBuffer}
            opacity={activeLayer === "image" ? 1 : opacity}
            zIndex={1}
            {...fitProps}
        />
    );
}
