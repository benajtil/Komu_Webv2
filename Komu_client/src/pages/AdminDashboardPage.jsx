import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import DashboardStatsCards from "../components/admin/DashboardStatsCards";
import LocationStatsTables from "../components/admin/LocationStatsTables";
import UsersTable from "../components/admin/UsersTable";
import UserDetailsPanel from "../components/admin/UserDetailsPanel";
import {
    getDashboardStats,
    getUsersList,
    getAdminUserDetails,
    updateSystemRole,
    updateOfficialRole,
    updateUserBasicInfo,
    updateUserLocation,
    updateUserAccountStatus,
    updateUserVerificationStatus,
} from "../services/adminService";
import "../assets/admin-dashboard.css";

const VERIFICATION_STATUS_OPTIONS = [
    { value: "", label: "All Verification Status" },
    { value: "approved", label: "approved" },
    { value: "pending", label: "pending" },
    { value: "rejected", label: "rejected" },
    { value: "request_update", label: "request_update" },
];

const SYSTEM_ROLE_OPTIONS = [
    { value: "", label: "All System Roles" },
    { value: "resident", label: "resident" },
    { value: "barangay_admin", label: "barangay_admin" },
    { value: "municipal_admin", label: "municipal_admin" },
    { value: "super_admin", label: "super_admin" },
];

const OFFICIAL_ROLE_OPTIONS = [
    { value: "", label: "All Official Roles" },
    { value: "barangay_captain", label: "barangay_captain" },
    { value: "barangay_kagawad", label: "barangay_kagawad" },
    { value: "barangay_secretary", label: "barangay_secretary" },
    { value: "barangay_treasurer", label: "barangay_treasurer" },
    { value: "sk_chairperson", label: "sk_chairperson" },
    { value: "sk_kagawad", label: "sk_kagawad" },
    { value: "mayor", label: "mayor" },
    { value: "vice_mayor", label: "vice_mayor" },
    { value: "councilor", label: "councilor" },
    { value: "governor", label: "governor" },
    { value: "vice_governor", label: "vice_governor" },
    { value: "provincial_board_member", label: "provincial_board_member" },
];

export default function AdminDashboardPage() {
    const { user } = useAuth();

    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [userDetails, setUserDetails] = useState(null);

    const [loadingStats, setLoadingStats] = useState(true);
    const [loadingUsers, setLoadingUsers] = useState(true);
    const [loadingDetails, setLoadingDetails] = useState(false);
    const [submittingAction, setSubmittingAction] = useState(false);

    const [pageError, setPageError] = useState("");

    const [filters, setFilters] = useState({
        search: "",
        verification_status: "",
        role: "",
        official_role: "",
    });

    const isSuperAdmin = user?.role === "super_admin";
    const isMunicipalAdmin = user?.role === "municipal_admin";
    const isBarangayAdmin = user?.role === "barangay_admin";

    const permissions = useMemo(() => {
        return {
            canViewGlobalStats: isSuperAdmin,
            canViewProvinceStats: isSuperAdmin,
            canViewMunicipalityStats: isSuperAdmin || isMunicipalAdmin,
            canViewBarangayStats: true,

            canEditBasicInfo: true,
            canEditOfficialRole: true,
            canEditVerification: true,

            canEditLocation: isSuperAdmin || isMunicipalAdmin,
            canEditSensitiveFields: isSuperAdmin,
            canEditSystemRole: isSuperAdmin,
            canSuspendUsers: isSuperAdmin,

            canPromoteBarangayAdmin: isSuperAdmin || isMunicipalAdmin,
            canPromoteMunicipalAdmin: isSuperAdmin,
            canPromoteSuperAdmin: isSuperAdmin,
        };
    }, [isSuperAdmin, isMunicipalAdmin]);

    const scopeSummary = useMemo(() => {
        if (isSuperAdmin) {
            return {
                label: "Global Access",
                helper: "You can manage all users, all locations, role promotion, and global dashboards.",
            };
        }

        if (isMunicipalAdmin) {
            return {
                label: "Municipality Access",
                helper: "You can manage users within your municipality and hide super-admin-only controls.",
            };
        }

        if (isBarangayAdmin) {
            return {
                label: "Barangay Access",
                helper: "You can manage users inside your barangay and only see barangay-level actions.",
            };
        }

        return {
            label: "Restricted Access",
            helper: "You should not have access to this page.",
        };
    }, [isSuperAdmin, isMunicipalAdmin, isBarangayAdmin]);

    const scopedOverview = useMemo(() => {
        const approvedCount = users.filter(
            (item) => item.verification_status === "approved"
        ).length;
        const pendingCount = users.filter(
            (item) => item.verification_status === "pending"
        ).length;
        const officialCount = users.filter((item) => item.official_role).length;
        const adminCount = users.filter((item) =>
            ["barangay_admin", "municipal_admin", "super_admin"].includes(item.role)
        ).length;

        return {
            totalUsers: users.length,
            approvedUsers: approvedCount,
            pendingUsers: pendingCount,
            officialUsers: officialCount,
            adminUsers: adminCount,
        };
    }, [users]);

    const loadStats = useCallback(async () => {
        if (!permissions.canViewGlobalStats) {
            setStats(null);
            setLoadingStats(false);
            return;
        }

        setLoadingStats(true);
        setPageError("");

        try {
            const result = await getDashboardStats();
            if (result.success) {
                setStats(result.data);
            } else {
                setPageError(result.message || "Failed to load dashboard stats.");
            }
        } catch (error) {
            setPageError(error?.message || "Failed to load dashboard stats.");
        } finally {
            setLoadingStats(false);
        }
    }, [permissions.canViewGlobalStats]);

    const loadUsers = useCallback(
        async (customFilters = filters) => {
            setLoadingUsers(true);
            setPageError("");

            try {
                const result = await getUsersList(customFilters);
                if (result.success) {
                    setUsers(result.data || []);
                } else {
                    setUsers([]);
                    setPageError(result.message || "Failed to load users.");
                }
            } catch (error) {
                setUsers([]);
                setPageError(error?.message || "Failed to load users.");
            } finally {
                setLoadingUsers(false);
            }
        },
        [filters]
    );
    const handleUpdateBasicInfo = async (userId, payload) => {
        setSubmittingAction(true);
        try {
            const result = await updateUserBasicInfo(userId, payload);
            alert(result.message);

            if (result.success) {
                await refreshAll();
            }
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleUpdateLocation = async (userId, payload) => {
        setSubmittingAction(true);
        try {
            const result = await updateUserLocation(userId, payload);
            alert(result.message);

            if (result.success) {
                await refreshAll();
            }
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleUpdateAccountStatus = async (userId, accountStatus) => {
        setSubmittingAction(true);
        try {
            const result = await updateUserAccountStatus(userId, accountStatus);
            alert(result.message);

            if (result.success) {
                await refreshAll();
            }
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleUpdateVerificationStatus = async (userId, verificationStatus) => {
        setSubmittingAction(true);
        try {
            const result = await updateUserVerificationStatus(userId, verificationStatus);
            alert(result.message);

            if (result.success) {
                await refreshAll();
            }
        } finally {
            setSubmittingAction(false);
        }
    };
    const handleSelectUser = useCallback(async (userId) => {
        setSelectedUserId(userId);
        setLoadingDetails(true);
        setPageError("");
        setUserDetails(null);

        try {
            const result = await getAdminUserDetails(userId);

            if (!result.success) {
                setUserDetails(null);
                setPageError(result.message || "Failed to load user details.");
                return;
            }

            const normalized =
                result.data?.user
                    ? result.data
                    : result.data
                        ? { user: result.data, history: [] }
                        : null;

            if (!normalized?.user) {
                setUserDetails(null);
                setPageError("User details response is empty or invalid.");
                return;
            }

            setUserDetails(normalized);
        } catch (error) {
            setUserDetails(null);
            setPageError(error?.message || "Failed to load user details.");
        } finally {
            setLoadingDetails(false);
        }
    }, []);

    useEffect(() => {
        loadStats();
        loadUsers();
    }, [loadStats, loadUsers]);

    const handleFilterChange = (e) => {
        const { name, value } = e.target;
        setFilters((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const applyFilters = () => {
        loadUsers(filters);
    };

    const resetFilters = () => {
        const cleared = {
            search: "",
            verification_status: "",
            role: "",
            official_role: "",
        };
        setFilters(cleared);
        loadUsers(cleared);
    };

    const refreshAll = async () => {
        await Promise.all([loadStats(), loadUsers()]);
        if (selectedUserId) {
            await handleSelectUser(selectedUserId);
        }
    };

    const handleUpdateSystemRole = async (role) => {
        if (!selectedUserId || !permissions.canEditSystemRole) return;

        setSubmittingAction(true);
        try {
            const result = await updateSystemRole(selectedUserId, role);
            alert(result.message);

            if (result.success) {
                await refreshAll();
            }
        } finally {
            setSubmittingAction(false);
        }
    };

    const handleUpdateOfficialRole = async (officialRole, officialRoleVerified) => {
        if (!selectedUserId || !permissions.canEditOfficialRole) return;

        setSubmittingAction(true);
        try {
            const result = await updateOfficialRole(
                selectedUserId,
                officialRole,
                officialRoleVerified
            );
            alert(result.message);

            if (result.success) {
                await refreshAll();
            }
        } finally {
            setSubmittingAction(false);
        }
    };


    return (
        <div className="admin-dashboard-page">
            <div className="admin-page-header admin-page-header--split">
                <div>
                    <h1>Admin Dashboard</h1>
                    <p>
                        Scoped user management, role updates, verification handling,
                        and community administration.
                    </p>
                </div>

                <div className="admin-page-actions">
                    <span
                        className={`admin-role-chip admin-role-chip--${user?.role || "resident"}`}
                    >
                        {scopeSummary.label}
                    </span>

                    <button
                        type="button"
                        className="secondary-btn"
                        onClick={refreshAll}
                    >
                        Refresh
                    </button>
                </div>
            </div>

            <div className="admin-scope-banner">
                <strong>{scopeSummary.label}</strong>
                <span>{scopeSummary.helper}</span>
            </div>

            {pageError ? (
                <div className="admin-card admin-card--error">
                    <p>{pageError}</p>
                </div>
            ) : null}

            {permissions.canViewGlobalStats ? (
                loadingStats ? (
                    <div className="admin-card">
                        <p className="muted-text">Loading dashboard stats...</p>
                    </div>
                ) : (
                    <>
                        <DashboardStatsCards summary={stats?.summary} />
                        <LocationStatsTables
                            usersByProvince={
                                permissions.canViewProvinceStats
                                    ? stats?.users_by_province || []
                                    : []
                            }
                            usersByMunicipality={
                                permissions.canViewMunicipalityStats
                                    ? stats?.users_by_municipality || []
                                    : []
                            }
                            usersByBarangay={
                                permissions.canViewBarangayStats
                                    ? stats?.users_by_barangay || []
                                    : []
                            }
                        />
                    </>
                )
            ) : (
                <div className="overview-grid">
                    <div className="overview-card">
                        <span className="overview-card__label">Scoped Users</span>
                        <strong className="overview-card__value">
                            {scopedOverview.totalUsers}
                        </strong>
                    </div>

                    <div className="overview-card">
                        <span className="overview-card__label">Approved</span>
                        <strong className="overview-card__value">
                            {scopedOverview.approvedUsers}
                        </strong>
                    </div>

                    <div className="overview-card">
                        <span className="overview-card__label">Pending</span>
                        <strong className="overview-card__value">
                            {scopedOverview.pendingUsers}
                        </strong>
                    </div>

                    <div className="overview-card">
                        <span className="overview-card__label">Officials</span>
                        <strong className="overview-card__value">
                            {scopedOverview.officialUsers}
                        </strong>
                    </div>
                </div>
            )}

            <div className="admin-card">
                <div className="admin-card__header">
                    <div>
                        <h3>User Filters</h3>
                        <p className="admin-subtitle">
                            Filter users by role, official position, and verification status.
                        </p>
                    </div>
                </div>

                <div className="admin-filters-grid">
                    <input
                        type="text"
                        name="search"
                        placeholder="Search name, username, or email..."
                        value={filters.search}
                        onChange={handleFilterChange}
                    />

                    <select
                        name="verification_status"
                        value={filters.verification_status}
                        onChange={handleFilterChange}
                    >
                        {VERIFICATION_STATUS_OPTIONS.map((option) => (
                            <option key={option.value || "all"} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <select
                        name="role"
                        value={filters.role}
                        onChange={handleFilterChange}
                    >
                        {SYSTEM_ROLE_OPTIONS.map((option) => (
                            <option key={option.value || "all"} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>

                    <select
                        name="official_role"
                        value={filters.official_role}
                        onChange={handleFilterChange}
                    >
                        {OFFICIAL_ROLE_OPTIONS.map((option) => (
                            <option key={option.value || "all"} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="admin-filter-actions">
                    <button type="button" onClick={applyFilters}>
                        Apply Filters
                    </button>
                    <button type="button" className="secondary-btn" onClick={resetFilters}>
                        Reset
                    </button>
                </div>
            </div>

            <div className="admin-main-layout">
                <section className="admin-left">
                    <div className="admin-card">
                        <div className="admin-card__header">
                            <div>
                                <h3>Scoped User Directory</h3>
                                <p className="admin-subtitle">
                                    Select a user to view editable details and allowed actions.
                                </p>
                            </div>

                            <span className="admin-counter-chip">
                                {loadingUsers ? "Loading..." : `${users.length} users`}
                            </span>
                        </div>

                        <UsersTable
                            users={users}
                            loading={loadingUsers}
                            selectedUserId={selectedUserId}
                            onSelectUser={handleSelectUser}
                            permissions={permissions}
                            currentAdminRole={user?.role}
                            scopeSummary={scopeSummary}
                        />
                    </div>
                </section>

                <aside className="admin-right">
                    <div className="admin-card">
                        <div className="admin-card__header">
                            <div>
                                <h3>User Details & Editing</h3>
                                <p className="admin-subtitle">
                                    Lower admins only see scoped controls. Super admin sees full controls.
                                </p>
                            </div>

                            {submittingAction ? (
                                <span className="admin-counter-chip">Saving...</span>
                            ) : null}
                        </div>

                        <UserDetailsPanel
                            userDetails={userDetails}
                            loading={loadingDetails}
                            onUpdateSystemRole={handleUpdateSystemRole}
                            onUpdateOfficialRole={handleUpdateOfficialRole}
                            onUpdateBasicInfo={handleUpdateBasicInfo}
                            onUpdateLocation={handleUpdateLocation}
                            onUpdateAccountStatus={handleUpdateAccountStatus}
                            onUpdateVerificationStatus={handleUpdateVerificationStatus}
                            permissions={permissions}
                            currentAdminRole={user?.role}
                            scopeSummary={scopeSummary}
                            selectedUserId={selectedUserId}
                        />
                    </div>

                    <div className="admin-card admin-card--tips">
                        <div className="admin-card__header">
                            <h3>Suggested Dashboard Features</h3>
                        </div>

                        <div className="admin-feature-list">
                            <div className="admin-feature-item">
                                <strong>Editable profile fields</strong>
                                <span>
                                    First name, last name, username, contact number, and bio.
                                </span>
                            </div>

                            <div className="admin-feature-item">
                                <strong>Scoped location editor</strong>
                                <span>
                                    Municipal admin can reassign barangay inside the same municipality.
                                </span>
                            </div>

                            <div className="admin-feature-item">
                                <strong>Account status actions</strong>
                                <span>
                                    Active, suspended, banned. Super admin only.
                                </span>
                            </div>

                            <div className="admin-feature-item">
                                <strong>Verification tools</strong>
                                <span>
                                    Approve, reject, request update, and view verification history.
                                </span>
                            </div>

                            <div className="admin-feature-item">
                                <strong>Audit trail</strong>
                                <span>
                                    Show who changed role, official title, or status and when.
                                </span>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}