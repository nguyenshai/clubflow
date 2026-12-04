// TEMPORARY stand-in for Hải's client base (decision P7), by Trung. Replace with Hải's file.
// Breadcrumb → <h1> with an optional pill → muted meta line; `actions` sit on the right from 768 px.
import { Link } from 'react-router-dom';

export default function PageHeader({ crumbs, title, badge, meta, actions }) {
  return (
    <div className="cf-page-header d-flex flex-column flex-md-row align-items-md-start justify-content-between gap-3 mb-4">
      <div className="cf-min-0">
        {crumbs?.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb mb-2">
              {crumbs.map((c, i) => (
                <li
                  key={c.label}
                  className={`breadcrumb-item${i === crumbs.length - 1 ? ' active' : ''}`}
                  aria-current={i === crumbs.length - 1 ? 'page' : undefined}
                >
                  {c.to && i < crumbs.length - 1 ? <Link to={c.to}>{c.label}</Link> : c.label}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <div className="d-flex flex-wrap align-items-center gap-2">
          <h1 className="mb-0">{title}</h1>
          {badge}
        </div>
        {meta && <p className="cf-muted mb-0 mt-2">{meta}</p>}
      </div>
      {actions && <div className="d-flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
