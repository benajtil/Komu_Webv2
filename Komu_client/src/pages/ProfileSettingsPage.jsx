import { useEffect, useState } from "react";
import {
    getMyProfilePrivacy,
    updateMyProfilePrivacy,
} from "../services/profileService";
import "../assets/profile-settings.css";

export default function ProfileSettingsPage() {
    const [form, setForm] = useState({
        show_email: false,
        show_contact_number: false,
        show_comments: true,
        show_joined_at: true,
        show_location: true,
        show_bio: true,
        show_public_id: false,
        show_posts: true,
    });

    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadPrivacy();
    }, []);

    const loadPrivacy = async () => {
        try {
            const result = await getMyProfilePrivacy();
            if (result.success && result.data) {
                setForm(result.data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleChange = (e) => {
        const { name, checked } = e.target;
        setForm((prev) => ({
            ...prev,
            [name]: checked,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            const result = await updateMyProfilePrivacy(form);
            if (result.success) {
                alert("Privacy settings updated.");
            } else {
                alert(result.message || "Failed to save privacy settings.");
            }
        } catch (error) {
            console.error(error);
            alert("Failed to save privacy settings.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="profile-settings-page">
            <div className="profile-settings-card">
                <h2>Profile Privacy Settings</h2>

                <form onSubmit={handleSubmit} className="privacy-form">
                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_email"
                            checked={form.show_email}
                            onChange={handleChange}
                        />
                        <span>Show email</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_contact_number"
                            checked={form.show_contact_number}
                            onChange={handleChange}
                        />
                        <span>Show contact number</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_comments"
                            checked={form.show_comments}
                            onChange={handleChange}
                        />
                        <span>Show comment count</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_joined_at"
                            checked={form.show_joined_at}
                            onChange={handleChange}
                        />
                        <span>Show joined date</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_location"
                            checked={form.show_location}
                            onChange={handleChange}
                        />
                        <span>Show location</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_bio"
                            checked={form.show_bio}
                            onChange={handleChange}
                        />
                        <span>Show bio</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_public_id"
                            checked={form.show_public_id}
                            onChange={handleChange}
                        />
                        <span>Show masked public ID</span>
                    </label>

                    <label className="privacy-item">
                        <input
                            type="checkbox"
                            name="show_posts"
                            checked={form.show_posts}
                            onChange={handleChange}
                        />
                        <span>Show posts on profile</span>
                    </label>

                    <button type="submit" className="save-privacy-btn" disabled={saving}>
                        {saving ? "Saving..." : "Save Settings"}
                    </button>
                </form>
            </div>
        </div>
    );
}