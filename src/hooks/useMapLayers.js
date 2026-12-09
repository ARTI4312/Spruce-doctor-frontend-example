import { useState } from "react";

import useRaster from "./useRaster";
import {
    FINAL_IMAGE_LAYER,
    SPECIAL_LAYERS,
    TRAFFIC_LIGHT_LAYER
} from "../config/layers";

export default function useMapLayers(
    analysis,
    results,
    rasterVersion,
    onError
) {
    // что показано на карте по умолчанию
    const [show, setShow] = useState({
        image: false,
        index: true,
        traffic: true
    });
    const [selectedIndex, setSelectedIndex] = useState(null);

    const completed = analysis?.status === "COMPLETED";
    const names = results.map((r) => r.indexName);

    const indexNames = names.filter((n) => !SPECIAL_LAYERS.includes(n));
    const hasImage = names.includes(FINAL_IMAGE_LAYER);
    const hasTraffic = names.includes(TRAFFIC_LIGHT_LAYER);

    const activeIndex = indexNames.includes(selectedIndex)
        ? selectedIndex
        : indexNames[0] ?? null;

    const id = analysis?.id;

    const image = useRaster(
        id,
        hasImage ? FINAL_IMAGE_LAYER : null,
        show.image && completed,
        0,
        onError
    );

    const index = useRaster(
        id,
        activeIndex,
        show.index && completed,
        0,
        onError
    );

    const traffic = useRaster(
        id,
        hasTraffic ? TRAFFIC_LIGHT_LAYER : null,
        show.traffic && completed,
        rasterVersion,
        onError
    );

    return {
        indexNames,
        selectedIndex: activeIndex,
        setSelectedIndex,
        hasImage,
        hasTraffic,
        show,
        toggle: (name) =>
            setShow((current) => ({ ...current, [name]: !current[name] })),
        buffers: {
            image: image.buffer,
            index: index.buffer,
            traffic: traffic.buffer
        },
        loading: image.loading || index.loading || traffic.loading
    };
}