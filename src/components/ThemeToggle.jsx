export default function ThemeToggle({ theme, onToggle }) {
    const isDark = theme === "dark";

    return (
        <button
            type="button"
            className="theme-toggle"
            onClick={onToggle}
            aria-pressed={isDark}
            title={isDark ? "Включить светлую тему" : "Включить тёмную тему"}
        >
            <span aria-hidden="true">{isDark ? "☀️" : "🌙"}</span>
            {isDark ? "Светлая тема" : "Тёмная тема"}
        </button>
    );
}