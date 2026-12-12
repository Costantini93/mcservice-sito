// Richiesta di sopralluogo.
// All'invio la richiesta si salva in Firestore (raccolta "richieste", stato "da_programmare").
// Poi conferma e pulsante "Invia anche su WhatsApp" con il messaggio già scritto; se il salvataggio
// fallisce lo si dice e si offre comunque WhatsApp. I campi non si svuotano: i dati non si perdono.
// Facoltativi: giorno e fascia preferiti (slot-picker.js) e urgenza (acqua che entra o finestra che
// non si chiude, oppure grandine: compare "Chiama ora" e il messaggio WhatsApp dice URGENTE).
import { TIPI, LIMITI, checkClient, isUrgent } from './firebase/schema.js';
import { createSlotPicker } from './slot-picker.js';

const AVAILABILITY_TIMEOUT = 8000;

export function setupRequest(form, { texts, whatsappHref }) {
  if (!form) return;
  const t = texts;
  const $ = (sel) => form.querySelector(sel);
  const sendBtn = $('.rq-send'), sendLabel = $('.rq-send-label');
  const box = $('.rq-box'), boxTitle = $('.rq-box-title'), boxText = $('.rq-box-text');
  const wa = $('.rq-whatsapp'), waLabel = $('.rq-wa-label');

  // Firebase si scarica solo quando serve: alla prima interazione con il modulo
  let saver = null;
  const loadSaver = () => (saver ??= import('./firebase/save-request.js'));
  form.addEventListener('focusin', loadSaver, { once: true });

  // tipi di intervento (testi in content/it.js): pulsanti a scelta singola
  const chips = $('.chips');
  for (const value of TIPI) {
    const lab = document.createElement('label');
    lab.className = 'chip';
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'tipo', value, required: true });
    lab.append(input, Object.assign(document.createElement('span'), { textContent: t.types[value] }));
    chips.append(lab);
  }

  // urgenza: "Chiama ora" quando è spuntata la casella o il tipo è "Danni da grandine"
  const water = $('#rq-acqua'), urgentBox = $('.rq-urgent');
  const urgentNow = () => isUrgent({ tipo: form.querySelector('input[name=tipo]:checked')?.value, acqua: water?.checked });
  const syncUrgent = () => { if (urgentBox) urgentBox.hidden = !urgentNow(); };
  form.addEventListener('change', syncUrgent);

  // giorno e fascia preferiti
  const slotRoot = $('.rq-slot');
  const picker = slotRoot ? createSlotPicker(slotRoot, { texts: t.slot }) : null;
  // disponibilità: si chiedono quando il modulo sta per comparire. Se non arrivano (rete, regole,
  // tempo scaduto) si sceglie lo stesso e il modulo si invia come sempre.
  if (picker) {
    let asked = false;
    const ask = () => {
      if (asked) return; asked = true;
      const timer = setTimeout(() => picker.fail(), AVAILABILITY_TIMEOUT);
      import('./firebase/availability-public.js')
        .then(({ loadAvailability }) => loadAvailability(picker.days[0], picker.days.at(-1)))
        .then((data) => { clearTimeout(timer); picker.set(data); })
        .catch((err) => { clearTimeout(timer); console.warn('Disponibilità non caricate:', err?.code || err?.message || err); picker.fail(); });
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ask(); } }, { rootMargin: '600px 0px' });
      io.observe(form);
    } else ask();
    form.addEventListener('focusin', ask, { once: true });
  }

  const fields = {
    nome: { el: $('#rq-nome'), err: $('#rq-nome-err') },
    telefono: { el: $('#rq-tel'), err: $('#rq-tel-err') },
    tipo: { el: $('.rq-type'), err: $('#rq-tipo-err') },
  };

  const read = () => {
    const data = Object.fromEntries(new FormData(form));
    for (const k of Object.keys(data)) data[k] = String(data[k]).trim();
    return data;
  };

  // regole: obbligatori solo nome, telefono e tipo di intervento (limiti come in firestore.rules)
  const check = (data) => Object.fromEntries(Object.entries(checkClient(data)).map(([k, e]) => [k, e ? t.errors[e] : '']));

  const show = (name, msg) => {
    const { el, err } = fields[name];
    err.textContent = msg; err.hidden = !msg;
    el.classList.toggle('invalid', !!msg);
    // sul gruppo di scelte l'errore va sulle singole opzioni
    for (const input of el.matches('input') ? [el] : el.querySelectorAll('input')) {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
  };

  const setSending = (state) => { // idle | sending | sent
    sendBtn.disabled = state !== 'idle';
    sendBtn.classList.toggle('is-sent', state === 'sent');
    sendLabel.textContent = state === 'sending' ? t.sending : state === 'sent' ? t.sent : t.send;
  };

  const compose = (data) => {
    const m = t.message;
    const urgent = isUrgent({ tipo: data.tipo, acqua: data.acqua === 'si' });
    const lines = [...(urgent ? [`*${m.urgent}*`] : []), `*${m.heading}*`, '', `*${m.name}:* ${data.nome}`, `*${m.phone}:* ${data.telefono}`];
    if (data.zona) lines.push(`*${m.area}:* ${data.zona}`);
    lines.push(`*${m.type}:* ${t.types[data.tipo]}`);
    if (data.acqua === 'si') lines.push(`*${m.water}*`);
    const pref = picker?.value();
    if (pref) lines.push(`*${m.preference}:* ${pref.testo}`);
    if (data.descrizione) lines.push('', `*${m.description}:*`, data.descrizione);
    return lines.join('\n');
  };

  // esito: 'ok' salvata, 'slow' non ancora confermata (si continua ad aspettare), 'fail' non salvata
  const result = (kind, data) => {
    const k = { ok: ['okTitle', 'okText', 'okWhatsapp'], slow: ['slowTitle', 'slowText', 'failWhatsapp'], fail: ['failTitle', 'failText', 'failWhatsapp'] }[kind];
    box.hidden = false;
    box.classList.toggle('is-error', kind === 'fail');
    box.classList.toggle('is-slow', kind === 'slow');
    boxTitle.textContent = t[k[0]];
    boxText.textContent = t[k[1]];
    waLabel.textContent = t[k[2]];
    wa.href = `${whatsappHref}?text=${encodeURIComponent(compose(data))}`;
  };

  const SLOW_MS = 15000;
  let attempts = 0; // conta gli invii: l'esito di un invio superato da uno nuovo non si mostra

  // gli errori compaiono al primo invio; da lì si aggiornano mentre si scrive.
  // Dopo un invio riuscito, se si cambia qualcosa si può inviare di nuovo.
  let tried = false;
  form.addEventListener('input', () => {
    if (sendBtn.classList.contains('is-sent')) { setSending('idle'); box.hidden = true; }
    if (!tried) return;
    const errors = check(read());
    for (const name of Object.keys(fields)) show(name, errors[name]);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sendBtn.disabled) return;
    tried = true;
    const data = read();
    const errors = check(data);
    let first = null;
    for (const name of Object.keys(fields)) {
      show(name, errors[name]);
      if (errors[name] && !first) first = name;
    }
    if (first) {
      (first === 'tipo' ? fields.tipo.el.querySelector('input') : fields[first].el).focus();
      return;
    }
    // testi lunghi: tagliati ai limiti salvabili (i campi hanno già maxlength)
    data.zona = (data.zona || '').slice(0, LIMITI.zona[1]);
    data.descrizione = (data.descrizione || '').slice(0, LIMITI.descrizione[1]);
    // preferenza: solo se scelti sia il giorno sia la fascia
    const pref = picker?.value();
    if (pref) { data.giorno = pref.giorno; data.fascia = pref.fascia; } else { delete data.giorno; delete data.fascia; }
    setSending('sending');
    box.hidden = true;
    const attempt = ++attempts;
    const reveal = () => box.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    // Rete lenta: dopo SLOW_MS si avvisa e si offre WhatsApp, ma la scrittura continua e il
    // pulsante resta disattivato (niente doppio invio). Si riattiva solo se il salvataggio fallisce;
    // se la conferma arriva dopo, il messaggio diventa "Richiesta ricevuta".
    // Il conto parte subito: vale anche se è ancora in corso il caricamento di Firebase (la rete
    // può cadere proprio in quel momento e il caricamento restare sospeso).
    const slow = setTimeout(() => {
      if (attempt !== attempts) return;
      console.warn('Richiesta non ancora confermata dopo', SLOW_MS, 'ms');
      result('slow', data); reveal();
    }, SLOW_MS);
    let write;
    try {
      const { saveRequest } = await loadSaver();
      write = saveRequest(data);
    } catch (err) { // Firebase non scaricato (rete assente): fallito, si può riprovare
      clearTimeout(slow);
      saver = null; // al prossimo invio si riprova a scaricarlo
      console.warn('Richiesta non salvata:', err?.message || err);
      if (attempt !== attempts) return;
      setSending('idle'); result('fail', data); reveal();
      return;
    }
    write.then(() => {
      clearTimeout(slow);
      if (attempt !== attempts) return;
      setSending('sent'); result('ok', data); reveal();
    }, (err) => {
      clearTimeout(slow);
      console.warn('Richiesta non salvata:', err?.code || err?.message || err);
      if (attempt !== attempts) return;
      setSending('idle'); result('fail', data); reveal();
    });
  });
}
