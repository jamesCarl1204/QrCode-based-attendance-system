import { useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';
import s from '../../styles/Portal.module.css';

const STATUS = {
  pending: { label: 'Pending Approval', cls: 'infoBadgePending' },
  approved: { label: 'Approved', cls: 'infoBadgeApproved' },
  rejected: { label: 'Rejected', cls: 'infoBadgeRejected' },
};

const initials = (name = '') =>
  name.split(' ').filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || '?';

// "2026-12-07 18:06:18" -> "Dec 7, 2026 · 6:06 PM"
function fmtDate(v) {
  if (!v) return '—';
  const d = new Date(String(v).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(v);
  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  return `${date} · ${time}`;
}

export default function InfoModal({ item, eyebrow, idLabel, idKey, onClose, onStatus }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [acting, setActing] = useState('');

  const isStudent = item?.hasDocument !== undefined;
  const st = STATUS[item?.status];

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(String(item[idKey] || ''));
      toast(`${idLabel} copied.`);
    } catch {
      toast('Could not copy.', 'error');
    }
  };

  const viewDocument = async () => {
    const w = window.open('', '_blank'); // open first so the popup isn't blocked
    setLoading(true);
    try {
      const d = await api(`/api/admin/students/${item.id}/document`);
      if (!d.success) { w?.close(); toast(d.generalError || 'Could not load the document.', 'error'); return; }
      if (w) w.location.href = d.url; else window.location.href = d.url;
    } catch {
      w?.close();
      toast('Something went wrong. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const act = async (status) => {
    setActing(status);
    try { await onStatus(item, status); } finally { setActing(''); }
    onClose();
  };

  return (
    <Modal open={!!item} onClose={onClose} wide>
      {item && (
        <>
          <div className={s.infoHead}>
            <div className={s.infoAvatar}>{initials(item.name)}</div>
            <div className={s.infoHeadText}>
              <p className={s.infoEyebrow}>{eyebrow}</p>
              <h3 className={s.infoName}>{item.name}</h3>
              {isStudent && st && <span className={`${s.infoBadge} ${s[st.cls]}`}>{st.label}</span>}
            </div>
            <button className={s.modalClose} onClick={onClose} aria-label="Close">&times;</button>
          </div>

          <div className={s.infoGrid}>
            <div className={s.infoCard}>
              <div className={s.infoCardTop}>
                <span className={s.infoCardLabel}><i className="fa-regular fa-id-card" /> {idLabel}</span>
                {item[idKey] && (
                  <button className={s.infoCopy} onClick={copyId}><i className="fa-regular fa-copy" /> Copy</button>
                )}
              </div>
              <p className={`${s.infoCardValue} ${s.infoMono}`}>{item[idKey] || '—'}</p>
            </div>

            <div className={s.infoCard}>
              <div className={s.infoCardTop}>
                <span className={s.infoCardLabel}><i className="fa-regular fa-calendar" /> Registered date</span>
              </div>
              <p className={`${s.infoCardValue} ${s.infoMono}`}>{fmtDate(item.createdAt)}</p>
            </div>

            <div className={s.infoCard}>
              <div className={s.infoCardTop}>
                <span className={s.infoCardLabel}><i className="fa-regular fa-envelope" /> {isStudent ? 'Student email' : 'Email'}</span>
              </div>
              <p className={s.infoCardValue} title={item.email}>{item.email || '—'}</p>
            </div>

            {item.parentEmail !== undefined && (
              <div className={s.infoCard}>
                <div className={s.infoCardTop}>
                  <span className={s.infoCardLabel}><i className="fa-solid fa-people-roof" /> Parent's email</span>
                </div>
                <p className={s.infoCardValue} title={item.parentEmail}>{item.parentEmail || '—'}</p>
              </div>
            )}
          </div>

          {isStudent && (
            <div className={s.infoSection}>
              <p className={s.infoSectionTitle}>Verification document</p>
              <div className={s.docCard}>
                <span className={s.docIcon}><i className="fa-regular fa-file-lines" /></span>
                <div className={s.docText}>
                  <strong>{item.hasDocument ? 'Proof of enrollment' : 'No document uploaded'}</strong>
                  <span>{item.hasDocument ? 'Click to inspect the verification document.' : 'This student did not upload a file.'}</span>
                </div>
                {item.hasDocument && (
                  <button className={`${s.btn} ${s.btnOutline}`} disabled={loading} onClick={viewDocument}>
                    <i className="fa-regular fa-eye" /> {loading ? 'Opening…' : 'View Document'}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={s.infoFooter}>
            <div className={s.infoFooterLeft}>
              {isStudent && onStatus && item.status === 'pending' && (
                <>
                  <button className={`${s.btn} ${s.infoReject}`} disabled={!!acting} onClick={() => act('rejected')}>
                    <i className="fa-solid fa-xmark" /> {acting === 'rejected' ? 'Rejecting…' : 'Reject'}
                  </button>
                  <button className={`${s.btn} ${s.btnPrimary}`} disabled={!!acting} onClick={() => act('approved')}>
                    <i className="fa-solid fa-check" /> {acting === 'approved' ? 'Approving…' : 'Approve Student'}
                  </button>
                </>
              )}
            </div>
            <button className={`${s.btn} ${s.btnOutline}`} onClick={onClose}>Close</button>
          </div>
        </>
      )}
    </Modal>
  );
}