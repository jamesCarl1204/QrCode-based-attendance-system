import { useEffect, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { api } from '../../api.js';
import { fmt12 } from '../../utils.js';
import Modal, { ModalHeader, ModalFooter } from '../../components/Modal.jsx';
import s from '../../styles/Portal.module.css';

function ScanModal({ open, onClose, onDone }) {
  const [err, setErr] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
  if (!open) return undefined;
  setErr(''); setStatus('');
  const sc = new Html5Qrcode('qrReader');
  let busy = false;
  let cancelled = false;
  let running = false;

  const stopScanner = async () => {
    if (!running) return;
    running = false;
    try { await sc.stop(); } catch { /* ignore */ }
    try { sc.clear(); } catch { /* ignore */ }
  };

  const start = () =>
    sc.start({ facingMode: 'environment' }, { fps: 10, qrbox: 220 }, onScan, () => {})
      .then(() => { running = true; })
      .catch(() => setErr('Could not access camera. Please allow camera permission.'));

  async function onScan(text) {
    if (busy || cancelled) return;
    busy = true;
    await stopScanner();
    setStatus('Marking attendance…');
    try {
      const isGate = text.trim().toUpperCase().startsWith('GATE-');
      const d = await api(isGate ? '/api/gate/scan' : '/api/attend/scan', { method: 'POST', body: { code: text } });
      if (!d.success) {
        setErr(d.generalError || 'Could not mark attendance.'); setStatus('');
        busy = false; start(); return;
      }
      if (isGate) {
        setStatus(`${d.type === 'entry' ? 'Entry' : 'Exit'} recorded at ${fmt12(d.time)}`);
      } else {
        setStatus(`Marked as ${d.status}${d.subject_name ? ` for ${d.subject_name}` : ''} at ${fmt12(d.time_in)}`);
        onDone(d);
      }
      setTimeout(onClose, 1500);
    } catch {
      setErr('Something went wrong. Please try again.'); setStatus('');
      busy = false; start();
    }
  }

  start();
  return () => { cancelled = true; stopScanner(); };
}, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal open={open} onClose={onClose}>
      <ModalHeader title="Scan Gate or Class Attendance QR" onClose={onClose} />
      <div className={s.modalBody}>
        <p className={s.modalDesc}>Use this scanner for both Gate QR (Entry/Exit) and Class Attendance QR.</p>
        <div id="qrReader" style={{ width: '100%' }} />
        <p className={s.fieldError}>{err}</p>
        <p className={s.modalDesc}>{status}</p>
      </div>
      <ModalFooter><button className={`${s.btn} ${s.btnOutline}`} onClick={onClose}>Cancel</button></ModalFooter>
    </Modal>
  );
}

export default ScanModal;
