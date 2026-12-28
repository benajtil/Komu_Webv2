const getStatusClass = (status) => {
    switch (status) {
        case "approved":
            return "status-chip status-chip--approved";
        case "pending":
            return "status-chip status-chip--pending";
        case "rejected":
            return "status-chip status-chip--rejected";
        case "request_update":
            return "status-chip status-chip--request-update";
        default:
            return "status-chip";
    }
};

export default function UsersTable({
    users = [],
    loading = false,
    selectedUserId = null,
    onSelectUser,
    permissions,
    currentAdminRole,
    scopeSummary,
}) {
    if (loading) {
        return (
            <div className="users-table-wrap">
                <p className="muted-text">Loading users...</p>
            </div>
        );
    }

    if (!users.length) {
        return (
            <div className="users-table-wrap">
                <p className="muted-text">No users found for your current scope.</p>
            </div>
        );
    }

    return (
        <div className="users-table-wrap">
            <table className="users-table">
                <thead>
                    <tr>
                        <th>User</th>
                        <th>System Role</th>
                        <th>Official Role</th>
                        <th>Verification</th>
                        <th>Scope</th>
                    </tr>
                </thead>

                <tbody>
                    {users.map((item) => {
                        const fullName =
                            `${item.first_name || ""} ${item.last_name || ""}`.trim() ||
                            item.username ||
                            "User";

                        const scopeLabel =
                            item.barangay_name ||
                            item.municipality_name ||
                            item.province_name ||
                            "Unassigned";

                        return (
                            <tr
                                key={item.id}
                                className={selectedUserId === item.id ? "active-row" : ""}
                                onClick={() => onSelectUser?.(item.id)}
                            >
                                <td>
                                    <div className="user-cell">
                                        <div className="user-cell__avatar">
                                            {(item.first_name?.charAt(0) || "")}
                                            {(item.last_name?.charAt(0) || item.username?.charAt(0) || "")}
                                        </div>

                                        <div className="user-cell__meta">
                                            <strong>{fullName}</strong>
                                            <span>@{item.username}</span>
                                        </div>
                                    </div>
                                </td>

                                <td>
                                    <span className={`role-pill role-pill--${item.role || "resident"}`}>
                                        {item.role || "resident"}
                                    </span>
                                </td>

                                <td>{item.official_role || "—"}</td>

                                <td>
                                    <span className={getStatusClass(item.verification_status)}>
                                        {item.verification_status || "unknown"}
                                    </span>
                                </td>

                                <td>{scopeLabel}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <div className="admin-table-footer">
                <span className="muted-text">
                    {users.length} visible user{users.length !== 1 ? "s" : ""}
                </span>

                <span className="muted-text">
                    {scopeSummary?.label || currentAdminRole}
                </span>
            </div>
        </div>
    );
}