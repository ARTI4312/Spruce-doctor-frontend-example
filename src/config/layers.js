export const FINAL_IMAGE_LAYER = "FINAL_IMAGE";
export const TRAFFIC_LIGHT_LAYER = "TRAFFIC_LIGHT";

// слои, которые не являются индексами
export const SPECIAL_LAYERS = [FINAL_IMAGE_LAYER, TRAFFIC_LIGHT_LAYER];

// цвета и подписи классов светофора (класс 0 → первый элемент и т.д.)
// если у бэкенда порядок обратный, разверните массивы
export const TRAFFIC_COLORS = ["#2e9e4f", "#f2c200", "#d33b3b"];
export const TRAFFIC_LABELS = ["Норма", "Внимание", "Угроза"];