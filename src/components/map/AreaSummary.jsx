
export default function AreaSummary({ summary }) {
    return (
        <div className={`area-summary ${summary.tone}`}>
            {summary.text}
        </div>
    );
}
