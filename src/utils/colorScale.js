// Палитра: красный → оранжевый → жёлтый → зелёный → тёмно-зелёный
const STOPS = [
    [0.0, [165, 0, 38]],
    [0.25, [244, 109, 67]],
    [0.5, [254, 224, 139]],
    [0.75, [102, 189, 99]],
    [1.0, [0, 104, 55]]
];

function interpolate(t) {
    const x = Math.min(1, Math.max(0, t));

    for (let i = 1; i < STOPS.length; i++) {
        const [p1, c1] = STOPS[i];
        const [p0, c0] = STOPS[i - 1];

        if (x <= p1) {
            const k = (x - p0) / (p1 - p0);

            return c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
        }
    }

    return STOPS[STOPS.length - 1][1];
}

// таблица на 256 цветов, чтобы не считать интерполяцию для каждого пикселя
const LUT = Array.from({ length: 256 }, (_, i) => {
    const [r, g, b] = interpolate(i / 255);

    return `rgb(${r},${g},${b})`;
});

export function getColor(t) {
    const x = Math.min(1, Math.max(0, t));

    return LUT[Math.round(x * 255)];
}

export const LEGEND_GRADIENT = `linear-gradient(to right, ${STOPS.map(
    ([p, c]) => `rgb(${c.join(",")}) ${p * 100}%`
).join(", ")})`;