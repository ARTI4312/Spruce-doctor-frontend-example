import { useEffect, useState } from "react";
import { getResultRaster } from "../api/analysisApi";

// кэш на уровне модуля: переключение чекбоксов не перекачивает файлы
const cache = new Map();

export default function useRaster(
    analysisId,
    name,
    enabled,
    version = 0,
    onError
) {
    const key = analysisId && name ? `${analysisId}:${name}:${version}` : null;

    const [state, setState] = useState({ key: null, buffer: null });
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!key || !enabled) return;

        const cached = cache.get(key);

        if (cached) {
            setState({ key, buffer: cached });
            return;
        }

        let cancelled = false;

        setLoading(true);

        getResultRaster(analysisId, name)
            .then((buffer) => {
                if (cancelled) return;

                cache.set(key, buffer);
                setState({ key, buffer });
            })
            .catch((err) => {
                if (!cancelled) onError?.(err.message);
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, enabled]);

    return {
        buffer: state.key === key ? state.buffer : null,
        loading: loading && enabled
    };
}