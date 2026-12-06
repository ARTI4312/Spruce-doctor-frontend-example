// points: [[lat, lng], ...]  <->  GeoJSON Feature (Polygon, [lng, lat])

const EPS = 1e-12;
const DUP_EPS = 1e-9;

// ---------- пороги валидации (подберите под свои данные) ----------

export const VALIDATION = {
    MIN_SOLIDITY: 0.7,   // площадь / площадь выпуклой оболочки (1 = выпуклый)
    MIN_ANGLE_DEG: 15,   // минимальный угол при вершине (острые «шипы»)
    MIN_AREA_KM2: 0.01,  // вырожденные, почти нулевые фигуры
    MAX_AREA_KM2: null   // например 50000, если бэкенд ограничивает область
};

const KM_PER_DEG = 111.32;

// ---------- конвертация GeoJSON ----------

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

// ---------- базовая геометрия (x = lng, y = lat) ----------

// векторное произведение (b - a) x (c - a)
function cross(a, b, c) {
    return (
        (b[1] - a[1]) * (c[0] - a[0]) -
        (b[0] - a[0]) * (c[1] - a[1])
    );
}

function segmentsIntersect(a, b, c, d) {
    const d1 = cross(a, b, c);
    const d2 = cross(a, b, d);
    const d3 = cross(c, d, a);
    const d4 = cross(c, d, b);

    return d1 * d2 < 0 && d3 * d4 < 0;
}

// Самопересечение (кольцо замыкается неявно)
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

// ---------- вспомогательные функции валидации ----------

// [lat, lng] -> [x, y] в километрах (локальная равнопромежуточная проекция)
function toLocalKm(points) {
    const lat0 =
        points.reduce((sum, p) => sum + p[0], 0) / points.length;
    const k = Math.cos((lat0 * Math.PI) / 180);

    return points.map(([lat, lng]) => [
        lng * KM_PER_DEG * k,
        lat * KM_PER_DEG
    ]);
}

function signedArea(xy) {
    let sum = 0;

    for (let i = 0; i < xy.length; i++) {
        const [x1, y1] = xy[i];
        const [x2, y2] = xy[(i + 1) % xy.length];

        sum += x1 * y2 - x2 * y1;
    }

    return sum / 2;
}

// выпуклая оболочка (Andrew's monotone chain)
function convexHull(xy) {
    const pts = [...xy].sort((a, b) => a[0] - b[0] || a[1] - b[1]);

    const crossXY = (o, a, b) =>
        (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

    const lower = [];
    for (const p of pts) {
        while (
            lower.length >= 2 &&
            crossXY(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
        ) {
            lower.pop();
        }
        lower.push(p);
    }

    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
        const p = pts[i];
        while (
            upper.length >= 2 &&
            crossXY(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
        ) {
            upper.pop();
        }
        upper.push(p);
    }

    lower.pop();
    upper.pop();

    return [...lower, ...upper];
}

// наименьший угол при вершине между двумя смежными рёбрами, в градусах
function minVertexAngle(xy) {
    const n = xy.length;
    let min = 180;

    for (let i = 0; i < n; i++) {
        const prev = xy[(i - 1 + n) % n];
        const cur = xy[i];
        const next = xy[(i + 1) % n];

        const ax = prev[0] - cur[0];
        const ay = prev[1] - cur[1];
        const bx = next[0] - cur[0];
        const by = next[1] - cur[1];

        const lenA = Math.hypot(ax, ay);
        const lenB = Math.hypot(bx, by);

        if (lenA === 0 || lenB === 0) return 0;

        const cos = Math.min(
            1,
            Math.max(-1, (ax * bx + ay * by) / (lenA * lenB))
        );

        min = Math.min(min, (Math.acos(cos) * 180) / Math.PI);
    }

    return min;
}

// сумма внешних углов должна быть ±360° (иначе вершины обходят круг дважды)
function turningNumberOk(xy) {
    const n = xy.length;
    let turning = 0;

    for (let i = 0; i < n; i++) {
        const p0 = xy[i];
        const p1 = xy[(i + 1) % n];
        const p2 = xy[(i + 2) % n];

        const v1 = [p1[0] - p0[0], p1[1] - p0[1]];
        const v2 = [p2[0] - p1[0], p2[1] - p1[1]];

        turning += Math.atan2(
            v1[0] * v2[1] - v1[1] * v2[0],
            v1[0] * v2[0] + v1[1] * v2[1]
        );
    }

    return Math.abs(Math.abs(turning) - 2 * Math.PI) < 1e-6;
}

// ---------- add-polygon-validation ----------

/**
 * Жёстко отклоняет: меньше 3 точек, совпадающие точки, самопересечение,
 * двойной обход, вырожденную/слишком большую площадь.
 * С порогом отклоняет: слишком острые углы и сильно изрезанную форму
 * (solidity = площадь / площадь выпуклой оболочки).
 *
 * Возвращает { valid, error, solidity, areaKm2 }.
 */
export function validatePolygon(points, options = {}) {
    const cfg = { ...VALIDATION, ...options };
    const n = points.length;

    const fail = (error, extra = {}) => ({
        valid: false,
        error,
        solidity: null,
        areaKm2: null,
        ...extra
    });

    if (n < 3) {
        return fail("Нужно минимум 3 точки.");
    }

    // 1. совпадающие вершины
    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            if (
                Math.abs(points[i][0] - points[j][0]) < DUP_EPS &&
                Math.abs(points[i][1] - points[j][1]) < DUP_EPS
            ) {
                return fail(`Точки ${i + 1} и ${j + 1} совпадают.`);
            }
        }
    }

    // 2. самопересечение границы
    if (isSelfIntersecting(points)) {
        return fail("Стороны полигона пересекаются.");
    }

    const xy = toLocalKm(points);

    // 3. двойной обход
    if (!turningNumberOk(xy)) {
        return fail("Вершины должны идти по кругу, без повторного обхода.");
    }

    // 4. площадь
    const area = Math.abs(signedArea(xy));

    if (area < cfg.MIN_AREA_KM2) {
        return fail("Область слишком мала или вырождена в линию.", {
            areaKm2: area
        });
    }

    if (cfg.MAX_AREA_KM2 && area > cfg.MAX_AREA_KM2) {
        return fail(
            `Область слишком велика (максимум ${cfg.MAX_AREA_KM2} км²).`,
            { areaKm2: area }
        );
    }

    // 5. острые «шипы»
    const angle = minVertexAngle(xy);

    if (angle < cfg.MIN_ANGLE_DEG) {
        return fail(
            `Слишком острый угол (${angle.toFixed(0)}°). ` +
            `Минимум ${cfg.MIN_ANGLE_DEG}°.`,
            { areaKm2: area }
        );
    }

    // 6. изрезанность формы
    const hullArea = Math.abs(signedArea(convexHull(xy)));
    const solidity = hullArea > 0 ? area / hullArea : 0;

    if (solidity < cfg.MIN_SOLIDITY) {
        return fail(
            `Форма слишком изрезана (${(solidity * 100).toFixed(0)}% ` +
            `от выпуклой оболочки, нужно не меньше ` +
            `${(cfg.MIN_SOLIDITY * 100).toFixed(0)}%).`,
            { solidity, areaKm2: area }
        );
    }

    return { valid: true, error: null, solidity, areaKm2: area };
}