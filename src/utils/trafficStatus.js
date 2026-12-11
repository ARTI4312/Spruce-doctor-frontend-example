export function getTrafficStatus(task) {
    if (!task) {
        return {
            label: "Не рассчитан",
            className: "not-calculated"
        };
    }

    switch (task.status) {
        case "PENDING":
        case "PROCESSING":
            return {
                label: "Выполняется",
                className: "processing"
            };

        case "COMPLETED":
            return {
                label: "Рассчитан",
                className: "completed"
            };

        case "FAILED":
            return {
                label: "Ошибка",
                className: "failed"
            };

        default:
            return {
                label: "Не рассчитан",
                className: "not-calculated"
            };
    }
}