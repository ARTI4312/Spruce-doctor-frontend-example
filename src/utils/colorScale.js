const LUT = Array.from({ length: 256 }, (_, i) => `rgb(${i},${i},${i})`);

// t в диапазоне 0..1 → оттенок серого
export function getGray(t) {
    const x = Math.min(1, Math.max(0, t));

    return LUT[Math.round(x * 255)];
}

export const LEGEND_GRADIENT = "linear-gradient(to right, #000, #fff)";