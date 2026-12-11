
import { useEffect, useState } from "react";

import useRaster from "./useRaster";

import { getForestAnalysisRaster } from "../api/analysisApi";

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
    const [activeLayer, setActiveLayer] = useState("index");
    const [selectedIndex, setSelectedIndex] = useState(null);

    const completed = analysis?.status === "COMPLETED";

    const names = results.map(result => result.indexName);

    const indexNames = names.filter(
        name => !SPECIAL_LAYERS.includes(name)
    );

    const hasImage = names.includes(FINAL_IMAGE_LAYER);

    const hasTraffic =
        forestTask?.sourceAnalysisId === analysis?.id &&
        forestTask?.status === "COMPLETED";

    const availableLayers = [
        ...(hasImage ? ["image"] : []),
        ...(indexNames.length > 0 ? ["index"] : []),
        ...(hasTraffic ? ["traffic"] : [])
    ];

    useEffect(() => {
        if (availableLayers.length === 0) {
            return;
        }

        if (!availableLayers.includes(activeLayer)) {
            setActiveLayer(availableLayers[0]);
        }
    }, [
        activeLayer,
        hasImage,
        hasTraffic,
        indexNames.length
    ]);

    const activeIndex =
        selectedIndex && indexNames.includes(selectedIndex)
            ? selectedIndex
            : indexNames[0] ?? null;

    const image = useRaster(
        analysis?.id,
        hasImage ? FINAL_IMAGE_LAYER : null,
        activeLayer === "image" && completed,
        0,
        onError
    );

    const index = useRaster(
        analysis?.id,
        activeIndex,
        activeLayer === "index" &&
        completed &&
        Boolean(activeIndex),
        0,
        onError
    );

    const traffic = useRaster(
        forestTask?.id,
        TRAFFIC_LIGHT_LAYER,
        activeLayer === "traffic" && hasTraffic,
        rasterVersion,
        onError,
        getForestAnalysisRaster
    );

    return {
        activeLayer,
        setActiveLayer,

        selectedIndex: activeIndex,
        setSelectedIndex,

        indexNames,

        hasImage,
        hasTraffic,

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
