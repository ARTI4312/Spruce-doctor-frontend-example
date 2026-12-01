
const STATUS_INFO = {
    PENDING: {
        label: "Ожидает запуска",
        className: "status-pending"
    },
    PROCESSING: {
        label: "Выполняется",
        className: "status-processing"
    },
    COMPLETED: {
        label: "Завершён",
        className: "status-completed"
    },
    FAILED: {
        label: "Ошибка",
        className: "status-failed"
    }
};

export default function StatusBadge({ status }) {
    const info = STATUS_INFO[status] ?? {
        label: status ?? "Неизвестно",
        className: "status-unknown"
    };

    return (
        <span className={`status-badge ${info.className}`}>
            {info.label}
        </span>
    );
}
