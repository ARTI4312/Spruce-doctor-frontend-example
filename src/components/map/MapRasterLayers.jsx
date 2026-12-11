
import RasterLayer from "../RasterLayer";

export default function MapRasterLayers({ layers, opacity, fitProps }) {
    return (
        <>
            {layers.show.image && layers.buffers.image && (
                <RasterLayer
                    key="image-layer"
                    buffer={layers.buffers.image}
                    opacity={1}
                    zIndex={1}
                    {...fitProps}
                />
            )}

            {layers.show.index && layers.buffers.index && (
                <RasterLayer
                    key={`index-${layers.selectedIndex}`}
                    buffer={layers.buffers.index}
                    opacity={opacity}
                    zIndex={2}
                    {...fitProps}
                />
            )}

            {layers.show.traffic && layers.buffers.traffic && (
                <RasterLayer
                    key="traffic-layer"
                    buffer={layers.buffers.traffic}
                    opacity={opacity}
                    zIndex={3}
                    {...fitProps}
                />
            )}
        </>
    );
}
