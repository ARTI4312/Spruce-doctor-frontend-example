
import { useEffect, useRef, useState } from "react";

import { getResultRaster } from "../api/analysisApi";

const cache = new Map();

const pendingRequests = new Map();

const loaderIds = new WeakMap();
let nextLoaderId = 1;

function getLoaderId(loader) {
    if (!loaderIds.has(loader)) {
        loaderIds.set(loader, nextLoaderId++);
    }

    return loaderIds.get(loader);
}

export default function useRaster(
    resourceId,
    name,
    enabled,
    version = 0,
    onError,
    loader = getResultRaster
) {
    const loaderRef = useRef(loader);
    const onErrorRef = useRef(onError);

    loaderRef.current = loader;
    onErrorRef.current = onError;

    const requestKey =
        resourceId && name
            ? `${getLoaderId(loader)}:${resourceId}:${name}:${version}`
            : null;

    const [state, setState] = useState({
        key: null,
        buffer: null,
        loading: false
    });

    useEffect(() => {
        if (!requestKey || !enabled) {
            return;
        }

        let cancelled = false;

        const cachedBuffer = cache.get(requestKey);

        if (cachedBuffer) {
            setState({
                key: requestKey,
                buffer: cachedBuffer,
                loading: false
            });

            return;
        }

        setState({
            key: requestKey,
            buffer: null,
            loading: true
        });

        let request = pendingRequests.get(requestKey);

        if (!request) {
            request = Promise.resolve()
                .then(() => loaderRef.current(resourceId, name))
                .then(buffer => {
                    if (!buffer) {
                        throw new Error(
                            "Сервер вернул пустой GeoTIFF"
                        );
                    }

                    cache.set(requestKey, buffer);

                    return buffer;
                })
                .finally(() => {
                    if (pendingRequests.get(requestKey) === request) {
                        pendingRequests.delete(requestKey);
                    }
                });

            pendingRequests.set(requestKey, request);
        }

        request
            .then(buffer => {
                if (cancelled) {
                    return;
                }

                setState({
                    key: requestKey,
                    buffer,
                    loading: false
                });
            })
            .catch(error => {
                if (cancelled) {
                    return;
                }

                setState({
                    key: requestKey,
                    buffer: null,
                    loading: false
                });

                onErrorRef.current?.(error.message);
            });

        return () => {
            cancelled = true;
        };

    }, [
        requestKey,
        enabled,
        resourceId,
        name
    ]);

    const isCurrentRequest = state.key === requestKey;

    return {
        buffer:
            enabled && isCurrentRequest
                ? state.buffer
                : null,

        loading:
            enabled &&
            (!isCurrentRequest || state.loading)
    };
}
