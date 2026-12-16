import { useMemo, useState } from 'react';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Filler, Tooltip } from 'chart.js';
import { Line, Doughnut } from 'react-chartjs-2';
import s from '../../styles/Portal.module.css';
import { timeAgo } from '../../utils.js';
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, ArcElement, Filler, Tooltip);

const GRID = 'rgba(148,163,184,0.15)';
const TICK = '#94a3b8';

// NOTE: the original dashboard had empty chart shells (no backend endpoint yet).
// Pass real numbers via the `stats` prop once you add that endpoint.
export default function Dashboard({ classes, onGoClasses, stats = {} }) {
  const active = classes.filter((c) => !c.archived).length;
  const [weeklyClass, setWeeklyClass] = useState('all');
  const selectedWeekly = weeklyClass === 'all' ? (stats.weekly || []) : (stats.weeklyByClass?.[weeklyClass] || Array(7).fill(null));
  const selectedClassName = weeklyClass === 'all' ? 'All classes' : (classes.find((c) => String(c.id) === String(weeklyClass))?.subject || 'Selected class');
  const dash = (v) => (v === undefined || v === null ? '—' : v);

  return (
    <div className={s.teacherDashboard}>

      <div className={s.statGrid}>
        {[
          ['Total Active Classes', 'fa-book', s.statGreen, active],
          ['Total Students', 'fa-user-graduate', s.statIndigo, stats.students],
          ["Today's Rate", 'fa-chart-line', s.statEmerald, stats.todayRate],
          ["Today's Scans", 'fa-qrcode', s.statAmber, stats.todayScans],
        ].map(([label, icon, color, val]) => (
          <div key={label} className={`${s.panel}`}>
            <div className={s.statTop}><span className={s.statLabel}>{label}</span><div className={`${s.statIcon} ${color}`}><i className={`fa-solid ${icon}`} /></div></div>
            <span className={s.statValue}>{dash(val)}</span>
          </div>
        ))}
      </div>

      <div className={s.dashRow}>
        <div className={s.panel}>
          <div className={s.weeklyHead}>
            <div>
              <span className={s.weeklyEyebrow}>ATTENDANCE OVERVIEW</span>
              <h3 className={s.panelTitle}>Weekly Attendance Trends</h3>
              <p className={s.panelSub}>Present students by day · Monday to Sunday</p>
            </div>
            <label className={s.weeklyFilter}>
              <span>Class</span>
              <select value={weeklyClass} onChange={(e) => setWeeklyClass(e.target.value)} aria-label="Filter weekly attendance by class">
                <option value="all">All classes</option>
                {classes.filter((c) => !c.archived).map((c) => <option key={c.id} value={c.id}>{c.subject}{c.section ? ` · ${c.section}` : ''}</option>)}
              </select>
            </label>
          </div>
          <div className={s.weeklySummary}>
            <div><span className={s.weeklySummaryLabel}>Showing</span><strong>{selectedClassName}</strong></div>
            <span className={s.weeklyMetric}><i className="fa-solid fa-chart-line" /> {selectedWeekly.filter((v) => v !== null).length} active days</span>
          </div>
          <div className={s.chartBox}>
            <Line
              data={{ labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], datasets: [{ label: 'Present rate', data: selectedWeekly, borderColor: '#2563eb', backgroundColor: 'rgba(37,99,235,0.10)', borderWidth: 3, fill: true, tension: 0.35, pointRadius: 4, pointHoverRadius: 6, pointBackgroundColor: '#2563eb', pointBorderColor: '#fff', pointBorderWidth: 2, spanGaps: false }] }}
              options={{ responsive: true, maintainAspectRatio: false, interaction: { intersect: false, mode: 'index' }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (ctx) => ` Present: ${ctx.parsed.y}%` } } },
                scales: { y: { min: 0, max: 100, grid: { color: GRID }, ticks: { color: TICK, callback: (value) => `${value}%` } }, x: { grid: { display: false }, ticks: { color: TICK } } } }} />
          </div>
        </div>
        <div className={s.panel}>
          <h3 className={s.panelTitle}>Status Breakdown</h3>
          <p className={s.panelSub}>Present, late and absent</p>
          <div className={`${s.chartBox} ${s.chartBoxSm}`}>
          <Doughnut
           data={{
           labels: ['Present', 'Late', 'Absent'],
           datasets: [{
           data: (stats.status || [0, 0, 0]).some((v) => v > 0) ? stats.status : [1, 0, 0],
           backgroundColor: (stats.status || [0, 0, 0]).some((v) => v > 0)
           ? ['#22c55e', '#f59e0b', '#f43f5e']
           : ['rgba(148,163,184,0.25)', '#f59e0b', '#f43f5e'],
           borderWidth: 0,
          }],
          }}
  options={{ responsive: true, maintainAspectRatio: false, cutout: '75%', plugins: { legend: { display: false } } }}
/>
 </div>
          <div className={s.statusLegend}>
            <div><span>Present</span><strong className={s.cPresent}>{dash(stats.status?.[0])}</strong></div>
            <div><span>Late</span><strong className={s.cLate}>{dash(stats.status?.[1])}</strong></div>
            <div><span>Absent</span><strong className={s.cAbsent}>{dash(stats.status?.[2])}</strong></div>
          </div>
        </div>
      </div>

      <div className={s.dashRow}>
       <div className={s.panel}>
     <h3 className={s.panelTitle}>Recent Check-In Activity</h3>
      <p className={s.panelSub}>Latest student scans across your classes</p>
      <div className={s.activityFeed}>
      {(!stats.recent || stats.recent.length === 0) && (
       <p className={s.mutedText} style={{ padding: '24px 0', textAlign: 'center' }}>No check-ins to show yet.</p>
      )}
      {stats.recent?.map((r, i) => (
       <div key={i} className={s.activityItem}>
        <span>
          <strong>{r.first_name} {r.last_name}</strong> · {r.status} · {r.subject_name}
        </span>
        <span className={s.activityTime}>{timeAgo(r.created_at)}</span>
       </div>
       ))}
     </div>
     </div>
        <div className={`${s.panel} ${s.panelCta}`}>
          <div className={s.ctaIcon}><i className="fa-solid fa-qrcode" /></div>
          <h3 className={s.panelTitle}>Start Attendance</h3>
          <p className={s.panelSub}>Open a class, then tap <strong>Create Attendance</strong> to generate the QR code for your students.</p>
          <button className={`${s.btn} ${s.btnPrimary}`} onClick={onGoClasses}>Go to My Classes</button>
        </div>
      </div>
    </div>
  );
}
