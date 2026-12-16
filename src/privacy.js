// Pagina /privacy: monta i testi (content/it.js) con i dati di src/legal.js.
import './styles/base.css';
import './styles/legal.css';
import { company } from './config.js';
import { legal, DA_CONFERMARE } from './legal.js';
import { it } from './content/it.js';

const T = it.privacyPage;
const el = (tag, className) => Object.assign(document.createElement(tag), className ? { className } : {});

// testo con i dati inseriti; ogni [DA CONFERMARE] è evidenziato
function fill(node, text) {
  const full = text.replace(/\{(\w+)\}/g, (all, key) => legal[key] ?? all);
  full.split(DA_CONFERMARE).forEach((part, i) => {
    if (i) node.append(Object.assign(el('mark'), { textContent: DA_CONFERMARE }));
    node.append(part);
  });
  return node;
}

document.title = `${T.title} · ${company.name}`;
document.querySelector('meta[name="description"]').content = T.metaDescription;
document.querySelector('.legal-back').textContent = `← ${T.back}`;

const main = document.querySelector('.legal');
main.append(fill(el('h1'), T.title), fill(el('p'), T.intro), fill(el('p', 'legal-date'), T.updated));
for (const { title, body } of T.sections) {
  main.append(fill(el('h2'), title));
  for (const block of body) {
    if (!Array.isArray(block)) { main.append(fill(el('p'), block)); continue; }
    const ul = el('ul');
    ul.append(...block.map((item) => fill(el('li'), item)));
    main.append(ul);
  }
}
