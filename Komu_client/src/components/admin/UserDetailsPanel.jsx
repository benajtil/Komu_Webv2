import { useEffect, useMemo, useState } from "react";

const SYSTEM_ROLE_OPTIONS = [
    "resident",
    "barangay_admin",
    "municipal_admin",
    "super_admin",
];

const OFFICIAL_ROLE_OPTIONS = [
    "",
    "barangay_captain",
    "barangay_kagawad",
    "barangay_secretary",
    "barangay_treasurer",
    "sk_chairperson",
    "sk_kagawad",
    "mayor",
    "vice_mayor",
    "councilor",
    "governor",
    "vice_governor",
    "provincial_board_member",
];

const VERIFICATION_OPTIONS = [
    "pending",
    "approved",
    "rejected",
    "request_update",
];

const ACCOUNT_STATUS_OPTIONS = [
    "active",
    "suspended",
    "banned",
];

export default function UserDetailsPanel({
    userDetails,
    loading = false,
    onUpdateSystemRole,
    onUpdateOfficialRole,
    onUpdateBasicInfo,
    onUpdateLocation,
    onUpdateAccountStatus,
    onUpdateVerificationStatus,
    permissions = {},
    currentAdminRole,
    scopeSummary,
    selectedUserId,
}) {
    const user = userDetails?.user || null;
    const history = userDetails?.history || [];

    const [basicForm, setBasicForm] = useState({
        first_name: "",
        last_name: "",
        username: "",
        email: "",
        contact_number: "",
        bio: "",
    });

    const [locationForm, setLocationForm] = useState({
        province_id: "",
        municipality_id: "",
        barangay_id: "",
    });

    const [systemRole, setSystemRole] = useState("resident");
    const [officialRole, setOfficialRole] = useState("");
    const [officialRoleVerified, setOfficialRoleVerified] = useState(false);
    const [verificationStatus, setVerificationStatus] = useState("pending");
    const [accountStatus, setAccountStatus] = useState("active");

    useEffect(() => {
        if (!user) return;

        setBasicForm({
            first_name: user.first_name || "",
            last_name: user.last_name || "",
            username: user.username || "",
            email: user.email || "",
            contact_number: user.contact_number || "",
            bio: user.bio || "",
        });

        setLocationForm({
            province_id: user.province_id || "",
            municipality_id: user.municipality_id || "",
            barangay_id: user.barangay_id || "",
        });

        setSystemRole(user.role || "resident");
        setOfficialRole(user.official_role || "");
        setOfficialRoleVerified(Boolean(user.official_role_verified));
        setVerificationStatus(user.verification_status || "pending");
        setAccountStatus(user.account_status || "active");
    }, [user]);

    const canEditBasicInfo = Boolean(permissions?.canEditBasicInfo);
    const canEditLocation = Boolean(permissions?.canEditLocation);
    const canEditSystemRole = Boolean(permissions?.canEditSystemRole);
    const canEditOfficialRole = Boolean(permissions?.canEditOfficialRole);
    const canEditVerification = Boolean(permissions?.canEditVerification);
    const canEditSensitiveFields = Boolean(permissions?.canEditSensitiveFields);
    const canSuspendUsers = Boolean(permissions?.canSuspendUsers);

    const locationSummary = useMemo(() => {
        return [user?.province_name, user?.municipality_name, user?.barangay_name]
            .filter(Boolean)
            .join(" / ");
    }, [user]);

    if (loading) {
        return <p className="muted-text">Loading user details...</p>;
    }

    if (!selectedUserId) {
        return (
            <div className="details-stack">
                <div className="detail-box detail-box--full">
                    <label>Select a user</label>
                    <p className="muted-text">
                        Choose a user from the table to view editable details and allowed actions.
                    </p>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="details-stack">
                <div className="detail-box detail-box--full">
                    <label>User details unavailable</label>
                    <p className="muted-text">No user data returned for this selection.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="details-stack">
            <div className="details-grid">
                <div className="detail-box">
                    <label>Full Name</label>
                    <p>{`${user.first_name || ""} ${user.last_name || ""}`.trim() || "—"}</p>
                </div>

                <div className="detail-box">
                    <label>Username</label>
                    <p>@{user.username || "—"}</p>
                </div>

                <div className="detail-box">
                    <label>System Role</label>
                    <p>{user.role || "resident"}</p>
                </div>

                <div className="detail-box">
                    <label>Verification Status</label>
                    <p>{user.verification_status || "pending"}</p>
                </div>

                <div className="detail-box detail-box--full">
                    <label>Location Scope</label>
                    <p>{locationSummary || "Not assigned"}</p>
                </div>
            </div>

            {canEditBasicInfo && (
                <div className="role-editor-box">
                    <h4>Basic Profile Editing</h4>

                    <div className="details-grid">
                        <div className="detail-box">
                            <label>First Name</label>
                            <input
                                className="admin-input"
                                value={basicForm.first_name}
                                onChange={(e) =>
                                    setBasicForm((prev) => ({
                                        ...prev,
                                        first_name: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="detail-box">
                            <label>Last Name</label>
                            <input
                                className="admin-input"
                                value={basicForm.last_name}
                                onChange={(e) =>
                                    setBasicForm((prev) => ({
                                        ...prev,
                                        last_name: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="detail-box">
                            <label>Username</label>
                            <input
                                className="admin-input"
                                value={basicForm.username}
                                onChange={(e) =>
                                    setBasicForm((prev) => ({
                                        ...prev,
                                        username: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="detail-box">
                            <label>Contact Number</label>
                            <input
                                className="admin-input"
                                value={basicForm.contact_number}
                                onChange={(e) =>
                                    setBasicForm((prev) => ({
                                        ...prev,
                                        contact_number: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        {canEditSensitiveFields && (
                            <div className="detail-box detail-box--full">
                                <label>Email</label>
                                <input
                                    className="admin-input"
                                    value={basicForm.email}
                                    onChange={(e) =>
                                        setBasicForm((prev) => ({
                                            ...prev,
                                            email: e.target.value,
                                        }))
                                    }
                                />
                            </div>
                        )}

                        <div className="detail-box detail-box--full">
                            <label>Bio</label>
                            <textarea
                                className="admin-textarea"
                                rows={3}
                                value={basicForm.bio}
                                onChange={(e) =>
                                    setBasicForm((prev) => ({
                                        ...prev,
                                        bio: e.target.value,
                                    }))
                                }
                            />
                        </div>
                    </div>

                    {onUpdateBasicInfo ? (
                        <button
                            type="button"
                            onClick={() => onUpdateBasicInfo(user.id, basicForm)}
                        >
                            Save Basic Info
                        </button>
                    ) : (
                        <p className="muted-text admin-hint-text">
                            Basic info editing is ready. Hook this to your backend update endpoint.
                        </p>
                    )}
                </div>
            )}

            {canEditLocation && (
                <div className="role-editor-box">
                    <h4>Scoped Location Editing</h4>

                    <div className="details-grid">
                        <div className="detail-box">
                            <label>Province ID</label>
                            <input
                                className="admin-input"
                                value={locationForm.province_id}
                                onChange={(e) =>
                                    setLocationForm((prev) => ({
                                        ...prev,
                                        province_id: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="detail-box">
                            <label>Municipality ID</label>
                            <input
                                className="admin-input"
                                value={locationForm.municipality_id}
                                onChange={(e) =>
                                    setLocationForm((prev) => ({
                                        ...prev,
                                        municipality_id: e.target.value,
                                    }))
                                }
                            />
                        </div>

                        <div className="detail-box detail-box--full">
                            <label>Barangay ID</label>
                            <input
                                className="admin-input"
                                value={locationForm.barangay_id}
                                onChange={(e) =>
                                    setLocationForm((prev) => ({
                                        ...prev,
                                        barangay_id: e.target.value,
                                    }))
                                }
                            />
                        </div>
                    </div>

                    {onUpdateLocation ? (
                        <button
                            type="button"
                            onClick={() => onUpdateLocation(user.id, locationForm)}
                        >
                            Save Location
                        </button>
                    ) : (
                        <p className="muted-text admin-hint-text">
                            Location editing is ready for scoped backend validation.
                        </p>
                    )}
                </div>
            )}

            <div className="role-editors-grid">
                {canEditSystemRole && (
                    <div className="role-editor-box">
                        <h4>System Role Management</h4>

                        <select
                            value={systemRole}
                            onChange={(e) => setSystemRole(e.target.value)}
                        >
                            {SYSTEM_ROLE_OPTIONS.map((role) => (
                                <option key={role} value={role}>
                                    {role}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={() => onUpdateSystemRole?.(systemRole)}
                        >
                            Save System Role
                        </button>
                    </div>
                )}

                {canEditOfficialRole && (
                    <div className="role-editor-box">
                        <h4>Official Role Management</h4>

                        <select
                            value={officialRole}
                            onChange={(e) => setOfficialRole(e.target.value)}
                        >
                            {OFFICIAL_ROLE_OPTIONS.map((role) => (
                                <option key={role || "none"} value={role}>
                                    {role || "None"}
                                </option>
                            ))}
                        </select>

                        <label className="checkbox-row">
                            <input
                                type="checkbox"
                                checked={officialRoleVerified}
                                onChange={(e) => setOfficialRoleVerified(e.target.checked)}
                            />
                            Official role verified
                        </label>

                        <button
                            type="button"
                            onClick={() =>
                                onUpdateOfficialRole?.(officialRole, officialRoleVerified)
                            }
                        >
                            Save Official Role
                        </button>
                    </div>
                )}

                {canEditVerification && (
                    <div className="role-editor-box">
                        <h4>Verification Status</h4>

                        <select
                            value={verificationStatus}
                            onChange={(e) => setVerificationStatus(e.target.value)}
                        >
                            {VERIFICATION_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>

                        {onUpdateVerificationStatus ? (
                            <button
                                type="button"
                                onClick={() =>
                                    onUpdateVerificationStatus(user.id, verificationStatus)
                                }
                            >
                                Save Verification Status
                            </button>
                        ) : (
                            <p className="muted-text admin-hint-text">
                                Connect this to approve/reject/request-update backend actions.
                            </p>
                        )}
                    </div>
                )}

                {canSuspendUsers && (
                    <div className="role-editor-box">
                        <h4>Account Status</h4>

                        <select
                            value={accountStatus}
                            onChange={(e) => setAccountStatus(e.target.value)}
                        >
                            {ACCOUNT_STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                    {status}
                                </option>
                            ))}
                        </select>

                        {onUpdateAccountStatus ? (
                            <button
                                type="button"
                                onClick={() => onUpdateAccountStatus(user.id, accountStatus)}
                            >
                                Save Account Status
                            </button>
                        ) : (
                            <p className="muted-text admin-hint-text">
                                Super-admin-only status controls are ready for backend wiring.
                            </p>
                        )}
                    </div>
                )}
            </div>

            <div className="detail-box detail-box--full">
                <label>Scope & Access Rules</label>
                <p>{scopeSummary?.helper || currentAdminRole}</p>
            </div>

            {history.length > 0 && (
                <div className="detail-box detail-box--full">
                    <label>Verification / Admin History</label>

                    <div className="simple-list">
                        {history.map((item) => (
                            <div key={item.id} className="simple-list-item">
                                <p>
                                    <strong>{item.action}</strong> by{" "}
                                    {item.reviewer_username || "reviewer"} ({item.reviewer_role})
                                </p>
                                {item.remarks ? <p>{item.remarks}</p> : null}
                                <small>{item.created_at}</small>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}