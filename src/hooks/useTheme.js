import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "theme";

function getInitialTheme() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved === "light" || saved === "dark") return saved;
    } catch {
        // localStorage может быть недоступен
    }

    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

export default function useTheme() {
    const [theme, setTheme] = useState(getInitialTheme);

    useEffect(() => {
        document.documentElement.dataset.theme = theme;
    }, [theme]);

    const toggleTheme = useCallback(() => {
        const next = theme === "dark" ? "light" : "dark";

        setTheme(next);

        // сохраняем только осознанный выбор пользователя
        try {
            localStorage.setItem(STORAGE_KEY, next);
        } catch {
            // ignore
        }
    }, [theme]);

    return { theme, toggleTheme };
}