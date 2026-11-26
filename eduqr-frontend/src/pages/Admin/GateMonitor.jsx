import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { api } from '../../api.js';
import { fmt12, phNow, toDateInput } from '../../utils.js';
import { useToast } from '../../context/ToastContext.jsx';
import s from '../../styles/Portal.module.css';

const QR_PX = 700; // rendered at full size so the download is sharp; CSS shrinks it on screen

// Builds a printable poster (colored header + QR + footer) and downloads it as PNG
function downloadPoster(qrCanvas, type) {
  const label = type === 'entry' ? 'ENTRY' : 'EXIT';
  const color = type === 'entry' ? '#16a34a' : '#2563eb';
  const W = 900, H = 1130;

  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, 170);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px Arial, sans-serif';
  ctx.fillText(label, W / 2, 125);

  ctx.drawImage(qrCanvas, (W - QR_PX) / 2, 240, QR_PX, QR_PX);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('Scan with the Scan button in your Student Portal', W / 2, 1030);
  ctx.fillStyle = '#64748b';
  ctx.font = '28px Arial, sans-serif';
  ctx.fillText('Regis Marie College', W / 2, 1080);

  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `gate-${type}-qr.png`;
  a.click();
}

function GateQrCard({ type, code, busy, onRegenerate }) {
  const ref = useRef(null);
  const isEntry = type === 'entry';

  return (
    <div className={s.panel} style={{ textAlign: 'center' }}>
      <h3 className={s.panelTitle}>{isEntry ? 'Entry QR' : 'Exit QR'}</h3>
      <p className={s.panelSub}>{isEntry ? 'Display at the gate for students arriving.' : 'Display at the gate for students leaving.'}</p>

      {code ? (
        <>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '8px 0 14px' }}>
            <div className={s.qrBox}>
              <QRCodeCanvas ref={ref} value={code} size={QR_PX} level="H" bgColor="#ffffff" fgColor="#000000"
                style={{ width: 220, height: 220 }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className={`${s.btn} ${s.btnPrimary}`} onClick={() => ref.current && downloadPoster(ref.current, type)}>
              <i className="fa-solid fa-download" /> Download
            </button>
            <button className={`${s.btn} ${s.btnOutline}`} disabled={busy} onClick={() => onRegenerate(type)}>
              <i className="fa-solid fa-rotate" /> Regenerate
            </button>
          </div>
        </>
      ) : (
        <p className={s.mutedText}>Loading…</p>
      )}
    </div>
  );
}

export default function GateMonitor() {
  const toast = useToast();
  const [qr, setQr] = useState({ entry: null, exit: null });
  const [date, setDate] = useState(() => toDateInput(phNow()));
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/api/admin/gate/qr')
      .then((d) => { if (d.success) setQr({ entry: d.entry, exit: d.exit }); else toast(d.generalError || 'Could not load gate QR codes.', 'error'); })
      .catch(() => toast('Could not load gate QR codes.', 'error'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const loadLogs = useCallback(async () => {
    try {
      const d = await api(`/api/admin/gate/logs?date=${date}`);
      if (d.success) setData(d);
    } catch { /* ignore, next poll retries */ }
  }, [date]);

  useEffect(() => {
    loadLogs();
    const id = setInterval(loadLogs, 10000);
    return () => clearInterval(id);
  }, [loadLogs]);

  const regenerate = async (type) => {
    if (!window.confirm(`Regenerate the ${type.toUpperCase()} QR? The printed/displayed one will stop working right away.`)) return;
    setBusy(true);
    try {
      const d = await api('/api/admin/gate/qr/regenerate', { method: 'POST', body: { type } });
      if (!d.success) { toast(d.generalError || 'Could not regenerate the QR.', 'error'); return; }
      setQr((p) => ({ ...p, [type]: d.code }));
      toast(`New ${type} QR generated. Download and display the new one.`);
    } catch { toast('Something went wrong. Please try again.', 'error'); } finally { setBusy(false); }
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = data?.logs || [];
    if (!needle) return list;
    return list.filter((r) =>
      `${r.first_name} ${r.last_name}`.toLowerCase().includes(needle) ||
      String(r.student_id_number || '').toLowerCase().includes(needle));
  }, [data, q]);

  const sm = data?.summary;

  return (
    <>
      <div className={s.sectionHeader}>
        <h2>Gate Monitoring</h2>
        <p>Download the Entry and Exit QR codes and display them at the gate. Parents are emailed after every scan.</p>
      </div>

      <div className={s.subjectGrid} style={{ marginBottom: 20 }}>
        <GateQrCard type="entry" code={qr.entry} busy={busy} onRegenerate={regenerate} />
        <GateQrCard type="exit" code={qr.exit} busy={busy} onRegenerate={regenerate} />
      </div>

      <div className={s.panel} style={{ marginBottom: 20 }}>
        <h3 className={s.panelTitle}>Summary</h3>
        <p className={s.panelSub}>For {date}</p>
        <div className={s.statusLegend}>
          <div><span>Entries</span><strong className={s.cPresent}>{sm?.entries ?? 0}</strong></div>
          <div><span>Exits</span><strong>{sm?.exits ?? 0}</strong></div>
          <div><span>Inside now</span><strong className={s.cLate}>{sm?.inside ?? 0}</strong></div>
        </div>
      </div>

      <div className={s.tableToolbar} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <input className={s.searchInput} placeholder="Search by name or student ID…" value={q} onChange={(e) => setQ(e.target.value)} />
        <input type="date" className={s.searchInput} style={{ maxWidth: 180 }} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div className={s.recordsTableWrap} style={{ maxHeight: 480, overflowY: 'auto' }}>
        <table className={s.recordsTable}>
          <thead><tr><th>Student</th><th>Student ID</th><th>Type</th><th>Time</th></tr></thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={4} className={s.mutedText} style={{ padding: 20 }}>{data ? 'No gate records for this date.' : 'Loading…'}</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id}>
                <td><span className={s.recordStudentName}>{r.first_name} {r.last_name}</span></td>
                <td>{r.student_id_number || '—'}</td>
                <td><span className={`${s.recordStatus} ${r.type === 'entry' ? s.gateEntry : s.gateExit}`}>{r.type === 'entry' ? 'Entry' : 'Exit'}</span></td>
                <td><span className={s.recordTime}>{fmt12(r.scan_time)}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}