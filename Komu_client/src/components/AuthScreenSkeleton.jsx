import "../assets/auth-loading.css";

export default function AuthScreenSkeleton() {
    return (
        <div className="auth-loading-page">
            <div className="auth-loading-card">
                <div className="auth-loading-line auth-loading-line--title" />
                <div className="auth-loading-line auth-loading-line--input" />
                <div className="auth-loading-line auth-loading-line--input" />
                <div className="auth-loading-line auth-loading-line--button" />
            </div>
        </div>
    );
}