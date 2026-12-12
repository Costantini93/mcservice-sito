// Richiesta di sopralluogo.
// Il sito non salva e non invia nulla: compone il messaggio e apre WhatsApp o il programma di posta
// di chi scrive, che lo controlla e lo invia. I campi non si svuotano, così i dati non si perdono.

export function setupRequest(form, { texts, company }) {
  if (!form) return;
  const t = texts;
  const $ = (sel) => form.querySelector(sel);
  const status = $('.rq-status');

  // tipi di intervento (testi in content/it.js): pulsanti a scelta singola
  const chips = $('.chips');
  for (const [value, label] of Object.entries(t.types)) {
    const lab = document.createElement('label');
    lab.className = 'chip';
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'tipo', value, required: true });
    lab.append(input, Object.assign(document.createElement('span'), { textContent: label }));
    chips.append(lab);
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

  // regole: obbligatori solo nome, telefono e tipo di intervento
  const check = (data) => {
    const digits = (data.telefono || '').replace(/\D/g, '');
    return {
      nome: data.nome && data.nome.length >= 2 ? '' : t.errors.name,
      telefono: !data.telefono ? t.errors.phoneMissing
        : (/^[+\d\s().\/-]+$/.test(data.telefono) && digits.length >= 6 && digits.length <= 15) ? '' : t.errors.phoneInvalid,
      tipo: data.tipo ? '' : t.errors.type,
    };
  };

  const show = (name, msg) => {
    const { el, err } = fields[name];
    err.textContent = msg; err.hidden = !msg;
    el.classList.toggle('invalid', !!msg);
    // sul gruppo di scelte l'errore va sulle singole opzioni
    for (const input of el.matches('input') ? [el] : el.querySelectorAll('input')) {
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
  };

  // gli errori compaiono al primo invio; da lì si aggiornano mentre si scrive
  let tried = false;
  form.addEventListener('input', () => {
    status.textContent = '';
    if (!tried) return;
    const errors = check(read());
    for (const name of Object.keys(fields)) show(name, errors[name]);
  });

  const compose = (data, bold) => {
    const m = t.message;
    const b = (s) => (bold ? `*${s}*` : s);
    const lines = [b(m.heading), '', `${b(m.name + ':')} ${data.nome}`, `${b(m.phone + ':')} ${data.telefono}`];
    if (data.zona) lines.push(`${b(m.area + ':')} ${data.zona}`);
    lines.push(`${b(m.type + ':')} ${t.types[data.tipo]}`);
    if (data.descrizione) lines.push('', b(m.description + ':'), data.descrizione);
    return lines.join('\n');
  };

  const open = (url) => {
    const w = window.open(url, '_blank');
    if (w) w.opener = null; else location.href = url; // se il browser blocca la nuova scheda
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    tried = true;
    const data = read();
    const errors = check(data);
    let first = null;
    for (const name of Object.keys(fields)) {
      show(name, errors[name]);
      if (errors[name] && !first) first = name;
    }
    if (first) {
      status.textContent = '';
      const target = first === 'tipo' ? fields.tipo.el.querySelector('input') : fields[first].el;
      target.focus();
      return;
    }
    if (e.submitter?.value === 'email') {
      const subject = `${t.message.subject} – ${data.nome} – ${t.types[data.tipo]}`;
      location.href = `mailto:${company.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(compose(data, false))}`;
      status.textContent = t.openedEmail;
    } else {
      open(`${company.whatsappHref}?text=${encodeURIComponent(compose(data, true))}`);
      status.textContent = t.openedWhatsapp;
    }
  });
}
