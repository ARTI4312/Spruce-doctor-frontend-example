
export default function DrawingControls({
                                            drawing,
                                            closed,
                                            canClose,
                                            hasPoints,
                                            onToggleDrawing,
                                            onClose,
                                            onUndo,
                                            onClear
                                        }) {
    return (
        <div className="tool-buttons">
            <button
                type="button"
                className={`tool-btn ${drawing ? "active" : "primary"}`}
                onClick={onToggleDrawing}
                disabled={closed}
            >
                <span className="tool-icon">✎</span>
                {drawing ? "Остановить рисование" : "Рисовать"}
            </button>

            <button
                type="button"
                className="tool-btn"
                onClick={onClose}
                disabled={!canClose}
            >
                <span className="tool-icon">✓</span>
                Замкнуть
            </button>

            <button
                type="button"
                className="tool-btn"
                onClick={onUndo}
                disabled={!hasPoints}
            >
                <span className="tool-icon">↶</span>
                Отменить точку
            </button>

            <button
                type="button"
                className="tool-btn danger"
                onClick={onClear}
                disabled={!hasPoints}
            >
                <span className="tool-icon">✕</span>
                Очистить
            </button>
        </div>
    );
}
