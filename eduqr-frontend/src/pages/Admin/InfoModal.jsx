import { useState } from 'react';
import Modal, { ModalHeader, ModalFooter } from '../../components/Modal.jsx';
import { api } from '../../api.js';
import { useToast } from '../../context/ToastContext.jsx';
import s from '../../styles/Portal.module.css';

export default function InfoModal({ item, eyebrow, idLabel, idKey, onClose }) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);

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

  return (
    <Modal open={!!item} onClose={onClose}>
      {item && (
        <>
          <ModalHeader eyebrow={eyebrow} title={item.name} onClose={onClose} />
          <p style={{ marginBottom: 10 }}><strong>{idLabel}:</strong> {item[idKey] || '—'}</p>
          <p style={{ marginBottom: 10 }}><strong>Email:</strong> {item.email}</p>
          {item.parentEmail !== undefined && <p style={{ marginBottom: 10 }}><strong>Parent's Email:</strong> {item.parentEmail || '—'}</p>}
          <p style={{ marginBottom: 10 }}><strong>Registered:</strong> {item.createdAt || '—'}</p>
          {item.hasDocument !== undefined && (
            <p>
              <strong>Proof document:</strong>{' '}
              {item.hasDocument
                ? <button className={`${s.btn} ${s.btnOutline}`} style={{ marginLeft: 6 }} disabled={loading} onClick={viewDocument}>
                    <i className="fa-solid fa-file" /> {loading ? 'Opening…' : 'View document'}
                  </button>
                : '—'}
            </p>
          )}
          <ModalFooter><button className={`${s.btn} ${s.btnOutline}`} onClick={onClose}>Close</button></ModalFooter>
        </>
      )}
    </Modal>
  );
}