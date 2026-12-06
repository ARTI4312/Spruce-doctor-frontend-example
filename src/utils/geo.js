// points: [[lat, lng], ...]  <->  GeoJSON Feature (Polygon, [lng, lat])

export function pointsToFeature(points) {
    const ring = points.map(([lat, lng]) => [lng, lat]);
    ring.push(ring[0]);

    return {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [ring] }
    };
}

export function featureToPoints(geoJson) {
    let geometry = geoJson;

    if (geometry?.type === "FeatureCollection") {
        geometry = geometry.features?.[0];
    }
    if (geometry?.type === "Feature") {
        geometry = geometry.geometry;
    }
    if (geometry?.type !== "Polygon") {
        throw new Error("Ожидается GeoJSON типа Polygon.");
    }

    const ring = geometry.coordinates?.[0];

    if (!Array.isArray(ring) || ring.length < 4) {
        throw new Error("Полигон должен содержать минимум 3 точки.");
    }

    // убираем замыкающую точку
    return ring.slice(0, -1).map(([lng, lat]) => [lat, lng]);
}
// Проверка самопересечения (точки: [lat, lng], кольцо замыкается неявно)
function ccw(a, b, c) {
    return (c[1] - a[1]) * (b[0] - a[0]) > (b[1] - a[1]) * (c[0] - a[0]);
}

function segmentsIntersect(a, b, c, d) {
    return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

export function isSelfIntersecting(points) {
    const n = points.length;

    if (n < 4) return false;

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            // соседние рёбра пропускаем
            if ((i + 1) % n === j || (j + 1) % n === i) continue;

            if (
                segmentsIntersect(
                    points[i],
                    points[(i + 1) % n],
                    points[j],
                    points[(j + 1) % n]
                )
            ) {
                return true;
            }
        }
    }

    return false;
}