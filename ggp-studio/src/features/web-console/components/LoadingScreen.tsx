import { BsShieldLockFill } from "react-icons/bs";

type LoadingScreenProps = {
    title: string;
    description: string;
    eyebrow?: string;
};

export function LoadingScreen({
    title,
    description,
    eyebrow = "TREINO SYSTEM",
}: LoadingScreenProps) {
    return (
        <main className="ui-loading-screen" aria-busy="true">
            <section className="ui-loading-card" role="status" aria-live="polite">
                <div className="ui-loading-visual" aria-hidden="true">
                    <span className="ui-loading-orbit ui-loading-orbit--outer" />
                    <span className="ui-loading-orbit ui-loading-orbit--inner" />
                    <span className="ui-loading-core"><BsShieldLockFill /></span>
                </div>

                <p className="ui-loading-eyebrow">{eyebrow}</p>
                <h1 className="ui-loading-title">{title}</h1>
                <p className="ui-loading-description">{description}</p>

                <div className="ui-loading-track" aria-hidden="true"><span /></div>
                <div className="ui-loading-dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                </div>
                <p className="ui-loading-footnote">Isso pode levar alguns segundos.</p>
            </section>
        </main>
    );
}
