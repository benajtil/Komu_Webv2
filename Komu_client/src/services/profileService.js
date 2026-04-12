const API_BASE_URL = "http://localhost:8000";

export async function getUserProfile(id) {
    const response = await fetch(
        `${API_BASE_URL}/profile/user_profile.php?user_id=${id}`,
        {
            credentials: "include",
        }
    );

    return await response.json();
}

export async function getMyProfilePrivacy() {
    const response = await fetch(
        `${API_BASE_URL}/profile/get_profile_privacy.php`,
        {
            credentials: "include",
        }
    );

    return await response.json();
}

export async function updateMyProfilePrivacy(payload) {
    const response = await fetch(
        `${API_BASE_URL}/profile/update_profile_privacy.php`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        }
    );

    return await response.json();
}

export async function getMyEditableProfile() {
    const response = await fetch(
        `${API_BASE_URL}/profile/get_my_profile_edit.php`,
        {
            credentials: "include",
        }
    );

    return await response.json();
}

export async function updateMyProfile(payload) {
    const response = await fetch(
        `${API_BASE_URL}/profile/update_profile.php`,
        {
            method: "PUT",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        }
    );

    return await response.json();
}

export async function uploadMyProfilePicture(file) {
    const formData = new FormData();
    formData.append("profile_picture", file);

    const response = await fetch(
        `${API_BASE_URL}/profile/upload_profile_picture.php`,
        {
            method: "POST",
            credentials: "include",
            body: formData,
        }
    );

    return await response.json();
}