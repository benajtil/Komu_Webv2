import { useEffect, useMemo, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getUserProfile } from "../services/profileService";
import { officialRoleMeta } from "../utils/officialRoleMeta";
import "../assets/profile.css";
import "../assets/role-badges.css";

const API_BASE_URL = "http://localhost:8000";

export default function ProfilePage() {
    const { id } = useParams();
    const { user: authUser } = useAuth();

    const profileId = useMemo(() => id || authUser?.id, [id, authUser?.id]);

    const [profileData, setProfileData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!profileId) return;
        loadProfile();
    }, [profileId]);

    const loadProfile = async () => {
        setLoading(true);

        try {
            const result = await getUserProfile(profileId);

            if (result.success) {
                setProfileData(result.data);
            } else {
                setProfileData(null);
            }
        } catch (error) {
            console.error("Profile load error:", error);
            setProfileData(null);
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (value) => {
        if (!value) return "N/A";
        const date = new Date(value);
        return isNaN(date.getTime()) ? value : date.toLocaleDateString();
    };

    if (loading) {
        return (
            <div className="profile-page">
                <div className="profile-card">
                    <p>Loading profile...</p>
                </div>
            </div>
        );
    }

    if (!profileData?.user) {
        return (
            <div className="profile-page">
                <div className="profile-card">
                    <h2>Profile not found</h2>
                    <p>This user may not exist or is outside your allowed scope.</p>
                </div>
            </div>
        );
    }

    const { user, posts, privacy, is_owner } = profileData;

    const badge =
        user.official_role &&
            user.official_role_verified &&
            officialRoleMeta[user.official_role]
            ? officialRoleMeta[user.official_role]
            : null;

    const canShowEmail = is_owner || privacy?.show_email;
    const canShowContact = is_owner || privacy?.show_contact_number;
    const canShowComments = is_owner || privacy?.show_comments;
    const canShowJoinedAt = is_owner || privacy?.show_joined_at;
    const canShowLocation = is_owner || privacy?.show_location;
    const canShowBio = is_owner || privacy?.show_bio;
    const canShowPublicId = is_owner || privacy?.show_public_id;
    const canShowPosts = is_owner || privacy?.show_posts;

    return (
        <div className="profile-page">
            <div className="profile-layout">
                <section className="profile-main">
                    <div className="profile-hero-card">
                        <div className="profile-avatar-wrap">
                            {user.profile_picture_url ? (
                                <img
                                    src={`${API_BASE_URL}${user.profile_picture_url}`}
                                    alt={`${user.first_name} ${user.last_name}`}
                                    className="profile-avatar-image"
                                />
                            ) : (
                                <div className="profile-avatar">
                                    {user.first_name?.charAt(0)}
                                    {user.last_name?.charAt(0)}
                                </div>
                            )}
                        </div>

                        <div className="profile-hero-content">
                            <div className="profile-name-row">
                                <h1>
                                    {user.first_name} {user.last_name}
                                </h1>

                                {badge && (
                                    <span className={badge.className}>
                                        {badge.label}
                                    </span>
                                )}
                            </div>

                            <p className="profile-username">@{user.username}</p>

                            {canShowBio && user.bio && (
                                <p className="profile-bio">{user.bio}</p>
                            )}

                            <div className="profile-meta">
                                <span>
                                    <strong>System Role:</strong> {user.role}
                                </span>
                                <span>
                                    <strong>Status:</strong> {user.verification_status}
                                </span>
                            </div>

                            {canShowLocation && (
                                <div className="profile-location">
                                    <strong>Location:</strong>{" "}
                                    {[user.barangay_name, user.municipality_name, user.province_name]
                                        .filter(Boolean)
                                        .join(", ")}
                                </div>
                            )}

                            {canShowPublicId && user.public_id_label && user.public_id_masked && (
                                <div className="profile-public-id">
                                    <strong>{user.public_id_label}:</strong> {user.public_id_masked}
                                </div>
                            )}

                            {is_owner && (
                                <div className="profile-owner-actions">
                                    <NavLink to="/profile/edit" className="profile-action-btn">
                                        Edit Profile
                                    </NavLink>
                                    <NavLink to="/profile/settings" className="profile-action-btn secondary">
                                        Privacy Settings
                                    </NavLink>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="profile-card">
                        <div className="profile-card__header">
                            <h3>Posts</h3>
                            <span>{canShowPosts ? posts?.length || 0 : "Hidden"}</span>
                        </div>

                        {!canShowPosts ? (
                            <p className="muted-text">This user hides their posts.</p>
                        ) : !posts?.length ? (
                            <p className="muted-text">No posts yet.</p>
                        ) : (
                            <div className="profile-posts-list">
                                {posts.map((post) => (
                                    <article key={post.id} className="profile-post-card">
                                        <p>{post.content}</p>
                                        <small>{formatDate(post.created_at)}</small>
                                    </article>
                                ))}
                            </div>
                        )}
                    </div>
                </section>

                <aside className="profile-sidebar">
                    <div className="profile-card">
                        <div className="profile-card__header">
                            <h3>About</h3>
                        </div>

                        <div className="profile-info-list">
                            {canShowEmail && (
                                <div className="profile-info-item">
                                    <label>Email</label>
                                    <p>{user.email}</p>
                                </div>
                            )}

                            {canShowContact && (
                                <div className="profile-info-item">
                                    <label>Contact Number</label>
                                    <p>{user.contact_number || "Not added"}</p>
                                </div>
                            )}

                            {canShowComments && (
                                <div className="profile-info-item">
                                    <label>Comments</label>
                                    <p>{user.comment_count}</p>
                                </div>
                            )}

                            {canShowJoinedAt && (
                                <div className="profile-info-item">
                                    <label>Joined</label>
                                    <p>{formatDate(user.created_at)}</p>
                                </div>
                            )}

                            {!canShowEmail &&
                                !canShowContact &&
                                !canShowComments &&
                                !canShowJoinedAt && (
                                    <p className="muted-text">
                                        This user has hidden sensitive profile details.
                                    </p>
                                )}
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}