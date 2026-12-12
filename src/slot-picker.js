// Scelta facoltativa di giorno e fascia preferiti nel modulo di sopralluogo.
// Giorni: i prossimi 14 da domani (a Verona). Si tocca un giorno e compaiono le sue fasce.
// Fasce libere: si scelgono. Occupate: barrate, in rosso trasparente, non si scelgono, con
// "occupata" scritto (lo leggono anche i lettori di schermo). Giorni non lavorativi, di ferie o
// tutti pieni: non si scelgono. Una sola scelta in tutto; si può togliere.
// Se le disponibilità non arrivano si sceglie lo stesso (le conferma comunque il titolare).
import { FASCE, FASCE_ORE, nextDays, isWorkingDay, DEFAULT_SETTINGS, romeDate } from './firebase/fasce.js';

const DAYS = 14;

export function createSlotPicker(root, { texts, onChange }) {
  const t = texts;
  const daysBox = root.querySelector('.rq-days');
  const slotsBox = root.querySelector('.rq-slots');
  const note = root.querySelector('.rq-slot-note');
  const clear = root.querySelector('.rq-slot-clear');
  const hidden = root.querySelector('input[name=giorno]');
  const days = nextDays(DAYS);
  let settings = DEFAULT_SETTINGS, busy = new Map(), status = 'loading';
  let day = null; // giorno aperto

  const fmt = (o) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o });
  const at = (k) => romeDate(k, 12);
  const label = (f) => { const [a, b] = FASCE_ORE[f]; return `${a}–${b}`; };
  const isBusy = (k, f) => (busy.get(k) || []).includes(f);
  const dayState = (k) => (!isWorkingDay(k, settings) ? 'closed' : FASCE.every((f) => isBusy(k, f)) ? 'full' : 'open');
  const checked = () => slotsBox.querySelector('input[name=fascia]:checked');

  function renderDays() {
    daysBox.replaceChildren(...days.map((k) => {
      const st = dayState(k);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `rq-day${st !== 'open' ? ' is-off' : ''}`;
      b.dataset.day = k;
      b.disabled = st !== 'open';
      b.setAttribute('aria-pressed', String(k === day));
      b.setAttribute('aria-label', fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(at(k)) + (st === 'open' ? '' : `, ${st === 'full' ? t.full : t.closed}`));
      const wd = document.createElement('span'); wd.className = 'rq-day-wd'; wd.textContent = fmt({ weekday: 'short' }).format(at(k));
      const dn = document.createElement('span'); dn.className = 'rq-day-n'; dn.textContent = fmt({ day: 'numeric' }).format(at(k));
      const mo = document.createElement('span'); mo.className = 'rq-day-m'; mo.textContent = fmt({ month: 'short' }).format(at(k));
      b.append(wd, dn, mo);
      b.addEventListener('click', () => open(k));
      return b;
    }));
  }

  function renderSlots() {
    const keep = checked()?.value;
    slotsBox.hidden = !day;
    if (!day) { slotsBox.replaceChildren(); return; }
    const legend = document.createElement('p');
    legend.className = 'rq-slots-title';
    legend.id = 'rq-slots-title';
    legend.textContent = `${t.slots} · ${fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(at(day))}`;
    const group = document.createElement('div');
    group.className = 'rq-slot-group';
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-labelledby', legend.id);
    for (const f of FASCE) {
      const b = isBusy(day, f);
      const lab = document.createElement('label');
      lab.className = `rq-band${b ? ' is-busy' : ''}`;
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'fascia', value: f, disabled: b });
      input.checked = !b && keep === f;
      const time = document.createElement('span'); time.className = 'rq-slot-time'; time.textContent = label(f);
      lab.append(input, time);
      if (b) { const s = document.createElement('span'); s.className = 'rq-slot-busy'; s.textContent = t.busy; lab.append(' ', s); }
      input.addEventListener('change', sync);
      group.append(lab);
    }
    slotsBox.replaceChildren(legend, group);
  }

  function renderNote() {
    note.hidden = status === 'ok';
    note.textContent = status === 'loading' ? t.loading : status === 'failed' ? t.failed : '';
  }

  function sync() {
    const c = checked();
    hidden.value = c && day ? day : '';
    clear.hidden = !c;
    onChange?.();
  }

  function open(k) {
    if (k === day) return;
    day = k;
    // un giorno nuovo: la fascia si sceglie di nuovo (una sola scelta in tutto)
    slotsBox.replaceChildren();
    renderDays(); renderSlots(); sync();
    slotsBox.querySelector('input:not(:disabled)')?.focus({ preventScroll: true });
  }

  clear.addEventListener('click', () => {
    const k = day;
    day = null; renderDays(); renderSlots(); sync();
    daysBox.querySelector(`[data-day="${k}"]`)?.focus();
  });

  renderDays(); renderSlots(); renderNote(); sync();

  return {
    days,
    // disponibilità arrivate: si ridisegna; se la scelta ora è occupata o chiusa la si toglie
    set(data) {
      settings = data.settings; busy = data.busy; status = 'ok';
      if (day && dayState(day) !== 'open') day = null;
      const c = checked()?.value;
      if (day && c && isBusy(day, c)) slotsBox.replaceChildren();
      renderDays(); renderSlots(); renderNote(); sync();
    },
    fail() { if (status === 'loading') { status = 'failed'; renderNote(); } },
    value() { const c = checked(); return c && day ? { giorno: day, fascia: c.value, testo: `${fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(at(day))}, ${label(c.value)}` } : null; },
  };
}
