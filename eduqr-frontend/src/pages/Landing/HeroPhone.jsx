import { useEffect, useState } from 'react';
import s from './Landing.module.css';
import p from './HeroPhone.module.css';

const DEMO_STUDENTS = [
  { name: 'Maria Santos', email: 'santos.parent@email.com', time: '8:02 AM' },
  { name: 'Juan Dela Cruz', email: 'delacruz.guardian@email.com', time: '8:04 AM' },
  { name: 'Angela Reyes', email: 'reyes.family@email.com', time: '8:05 AM' },
  { name: 'Mark Villanueva', email: 'villanueva.parent@email.com', time: '8:07 AM' },
];

function QrArt() {
  return (
    <svg viewBox="0 0 100 100" className={p.qrSvg}>
      <g fill="none" stroke="#0f172a" strokeWidth="6">
        <rect x="5" y="5" width="26" height="26" rx="3" />
        <rect x="69" y="5" width="26" height="26" rx="3" />
        <rect x="5" y="69" width="26" height="26" rx="3" />
      </g>
      <g fill="#0f172a">
        <rect x="13" y="13" width="10" height="10" />
        <rect x="77" y="13" width="10" height="10" />
        <rect x="13" y="77" width="10" height="10" />
        <rect x="40" y="8" width="8" height="8" /><rect x="54" y="14" width="8" height="8" />
        <rect x="40" y="26" width="14" height="8" /><rect x="8" y="40" width="8" height="14" />
        <rect x="24" y="44" width="8" height="8" /><rect x="40" y="42" width="10" height="10" />
        <rect x="58" y="40" width="8" height="16" /><rect x="76" y="44" width="16" height="8" />
        <rect x="44" y="60" width="8" height="14" /><rect x="60" y="66" width="12" height="8" />
        <rect x="78" y="62" width="8" height="8" /><rect x="40" y="84" width="14" height="8" />
        <rect x="64" y="82" width="8" height="12" /><rect x="82" y="80" width="12" height="12" />
      </g>
    </svg>
  );
}

export default function DemoCard() {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setI((n) => (n + 1) % DEMO_STUDENTS.length), 4000);
    return () => clearInterval(id);
  }, []);

  const st = DEMO_STUDENTS[i];

  return (
    <div className={s.heroVisual} aria-hidden="true">
      <div className={p.phoneStage}>
        <div className={p.phone}>
          {/* side buttons */}
          <span className={p.btnSilent} />
          <span className={p.btnVolUp} />
          <span className={p.btnVolDown} />
          <span className={p.btnPower} />

          <div className={p.screen}>
            <div className={p.island}><span className={p.camDot} /></div>

            <div className={p.status}>
              <span className={p.statusTime}>{st.time.split(' ')[0]}</span>
              <span className={p.statusIcons}>
                <i className="fa-solid fa-signal" />
                <i className="fa-solid fa-wifi" />
                <i className="fa-solid fa-battery-full" />
              </span>
            </div>

            {/* notification sa taas: SCANNED */}
            <div key={`n${i}`} className={p.notif}>
              <span className={p.notifIcon}><i className="fa-solid fa-qrcode" /></span>
              <div className={p.notifText}>
                <div className={p.notifTop}><strong>Attendance</strong><small>now</small></div>
                <b>{st.name} scanned</b>
                <small>Present · {st.time}</small>
              </div>
            </div>

            <div className={p.appBar}>
              <span><i className="fa-solid fa-qrcode" /> RMC Attendance</span>
              <span className={p.live}><i className={p.liveDot} /> LIVE</span>
            </div>

            <div className={p.viewfinder}>
              <div className={p.frame}>
                <span className={`${p.corner} ${p.tl}`} />
                <span className={`${p.corner} ${p.tr}`} />
                <span className={`${p.corner} ${p.bl}`} />
                <span className={`${p.corner} ${p.br}`} />
                <div className={p.qrCard}><QrArt /></div>
                <span className={p.laser} />
              </div>
            </div>

            <div key={`r${i}`} className={p.result}>
              <span className={p.check}><i className="fa-solid fa-check" /></span>
              <div>
                <strong>{st.name}</strong>
                <small>Present · {st.time}</small>
              </div>
            </div>

            <div className={p.stats}>
              <div><b>{28 + i}</b><small>Present</small></div>
              <div><b>3</b><small>Late</small></div>
              <div><b>1</b><small>Absent</small></div>
            </div>

            <div className={p.homeBar} />
            <div className={p.glare} />
          </div>

          {/* envelope lumilipad palabas ng phone */}
          <span key={`m${i}`} className={p.flyingMail}>
            <i className="fa-solid fa-paper-plane" />
          </span>
        </div>
      </div>

      {/* sa labas ng phone: PARENT EMAIL SENT */}
      <div key={`e${i}`} className={`${s.floatCard} ${p.mailCard}`}>
        <span className={`${s.floatIcon} ${s.floatIconGreen}`}><i className="fa-solid fa-envelope" /></span>
        <div>
          <strong className={s.floatTitle}><span className={s.liveDotG} /> Parent Email Sent</strong>
          <small className={s.floatSub}>To: {st.email}</small>
        </div>
      </div>
    </div>
  );
}