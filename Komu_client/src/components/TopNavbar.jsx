import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useRef, useState } from "react";
import logo from "../assets/images/O.png";
import "../assets/top-navbar.css";
import SearchBar from "./SearchBar";
import {
    MdOutlineHome,
    MdOutlineNotifications,
    MdOutlineAdminPanelSettings,
    MdOutlineDomainVerification,
    MdOutlineSettings,
    MdOutlinePrivacyTip,
    MdOutlinePerson,
    MdKeyboardArrowDown,
} from "react-icons/md";
import { FaRegEnvelope } from "react-icons/fa";
import { LuLogOut } from "react-icons/lu";
import { officialRoleMeta } from "../utils/officialRoleMeta";

const API_BASE_URL = "http://localhost:8000";

const TopNavbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const [menuOpen, setMenuOpen] = useState(false);
    const dropdownRef = useRef(null);

    const badge =
        user?.official_role &&
            user?.official_role_verified &&
            officialRoleMeta[user.official_role]
            ? officialRoleMeta[user.official_role]
            : null;

    const canAccessAdminDashboard =
        user &&
        ["super_admin", "municipal_admin", "barangay_admin"].includes(user.role);

    const canAccessVerification =
        user &&
        ["barangay_admin", "municipal_admin", "super_admin"].includes(user.role);

    const handleLogout = async () => {
        try {
            const result = await logout();
            alert(result?.message || "Logged out successfully.");
            navigate("/login");
        } catch (error) {
            console.error("Logout failed:", error);
            alert("Failed to logout.");
        }
    };

    const handleNavigate = (path) => {
        setMenuOpen(false);
        navigate(path);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const fullName =
        user?.first_name && user?.last_name
            ? `${user.first_name} ${user.last_name}`
            : user?.username || "User";

    const userInitial = fullName.charAt(0).toUpperCase();

    return (
        <header className="top-navbar">
            <div className="top-navbar-left">
                <NavLink to="/feed" className="brand-wrap">
                    <img src={logo} alt="KOMU Logo" className="brand-logo" />
                    <span className="brand-text">KOMU</span>
                </NavLink>
            </div>

            <div className="top-navbar-center">
                <SearchBar />
            </div>

            <div className="top-navbar-right">
                <NavLink to="/feed" className="nav-icon-link">
                    <MdOutlineHome size={24} />
                </NavLink>

                <NavLink to="/messages" className="nav-icon-link">
                    <FaRegEnvelope size={22} />
                </NavLink>

                <NavLink to="/notifications" className="nav-icon-link">
                    <MdOutlineNotifications size={24} />
                </NavLink>

                <div className="profile-dropdown-wrapper" ref={dropdownRef}>
                    <button
                        type="button"
                        className="profile-dropdown-button"
                        onClick={() => setMenuOpen((prev) => !prev)}
                    >
                        {user?.profile_picture_url ? (
                            <img
                                src={`${API_BASE_URL}${user.profile_picture_url}`}
                                alt={fullName}
                                className="profile-avatar-image"
                            />
                        ) : (
                            <div className="profile-avatar">
                                {user?.first_name?.charAt(0)}
                                {user?.last_name?.charAt(0)}
                            </div>
                        )}

                        <div className="profile-info">
                            <span className="profile-name">{fullName}</span>
                            {badge && <span className="profile-role-badge">{badge.label}</span>}
                        </div>

                        <MdKeyboardArrowDown
                            size={20}
                            className={`dropdown-arrow ${menuOpen ? "open" : ""}`}
                        />
                    </button>

                    {menuOpen && (
                        <div className="profile-dropdown-menu">
                            <div className="dropdown-user-preview">
                                {user?.profile_picture_url ? (
                                    <img
                                        src={`${API_BASE_URL}${user.profile_picture_url}`}
                                        alt={fullName}
                                        className="dropdown-avatar-image"
                                    />
                                ) : (
                                    <div className="dropdown-avatar-large">{userInitial}</div>
                                )}

                                <div>
                                    <p className="dropdown-user-name">{fullName}</p>
                                    <p className="dropdown-user-username">@{user?.username}</p>
                                </div>
                            </div>

                            <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => handleNavigate("/profile")}
                            >
                                <MdOutlinePerson size={20} />
                                <span>Profile</span>
                            </button>

                            <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => handleNavigate("/profile/settings")}
                            >
                                <MdOutlineSettings size={20} />
                                <span>Settings</span>
                            </button>

                            <button
                                type="button"
                                className="dropdown-item"
                                onClick={() => handleNavigate("/profile/settings")}
                            >
                                <MdOutlinePrivacyTip size={20} />
                                <span>Privacy</span>
                            </button>

                            {canAccessVerification && (
                                <button
                                    type="button"
                                    className="dropdown-item"
                                    onClick={() => handleNavigate("/verification")}
                                >
                                    <MdOutlineDomainVerification size={20} />
                                    <span>Verification</span>
                                </button>
                            )}

                            {canAccessAdminDashboard && (
                                <button
                                    type="button"
                                    className="dropdown-item"
                                    onClick={() => handleNavigate("/admin-dashboard")}
                                >
                                    <MdOutlineAdminPanelSettings size={20} />
                                    <span>Admin Dashboard</span>
                                </button>
                            )}

                            <div className="dropdown-divider"></div>

                            <button
                                type="button"
                                className="dropdown-item logout-item"
                                onClick={handleLogout}
                            >
                                <LuLogOut size={20} />
                                <span>Logout</span>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
};

export default TopNavbar;