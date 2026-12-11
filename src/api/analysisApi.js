export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || "/api/analysis";

export const FOREST_ANALYSIS_BASE_URL =
    import.meta.env.VITE_FOREST_ANALYSIS_BASE_URL ||
    "http://localhost:3002/api/forest-analysis";

export const MAX_PAGE_SIZE = Math.max(
    1,
    Number.parseInt(import.meta.env.VITE_PAGE_SIZE, 10) || 10
);

async function request(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
            errorText || `HTTP error: ${response.status}`
        );
    }

    return response;
}

// POST /api/analysis
export async function createAnalysis(parameters) {
    const response = await request(API_BASE_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(parameters)
    });

    return response.json();
}

// GET /api/analysis
export async function getAllAnalyses(page = 1, pageSize = MAX_PAGE_SIZE) {
    const params = new URLSearchParams({
        page: String(page),
        pageSize: String(pageSize)
    });

    const response = await request(
        `${API_BASE_URL}?${params.toString()}`
    );

    return response.json();
}

// GET /api/analysis/{id}
export async function getAnalysis(id) {
    const response = await request(`${API_BASE_URL}/${id}`);
    return response.json();
}

// GET /api/analysis/{id}/results
export async function getAnalysisResults(id) {
    const response = await request(`${API_BASE_URL}/${id}/results`);
    return response.json();
}

// GET /api/analysis/{id}/results/{index}
export async function downloadAnalysisResult(id, index) {
    const response = await request(
        `${API_BASE_URL}/${id}/results/${index}`
    );

    return response.blob();
}

// GET /api/analysis/{id}/results/archive
export async function downloadResultsArchive(id) {
    const response = await request(
        `${API_BASE_URL}/${id}/results/archive`
    );

    return response.blob();
}

// DELETE /api/analysis/{id}
export async function deleteAnalysis(id) {
    await request(`${API_BASE_URL}/${id}`, {
        method: "DELETE"
    });
}

// POST /api/forest-analysis/{id}
export async function calculateTrafficLight(id) {
    const response = await request(
        `${FOREST_ANALYSIS_BASE_URL}/${id}`,
        {
            method: "POST"
        }
    );

    return response.json();
}

// GET /api/forest-analysis/{id}
export async function getForestAnalysis(id) {
    const response = await request(
        `${FOREST_ANALYSIS_BASE_URL}/${id}`
    );

    return response.json();
}


// Запуск классификации по ID исходного анализа
export async function calculateTrafficLight(sourceAnalysisId) {
    const response = await request(
        `${FOREST_ANALYSIS_BASE_URL}/${sourceAnalysisId}`,
        { method: "POST" }
    );

    return response.json();
}

// Получение статуса задачи forest-analysis по ID самой задачи
export async function getForestAnalysis(taskId) {
    const response = await request(
        `${FOREST_ANALYSIS_BASE_URL}/${taskId}`
    );

    return response.json();
}

export async function getAllForestAnalyses() {
    const response = await request(FOREST_ANALYSIS_BASE_URL);
    return response.json();
}

export async function getForestAnalysisRaster(taskId) {
    const response = await request(
        `${FOREST_ANALYSIS_BASE_URL}/${taskId}/result`
    );

    return response.arrayBuffer();
}

export async function getForestAnalysisInfo(taskId) {
    const response = await request(
        `${FOREST_ANALYSIS_BASE_URL}/${taskId}/info`
    );

    return response.json();
}

export async function deleteForestAnalysis(taskId) {
    await request(
        `${FOREST_ANALYSIS_BASE_URL}/${taskId}`,
        { method: "DELETE" }
    );
}