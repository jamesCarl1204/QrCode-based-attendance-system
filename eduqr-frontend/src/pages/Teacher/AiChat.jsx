import { Fragment, createElement as h, useEffect, useRef, useState } from 'react';
import { api } from '../../api.js';
import s from '../../styles/Portal.module.css';
import { GREETING, ACTION_PROMPTS } from './teacher.constants.js';
function inlineParts(text, keyPrefix = 'i') {
  const tokens = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\x60[^\x60]+\x60|\b(?:Present|Late|Absent)\b)/g).filter(Boolean);
  return tokens.map((token, index) => {
    const key = keyPrefix + index;
    if (token.startsWith('**') && token.endsWith('**')) return h('strong', { key }, token.slice(2, -2));
    if (token.startsWith('*') && token.endsWith('*')) return h('em', { key }, token.slice(1, -1));
    if (token.startsWith('\x60') && token.endsWith('\x60')) return h('code', { key }, token.slice(1, -1));
    if (token === 'Present') return h('span', { key, className: s.aiStatusPresent }, token);
    if (token === 'Late') return h('span', { key, className: s.aiStatusLate }, token);
    if (token === 'Absent') return h('span', { key, className: s.aiStatusAbsent }, token);
    return token;
  });
}

function splitTableRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

function isTableDivider(line) {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function InteractiveSummary({ data }) {
  if (!data || data.type !== 'attendance_summary' || !data.total) return null;
  const metrics = [
    { label: 'Present', value: data.present, className: s.aiSummaryPresent },
    { label: 'Late', value: data.late, className: s.aiSummaryLate },
    { label: 'Absent', value: data.absent, className: s.aiSummaryAbsent },
  ];
  return (
    <section className={s.aiSummary} aria-label="Attendance summary">
      <div className={s.aiSummaryHeader}>
        <div>
          <strong>{data.subject_name}</strong>
          {data.section ? <span>{data.section}</span> : null}
        </div>
        <div className={s.aiSummaryTotal}>
          <strong>{data.total}</strong>
          <span>Records</span>
        </div>
      </div>
      <div className={s.aiSummaryGrid}>
        {metrics.map((item) => (
          <div className={s.aiSummaryCard} key={item.label}>
            <span className={item.className}>{item.label}</span>
            <strong>{Number(item.value || 0).toLocaleString()}</strong>
          </div>
        ))}
      </div>
      <div className={s.aiSummaryBar} role="img" aria-label={`Present ${data.present}, Late ${data.late}, Absent ${data.absent}`}>
        <span className={s.aiSummaryBarPresent} style={{ width: `${(data.present / data.total) * 100}%` }} />
        <span className={s.aiSummaryBarLate} style={{ width: `${(data.late / data.total) * 100}%` }} />
        <span className={s.aiSummaryBarAbsent} style={{ width: `${(data.absent / data.total) * 100}%` }} />
      </div>
    </section>
  );
}

function Rich({ text }) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    if (line.trim().startsWith('\x60\x60\x60')) {
      const language = line.trim().slice(3).trim();
      const code = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('\x60\x60\x60')) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(h('pre', { className: 'aiCodeBlock', key: 'b' + i },
        h('code', { 'data-language': language || undefined }, code.join('\n'))));
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,3})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      blocks.push(h('h' + level, { className: 'aiMarkdownHeading', key: 'b' + i }, ...inlineParts(heading[2], 'h' + i)));
      i++;
      continue;
    }

    if (/^\s*(---+|\*\*\*|___)\s*$/.test(line)) {
      blocks.push(h('hr', { className: 'aiMarkdownRule', key: 'b' + i++ }));
      continue;
    }

    if (i + 1 < lines.length && line.includes('|') && isTableDivider(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) rows.push(splitTableRow(lines[i++]));
      const tableHeader = h('thead', null,
        h('tr', null, headers.map((cell, index) =>
          h('th', { key: index }, ...inlineParts(cell, 'th' + index)))));
      const tableBody = h('tbody', null,
        rows.map((row, rowIndex) =>
          h('tr', { key: rowIndex },
            headers.map((_, cellIndex) =>
              h('td', { key: cellIndex }, ...inlineParts(row[cellIndex] || '', 'td' + rowIndex + '-' + cellIndex))
            )
          )
        )
      );
      blocks.push(h('div', { className: 'aiTableWrap', key: 'b' + i },
        h('table', { className: 'aiMarkdownTable' }, tableHeader, tableBody)));
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quote.push(lines[i++].replace(/^\s*>\s?/, ''));
      blocks.push(h('blockquote', { className: 'aiMarkdownQuote', key: 'b' + i },
        ...quote.map((part, index) => h(Fragment, { key: index },
          ...inlineParts(part, 'q' + index), index < quote.length - 1 ? h('br') : null))));
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      const isOrdered = !!ordered;
      const items = [];
      while (i < lines.length) {
        const match = lines[i].match(isOrdered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/);
        if (!match) break;
        items.push(h('li', { key: items.length }, ...inlineParts(match[1], 'li' + items.length)));
        i++;
      }
      blocks.push(h(isOrdered ? 'ol' : 'ul', { className: 'aiMarkdownList', key: 'b' + i }, ...items));
      continue;
    }

    const paragraph = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() &&
      !/^\s{0,3}#{1,3}\s+/.test(lines[i]) &&
      !/^\s*(---+|\*\*\*|___)\s*$/.test(lines[i]) &&
      !/^\s*>/.test(lines[i]) &&
      !/^\s*([-*+]\s+|\d+[.)]\s+)/.test(lines[i]) &&
      !(i + 1 < lines.length && lines[i].includes('|') && isTableDivider(lines[i + 1])) &&
      !lines[i].trim().startsWith('\x60\x60\x60')) {
      paragraph.push(lines[i].trim());
      i++;
    }
    blocks.push(h('p', { className: 'aiMarkdownParagraph', key: 'b' + i },
      ...paragraph.flatMap((part, index) => [
        ...inlineParts(part, 'p' + index),
        ...(index < paragraph.length - 1 ? [h('br', { key: 'br' + index })] : []),
      ])));
  }

  return h('div', { className: 'aiRichContent' }, ...blocks);
}

export default function AiChat() {
  const [msgs, setMsgs] = useState([{ role: 'assistant', content: GREETING }]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const logRef = useRef(null);

  useEffect(() => {
    api('/api/ai/history').then((d) => {
      if (d.success && d.messages.length) setMsgs([{ role: 'assistant', content: GREETING }, ...d.messages.map((m) => ({ role: m.role, content: m.content }))]);
    });
  }, []);

  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [msgs, sending]);

  const send = async (text) => {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    // hide buttons on older messages so only the latest set is clickable
    setMsgs((m) => [...m.map((x) => ({ ...x, actions: undefined })), { role: 'user', content: q }]);
    setInput(''); setSending(true);
    try {
      const d = await api('/api/ai/ask', { method: 'POST', body: { question: q } });
      if (!d.success) setMsgs((m) => [...m, { role: 'error', content: d.generalError || 'The AI assistant could not respond right now.' }]);
      else setMsgs((m) => [...m, { role: 'assistant', content: d.answer, actions: d.actions || [], interactive: d.interactive || null }]);
    } catch {
      setMsgs((m) => [...m, { role: 'error', content: 'Something went wrong. Please try again.' }]);
    } finally { setSending(false); }
  };

  const handleAction = (a) => {
    const build = ACTION_PROMPTS[a.type];
    if (build) send(build(a));
  };

  const clear = async () => {
    if (!window.confirm('Clear your AI assistant conversation history? This cannot be undone.')) return;
    const d = await api('/api/ai/clear', { method: 'POST' });
    if (d.success) setMsgs([{ role: 'assistant', content: 'History cleared. Ask me about attendance in your own classes — for example, "Who was absent in Mathematics?"' }]);
  };

  const cls = { assistant: s.aiAssistant, user: s.aiUser, error: s.aiError };

  return (
    <div className={s.panel}>
      <div className={s.aiLog} ref={logRef}>
        {msgs.map((m, i) => (
          <div key={i} className={`${s.aiMsg} ${cls[m.role]}`}>
            {m.role === 'assistant' ? <><Rich text={m.content} /><InteractiveSummary data={m.interactive} /></> : m.content}
            {m.actions?.length > 0 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {m.actions.map((a, j) => (
                  <button key={j} className={`${s.btn} ${s.btnOutline}`} style={{ padding: '0.35rem 0.8rem', fontSize: '0.78rem' }}
                    disabled={sending} onClick={() => handleAction(a)}>
                    {a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {sending && <div className={`${s.aiMsg} ${s.aiAssistant}`}>Thinking…</div>}
      </div>
      <div className={s.aiInputRow}>
        <input placeholder="Ask about attendance in your classes…" value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button className={`${s.btn} ${s.btnPrimary}`} disabled={sending} onClick={() => send()}>Send</button>
      </div>
      <div className={s.aiFooter}><button className={`${s.btn} ${s.btnOutline}`} onClick={clear}>Clear history</button></div>
    </div>
  );
}