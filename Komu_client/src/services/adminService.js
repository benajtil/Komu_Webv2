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

export async function getDashboardStats() {
    const response = await fetch(`${API_BASE_URL}/admin/dashboard_stats.php`, {
        method: "GET",
        credentials: "include",
    });

    return parseApiResponse(response);
}

export async function getUsersList(filters = {}) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            params.append(key, value);
        }
    });

    const queryString = params.toString();
    const response = await fetch(
        `${API_BASE_URL}/admin/users_list.php${queryString ? `?${queryString}` : ""}`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    return parseApiResponse(response);
}

export async function getAdminUserDetails(userId) {
    const response = await fetch(
        `${API_BASE_URL}/admin/user_details.php?user_id=${encodeURIComponent(userId)}`,
        {
            method: "GET",
            credentials: "include",
        }
    );

    return parseApiResponse(response);
}

export async function updateSystemRole(userId, role) {
    const response = await fetch(`${API_BASE_URL}/admin/update_system_role.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: userId,
            role,
        }),
    });

    return parseApiResponse(response);
}

export async function updateOfficialRole(
    userId,
    officialRole,
    officialRoleVerified
) {
    const response = await fetch(`${API_BASE_URL}/admin/update_official_role.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: userId,
            official_role: officialRole,
            official_role_verified: officialRoleVerified,
        }),
    });

    return parseApiResponse(response);
}



export async function updateUserBasicInfo(userId, payload) {
    const response = await fetch(`${API_BASE_URL}/admin/update_user_details.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: userId,
            ...payload,
        }),
    });

    return parseApiResponse(response);
}

export async function updateUserLocation(userId, payload) {
    const response = await fetch(`${API_BASE_URL}/admin/change_user_location.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: userId,
            ...payload,
        }),
    });

    return parseApiResponse(response);
}

export async function updateUserVerificationStatus(userId, verificationStatus) {
    const response = await fetch(`${API_BASE_URL}/admin/update_verification_status.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: userId,
            verification_status: verificationStatus,
        }),
    });

    return parseApiResponse(response);
}

export async function updateUserAccountStatus(userId, accountStatus) {
    const response = await fetch(`${API_BASE_URL}/admin/update_user_permissions.php`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
            user_id: userId,
            account_status: accountStatus,
        }),
    });

    return parseApiResponse(response);
}