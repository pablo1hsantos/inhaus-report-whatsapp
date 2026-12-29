// A prévia, a área de transferência e o WhatsApp usam a mesma mensagem.
export const belgoFields = [
  ['belgoAbsAdm', 'Falta T ADM'], ['belgoAbsB', 'Falta T B'],
  ['belgoAbsC', 'Falta T C'], ['belgoVacation', 'Férias']
];
export const isBelgo = code => code === '66655';
export const numberVal = raw => /^\d+$/.test(raw) ? Number(raw) : null;
export const signedDelta = n => n > 0 ? '+' + n : n < 0 ? '−' + Math.abs(n) : '0';

export function belgoBalance(record) {
  const active = numberVal(record.qa), planned = numberVal(record.qp);
  const counts = belgoFields.map(([field]) => numberVal(record[field] || '0'));
  const present = active === null || counts.includes(null)
    ? null : active - counts.reduce((sum, n) => sum + n, 0);
  return { present, effective: present === null || planned === null ? null : present - planned };
}

const formatPercent = new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 1});
const valid = value => /^\d+(?:[.,]\d+)?$/.test(value);
const numeric = value => Number(String(value).replace(',', '.'));
export function percentage(plan, actual) {
  if (!valid(plan) || !valid(actual) || numeric(plan) === 0) return '';
  return formatPercent.format(numeric(actual) / numeric(plan) * 100) + '%';
}

// Preserva todas as casas digitadas, inclusive em quantidades com 3 casas.
function display(raw, decimal = false) {
  if (!valid(raw)) return raw;
  const [whole, fraction = ''] = String(raw).split(/[.,]/);
  const n = whole.replace(/^0+(?=\d)/, '');
  return decimal ? n + ',' + fraction.padEnd(2, '0') : n;
}
function clean(value = '') {
  return value.replace(/\r/g, '').split('\n').map(line => line.trim().replace(/[ \t]+/g, ' '))
    .join('\n').trim().replace(/\n{3,}/g, '\n\n');
}
const filled = v => v !== '' && v != null;
const statuses = {Normal: '🟢', 'Com ressalvas': '🟡', 'Crítico': '🔴'};

function operationLines(cr) {
  const {code, name, data: d, unit, decimals, inspection, headcountOnly, vehicleOnly, fleet, items} = cr;
  const lines = [];
  function line(label, value) {
    if (filled(value)) lines.push(`• *${label}*  ${value}`);
  }
  function production(label, plan, actual, decimal = false) {
    if (!filled(actual) && !filled(plan)) return;
    if (!filled(plan)) return line(label, 'Realizado ' + display(actual, decimal));
    if (!filled(actual)) return line(label, 'Programado ' + display(plan, decimal));
    const pct = percentage(plan, actual);
    line(label, `${display(actual, decimal)} de ${display(plan, decimal)}` + (pct ? ' · ' + pct : ''));
  }
  function balance(label, plan, actual, planLabel, actualLabel, partialLabel) {
    if (!filled(plan) && !filled(actual)) return null;
    if (!filled(plan)) { line(partialLabel, actualLabel + ' ' + display(actual)); return null; }
    if (!filled(actual)) { line(partialLabel, planLabel + ' ' + display(plan)); return null; }
    const delta = numberVal(actual) === null || numberVal(plan) === null ? null : Number(actual) - Number(plan);
    const suffix = delta === null ? '' : ' · Variação ' + signedDelta(delta);
    line(label, `${display(actual)} de ${display(plan)}` + suffix);
    return delta;
  }

  if (!headcountOnly) {
    if (inspection) {
      if (filled(d.vehiclesActual)) line('Veículos inspecionados', display(d.vehiclesActual));
    } else {
      production('Veículos', d.vehiclesPlan, d.vehiclesActual);
      if (fleet) {
        const diff = balance('Frota disponível', d.fleetTotal, d.fleetAvailable, 'Previstos', 'Disponíveis', 'Frota');
        if (diff < 0) line('Justificativa', clean(d.fleetReason));
        if (diff > 0) line('Observação', clean(d.fleetReason));
      }
      if (!vehicleOnly) {
        const unitLabel = unit === 'toneladas' ? 't' : unit;
        production(`Volume (${unitLabel})`, d.volumePlan, d.volumeActual, decimals);
        if (items) production('Itens', d.itemsPlan, d.itemsActual);
      }
    }
  }

  const delta = balance('Quadro ativo', d.qp, d.qa, 'Planejado', 'Ativo', 'Quadro de pessoal');
  if (isBelgo(code)) {
    const absences = belgoFields.filter(([key]) => filled(d[key]))
      .map(([key, label]) => label + ' ' + display(d[key]));
    if (absences.length) lines.push('• ' + absences.join(' · '));
    const {present, effective} = belgoBalance(d);
    if (present !== null) {
      line('Presentes', String(present) + (effective === null ? '' : ' · Variação efetiva ' + signedDelta(effective)));
    }
  } else if (delta < 0) {
    const reasons = [];
    if (filled(d.absences)) reasons.push('Ausências ' + display(d.absences));
    if (filled(d.openPositions)) reasons.push('Vagas abertas ' + display(d.openPositions));
    if (reasons.length) lines.push('• ' + reasons.join(' · '));
  }
  line('Desvios', clean(d.issues));
  line('Pendências', clean(d.pending));
  return lines.length ? ['', `*CR ${code} | ${name}*`, ...lines] : [];
}

export function formatReport({title, date, shift, supervisor, status, operations}) {
  const lines = ['*' + title.trim().replace(/\s+/g, ' ') + '*'];
  if (status) lines.push(`${statuses[status]} *${status}*`);
  const context = [date, shift].filter(Boolean).join(' · ');
  if (context) lines.push(context);
  if (supervisor) lines.push('*Supervisor*  ' + supervisor);
  for (const operation of operations) lines.push(...operationLines(operation));
  return lines.join('\n');
}
