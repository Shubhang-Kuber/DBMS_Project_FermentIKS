export const Status = ({ value }) => <span className={`status status-${value}`}>{value}</span>;
export const ErrorMsg = ({ error }) => (error ? <div className="error">{error}</div> : null);
export const fmtDate = (d) => (d ? String(d).slice(0, 10) : '—');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString() : '—');
export const dash = (v) => (v === null || v === undefined || v === '' ? '—' : v);
