import "../../assets/feed-layout.css";

export default function PageShell({ left, main, right }) {
    return (
        <div className="page-shell">
            {left ? <aside className="page-shell__left">{left}</aside> : null}
            <section className="page-shell__main">{main}</section>
            {right ? <aside className="page-shell__right">{right}</aside> : null}
        </div>
    );
}