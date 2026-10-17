import API_BASE_URL from "./api";

async function parseApiResponse(response) {
    const rawText = await response.text();

    let result;
    try {
        result = rawText ? JSON.parse(rawText) : {};
    } catch {
        throw new Error(rawText || `Server returned ${response.status} ${response.statusText}`);
    }

    if (!response.ok || result?.success === false) {
        const detailedMessage =
            typeof result?.data === "string" && result.data.trim() !== ""
                ? result.data
                : result?.message || `Request failed with status ${response.status}`;

        throw new Error(detailedMessage);
    }

    return result;
}

export async function createPost(postData) {
    const response = await fetch(`${API_BASE_URL}/posts/create.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(postData),
    });

    return parseApiResponse(response);
}

export async function getPostsByBarangay(barangayId) {
    const response = await fetch(
        `${API_BASE_URL}/posts/list.php?barangay_id=${barangayId}`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    return parseApiResponse(response);
}

export async function updatePost(postData) {
    const response = await fetch(`${API_BASE_URL}/posts/update.php`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(postData),
    });

    return parseApiResponse(response);
}

export async function deletePost(postId) {
    const response = await fetch(`${API_BASE_URL}/posts/delete.php`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ post_id: postId }),
    });

    return parseApiResponse(response);
}

export async function reportPost(reportData) {
    const response = await fetch(`${API_BASE_URL}/posts/report.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(reportData),
    });

    return parseApiResponse(response);
}