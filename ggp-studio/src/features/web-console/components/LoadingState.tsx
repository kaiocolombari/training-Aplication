type LoadingStateProps = {
    label: string;
    className?: string;
};

export function LoadingState({ label, className = "" }: LoadingStateProps) {
    return (
        <div role="status" aria-live="polite" aria-busy="true" className={`ui-loading-state ${className}`.trim()}>
            <span className="ui-loading-mini" aria-hidden="true"><span /></span>
            <span>{label}</span>
            <span className="ui-loading-dots ui-loading-dots--inline" aria-hidden="true"><span /><span /><span /></span>
        </div>
    );
}
