import { useEffect, useState } from "react";
import {
    getMyEditableProfile,
    updateMyProfile,
    uploadMyProfilePicture,
} from "../services/profileService";
import "../assets/edit-profile.css";

const API_BASE_URL = "http://localhost:8000";

export default function EditProfilePage() {
    const [form, setForm] = useState({
        bio: "",
        contact_number: "",
        public_id_label: "",
        public_id_number: "",
        profile_picture_url: "",
    });

    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    useEffect(() => {
        loadEditableProfile();
    }, []);

    const loadEditableProfile = async () => {
        try {
            const result = await getMyEditableProfile();
            if (result.success && result.data) {
                setForm({
                    bio: result.data.bio || "",
                    contact_number: result.data.contact_number || "",
                    public_id_label: result.data.public_id_label || "",
                    public_id_number: result.data.public_id_number || "",
                    profile_picture_url: result.data.profile_picture_url || "",
                });
                setPreviewUrl(
                    result.data.profile_picture_url
                        ? `${API_BASE_URL}${result.data.profile_picture_url}`
                        : ""
                );
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

    const handleUploadPicture = async () => {
        if (!selectedFile) return;

        setUploading(true);
        try {
            const result = await uploadMyProfilePicture(selectedFile);
            if (result.success) {
                alert("Profile picture updated.");
                await loadEditableProfile();
                setSelectedFile(null);
            } else {
                alert(result.message || "Failed to upload profile picture.");
            }
        } catch (error) {
            console.error(error);
            alert("Failed to upload profile picture.");
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            const result = await updateMyProfile({
                bio: form.bio,
                contact_number: form.contact_number,
                public_id_label: form.public_id_label,
                public_id_number: form.public_id_number,
            });

            if (result.success) {
                alert("Profile updated successfully.");
            } else {
                alert(result.message || "Failed to update profile.");
            }
        } catch (error) {
            console.error(error);
            alert("Failed to update profile.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="edit-profile-page">
            <div className="edit-profile-card">
                <h2>Edit Profile</h2>

                <div className="edit-profile-picture-section">
                    <div className="edit-profile-picture-preview">
                        {previewUrl ? (
                            <img src={previewUrl} alt="Profile preview" />
                        ) : (
                            <div className="empty-picture">No Photo</div>
                        )}
                    </div>

                    <div className="edit-profile-picture-actions">
                        <input type="file" accept="image/*" onChange={handleFileChange} />
                        <button
                            type="button"
                            onClick={handleUploadPicture}
                            disabled={!selectedFile || uploading}
                        >
                            {uploading ? "Uploading..." : "Upload Picture"}
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="edit-profile-form">
                    <div className="form-group">
                        <label>Bio</label>
                        <textarea
                            name="bio"
                            value={form.bio}
                            onChange={handleChange}
                            rows="4"
                            maxLength="500"
                            placeholder="Tell people something about yourself..."
                        />
                    </div>

                    <div className="form-group">
                        <label>Contact Number</label>
                        <input
                            type="text"
                            name="contact_number"
                            value={form.contact_number}
                            onChange={handleChange}
                            maxLength="20"
                            placeholder="09xxxxxxxxx"
                        />
                    </div>

                    <div className="form-group">
                        <label>Public ID Label</label>
                        <input
                            type="text"
                            name="public_id_label"
                            value={form.public_id_label}
                            onChange={handleChange}
                            maxLength="100"
                            placeholder="Barangay ID, Resident ID, etc."
                        />
                    </div>

                    <div className="form-group">
                        <label>Public ID Number</label>
                        <input
                            type="text"
                            name="public_id_number"
                            value={form.public_id_number}
                            onChange={handleChange}
                            maxLength="100"
                            placeholder="This will be shown as masked only"
                        />
                    </div>

                    <button type="submit" className="save-profile-btn" disabled={saving}>
                        {saving ? "Saving..." : "Save Profile"}
                    </button>
                </form>
            </div>
        </div>
    );
}