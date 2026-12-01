
export default function AnalysisSearch({
    searchId,
    onSearchIdChange,
    onSearch,
    refreshing
}) {
    function handleSubmit(event) {
        event.preventDefault();
        onSearch(searchId);
    }

    return (
        <section className="panel">
            <h2>Найти анализ</h2>

            <form
                className="search-form"
                onSubmit={handleSubmit}
            >
                <input
                    type="text"
                    placeholder="Введите UUID анализа"
                    value={searchId}
                    onChange={(event) =>
                        onSearchIdChange(event.target.value)
                    }
                />

                <button
                    type="submit"
                    disabled={refreshing || !searchId.trim()}
                >
                    Найти
                </button>
            </form>
        </section>
    );
}
