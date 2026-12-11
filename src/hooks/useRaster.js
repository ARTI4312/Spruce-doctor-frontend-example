
import { useEffect, useState } from "react";
import { getResultRaster } from "../api/analysisApi";

const cache = new Map();

export default function useRaster(
    resourceId,
    name,
    enabled,
    version = 0,
    onError,
    loader = getResultRaster
) {
    const key = resourceId && name
        ? `${resourceId}:${name}:${version}`
        : null;

    const [state, setState] = useState({
        key: null,
        buffer: null
    });

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!key || !enabled) {
            setLoading(false);
            return;
        }

        let cancelled = false;

        const cached = cache.get(key);

        if (cached) {
            setState({ key, buffer: cached });
            setLoading(false);
            return;
        }

        setLoading(true);

        loader(resourceId, name)
            .then(buffer => {
                if (cancelled) return;

                cache.set(key, buffer);
                setState({ key, buffer });
            })
            .catch(error => {
                if (!cancelled) {
                    onError?.(error.message);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [key, enabled, loader, resourceId, name, onError]);

    return {
        buffer: enabled && state.key === key
            ? state.buffer
            : null,
        loading: enabled && loading
    };
}
