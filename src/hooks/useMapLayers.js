import { useState } from "react";

import useRaster from "./useRaster";

import {
    getForestAnalysisRaster
} from "../api/analysisApi";

import {
    FINAL_IMAGE_LAYER,
    SPECIAL_LAYERS,
    TRAFFIC_LIGHT_LAYER
} from "../config/layers";

export default function useMapLayers(
    analysis,
    results,
    forestTask,
    rasterVersion,
    onError
) {
    const [show, setShow] = useState({
        image: false,
        index: true,
        traffic: true
    });

    const [selectedIndex, setSelectedIndex] = useState(null);

    const completed = analysis?.status === "COMPLETED";

    const names = results.map(result => result.indexName);

    const indexNames = names.filter(
        name => !SPECIAL_LAYERS.includes(name)
    );

    const hasImage = names.includes(FINAL_IMAGE_LAYER);

    const hasTraffic = forestTask?.status === "COMPLETED";

    const activeIndex =
        selectedIndex && indexNames.includes(selectedIndex)
            ? selectedIndex
            : indexNames[0] ?? null;

    const image = useRaster(
        analysis?.id,
        hasImage ? FINAL_IMAGE_LAYER : null,
        show.image && completed,
        0,
        onError
    );

    const index = useRaster(
        analysis?.id,
        activeIndex,
        show.index && completed && Boolean(activeIndex),
        0,
        onError
    );

    const traffic = useRaster(
        forestTask?.id,
        TRAFFIC_LIGHT_LAYER,
        show.traffic && hasTraffic,
        rasterVersion,
        onError,
        getForestAnalysisRaster
    );

    function toggle(name) {
        setShow(current => ({
            ...current,
            [name]: !current[name]
        }));
    }

    return {
        indexNames,
        selectedIndex: activeIndex,
        setSelectedIndex,

        hasImage,
        hasTraffic,

        show,
        toggle,

        buffers: {
            image: image.buffer,
            index: index.buffer,
            traffic: traffic.buffer
        },

        loading:
            image.loading ||
            index.loading ||
            traffic.loading
    };
}