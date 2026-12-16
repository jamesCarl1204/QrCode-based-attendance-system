import { useMemo, useState } from 'react';
import s from '../styles/Portal.module.css';

const PER_PAGE = 10;

const STATUS_LABEL = { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' };
const STATUS_PILL = { pending: s.dtPillPending, approved: s.dtPillApproved, rejected: s.dtPillRejected };
// Pending lumalabas sa taas kapag status ang sini-sort
const STATUS_ORDER = { pending: 0, approved: 1, rejected: 2 };

const initials = (name = '') =>
  name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?';

const sortValue = (r, field) =>
  (field === 'status' ? (STATUS_ORDER[r.status] ?? 9) : String(r[field] || '').toLowerCase());

// columns: [{ key, label, sortable?, type? }]   type: 'person' | 'mono' | 'status' | (default text)
// rows: objects with `id` + the keys above (person type uses row.name + row.email)
// statusFilter: true -> shows All / Pending / Approved tabs + "awaiting approval" banner
export default function DataTable({
  columns, rows, searchKeys, placeholder, onView, onDelete, onStatus, emptyText,
  statusFilter = false, description = '', noun = 'record',
}) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState({ field: statusFilter ? 'status' : 'name', dir: 'asc' });
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');

  const counts = useMemo(() => {
    const c = { all: rows.length, pending: 0, approved: 0, rejected: 0 };
    rows.forEach((r) => { if (r.status in c && r.status !== 'all') c[r.status] += 1; });
    return c;
  }, [rows]);

  const tabs = [
    { key: 'all', label: 'All', dot: '' },
    { key: 'pending', label: 'Pending', dot: 'dtDotPending' },
    { key: 'approved', label: 'Approved', dot: 'dtDotApproved' },
    ...(counts.rejected > 0 ? [{ key: 'rejected', label: 'Rejected', dot: 'dtDotRejected' }] : []),
  ];
  // kung nawala ang tab (hal. nag-delete ng huling rejected), balik sa All
  const activeFilter = statusFilter && tabs.some((t) => t.key === filter) ? filter : 'all';

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = rows;
    if (statusFilter && activeFilter !== 'all') list = list.filter((r) => r.status === activeFilter);
    if (needle) list = list.filter((r) => searchKeys.some((k) => String(r[k] || '').toLowerCase().includes(needle)));
    list = [...list];
    list.sort((a, b) => {
      const av = sortValue(a, sort.field);
      const bv = sortValue(b, sort.field);
      if (av !== bv) return (av < bv ? -1 : 1) * (sort.dir === 'asc' ? 1 : -1);
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
    return list;
  }, [rows, q, sort, searchKeys, statusFilter, activeFilter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const pageRows = filtered.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);

  const toggleSort = (field) =>
    setSort((p) => (p.field === field ? { field, dir: p.dir === 'asc' ? 'desc' : 'asc' } : { field, dir: 'asc' }));

  const renderCell = (c, r) => {
    if (c.type === 'person') {
      return (
        <div className={s.dtPerson}>
          <span className={`${s.dtAvatar} ${r.status === 'pending' ? s.dtAvatarPending : ''}`}>{initials(r.name)}</span>
          <div className={s.dtPersonText}>
            <strong>{r.name || '—'}</strong>
            <span>{r.email || '—'}</span>
          </div>
        </div>
      );
    }
    if (c.type === 'mono') return r[c.key] ? <span className={s.dtIdPill}>{r[c.key]}</span> : '—';
    if (c.type === 'status') {
      const st = r[c.key];
      return st ? <span className={`${s.dtPill} ${STATUS_PILL[st] || ''}`}>{STATUS_LABEL[st] || st}</span> : '—';
    }
    return r[c.key] || '—';
  };

  const showBanner = statusFilter && counts.pending > 0;

  return (
    <>
      {(description || showBanner) && (
        <div className={s.dtHead}>
          <p className={s.dtDesc}>{description}</p>
          {showBanner && (
            <span className={s.dtBanner}>
              <span className={s.dtBannerDot} />
              {counts.pending} {noun}{counts.pending === 1 ? '' : 's'} awaiting approval
            </span>
          )}
        </div>
      )}

      <div className={s.dtToolbar}>
        <div className={s.dtSearch}>
          <i className={`fa-solid fa-magnifying-glass ${s.dtSearchIcon}`} />
          <input placeholder={placeholder} value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </div>
        {statusFilter && (
          <div className={s.dtTabs} role="tablist">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={activeFilter === t.key}
                className={`${s.dtTab} ${activeFilter === t.key ? s.dtTabActive : ''}`}
                onClick={() => { setFilter(t.key); setPage(1); }}
              >
                {t.dot && <span className={`${s.dtTabDot} ${s[t.dot]}`} />}
                {t.label} ({counts[t.key]})
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={s.dtCard}>
        <div className={s.dtScroll}>
          <table className={s.dtTable}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className={c.sortable ? s.dtSortable : ''} onClick={c.sortable ? () => toggleSort(c.key) : undefined}>
                    {c.label}{sort.field === c.key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}
                  </th>
                ))}
                <th className={s.dtThRight}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length === 0 && (
                <tr><td colSpan={columns.length + 1} className={s.mutedText} style={{ padding: 24 }}>{emptyText}</td></tr>
              )}
              {pageRows.map((r) => (
                <tr key={r.id} className={r.status === 'pending' ? s.dtRowPending : ''}>
                  {columns.map((c) => <td key={c.key}>{renderCell(c, r)}</td>)}
                  <td>
                    <div className={s.dtActions}>
                      {onStatus && r.status === 'pending' && (
                        <>
                          <button className={`${s.dtBtn} ${s.dtBtnApprove}`} onClick={() => onStatus(r, 'approved')}>
                            <i className="fa-solid fa-check" /> Approve
                          </button>
                          <button className={`${s.dtBtn} ${s.dtBtnReject}`} onClick={() => onStatus(r, 'rejected')}>Reject</button>
                        </>
                      )}
                      <button className={s.dtBtn} onClick={() => onView(r)}>View</button>
                      <button className={`${s.dtBtn} ${s.dtBtnDelete}`} onClick={() => onDelete(r)}>
                        <i className="fa-regular fa-trash-can" /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={s.dtPager}>
          <span>{filtered.length === 0 ? '0 results' : `Page ${cur} of ${pages} · ${filtered.length} result${filtered.length === 1 ? '' : 's'}`}</span>
          <div className={s.dtPagerBtns}>
            <button className={s.dtBtn} disabled={cur <= 1} onClick={() => setPage(cur - 1)}>‹ Prev</button>
            <button className={s.dtBtn} disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next ›</button>
          </div>
        </div>
      </div>
    </>
  );
}