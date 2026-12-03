/**
 * StatusBanner: loading spinner or error message.
 * Props: status, error, onRetry
 */
export default function StatusBanner({ status, error, onRetry }) {
  if (status === 'loading') {
    return (
      <div className="status status--loading" role="status">
        <span className="spinner" aria-hidden="true" /> Loading weather…
      </div>
    );
  }
  if (status === 'error') {
    return (
      <div className="status status--error" role="alert">
        <span>⚠️ {error}</span>
        {onRetry && (
          <button type="button" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    );
  }
  return null;
}
