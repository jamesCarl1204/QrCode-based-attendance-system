import { useCallback, useRef, useState } from 'react';

const KEY = 'eduqr_scan_voice';
const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

function speak(text) {
  if (!supported) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  u.rate = 1;
  window.speechSynthesis.speak(u); // 
}

export default function useScanVoice() {
  const [enabled, setEnabled] = useState(() => {
    try { return localStorage.getItem(KEY) === 'on'; } catch { return false; }
  });
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const seen = useRef(null); //
  const toggle = useCallback(() => {
    const next = !enabledRef.current;
    setEnabled(next);
    enabledRef.current = next;
    try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* ignore */ }
    if (next) speak('Voice announcements on'); // click = user gesture, nag-a-unlock ng audio
    else if (supported) window.speechSynthesis.cancel();
  }, []);

  const announce = useCallback((records) => {
    const scanned = (records || []).filter((r) => r.status === 'Present' || r.status === 'Late');
    if (seen.current === null) {
      seen.current = new Set(scanned.map((r) => r.student_id)); // 
    }
    scanned.forEach((r) => {
      if (seen.current.has(r.student_id)) return;
      seen.current.add(r.student_id);
      if (enabledRef.current) speak(`${r.first_name} ${r.last_name}, ${r.status.toLowerCase()}`);
    });
  }, []);

  const skip = useCallback((studentId) => { seen.current?.add(studentId); }, []);

  return { enabled, toggle, announce, skip, supported };
}

export function VoiceToggle({ enabled, onToggle, supported, s }) {
  if (!supported) return <span className={s.mutedText}>Voice is not supported in this browser.</span>;
  return (
    <button
      type="button"
      className={`${s.btn} ${enabled ? s.btnPrimary : s.btnOutline}`}
      onClick={onToggle}
      aria-pressed={enabled}
    >
      <i className={`fa-solid ${enabled ? 'fa-volume-high' : 'fa-volume-xmark'}`} />
      Voice: {enabled ? 'On' : 'Off'}
    </button>
  );
}