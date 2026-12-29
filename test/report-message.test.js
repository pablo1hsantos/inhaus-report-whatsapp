import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatReport, percentage, belgoBalance} from '../assets/report-message.js';

const turno = {title:'REPORT OPERACIONAL', date:'18/02/2026', shift:'1º turno', supervisor:'Equipe A'};
const cr = (data, options={}) => ({code:'10001', name:'Operação', unit:'toneladas', decimals:true, data, ...options});
const report = (...operations) => formatReport({...turno, operations});

test('Gera um fechamento por turno com um único status, se informado', () => {
  const operations = [cr({vehiclesActual:'0'}), cr({}, {code:'10002'}), cr({qa:'4'}, {code:'10003'})];
  const text = formatReport({...turno, status:'Com ressalvas', operations});
  assert.equal(text, [
    '*REPORT OPERACIONAL*',
    '🟡 *Com ressalvas*',
    '18/02/2026 · 1º turno',
    '*Supervisor*  Equipe A',
    '',
    '*CR 10001 | Operação*',
    '• *Veículos*  Realizado 0',
    '',
    '*CR 10003 | Operação*',
    '• *Quadro de pessoal*  Ativo 4'
  ].join('\n'));
  assert.doesNotMatch(report(...operations), /Normal|ressalvas|Crítico|10002/);
});

test('Exibe realizado de programado, respeita as casas decimais e usa vírgula', () => {
  const text = report(cr({
    vehiclesPlan:'40', vehiclesActual:'30', volumePlan:'125,5', volumeActual:'62.750',
    itemsPlan:'200', itemsActual:'250'
  }, {items:true}));
  assert.ok(text.includes('*Veículos*  30 de 40 · 75%'));
  assert.ok(text.includes('*Volume (t)*  62,750 de 125,50 · 50%'));
  assert.ok(text.includes('*Itens*  250 de 200 · 125%'));
  assert.equal(percentage('3','1'),'33,3%');
  assert.equal(percentage('20','0'),'0%');
  for (const [a,b] of [['0','1'],['0,00','0'],['','1'],['1',''],['1,2.3','1']]) {
    assert.equal(percentage(a,b),'');
  }
});

test('Não inventa um realizado ausente e mantém a unidade cadastrada', () => {
  const text = report(cr({volumePlan:'1500', volumeActual:''}, {unit:'produtos', decimals:false}));
  assert.ok(text.endsWith('*Volume (produtos)*  Programado 1500'));
  assert.doesNotMatch(text, /Realizado|%/);
});

test('Belgo desconta férias e faltas do ativo e separa a variação efetiva', () => {
  const data = {qp:'20', qa:'22', belgoAbsAdm:'2', belgoAbsB:'0', belgoVacation:'1'};
  const text = report(cr(data,{code:'66655',headcountOnly:true}));
  assert.deepEqual(belgoBalance(data),{present:19,effective:-1});
  assert.deepEqual(belgoBalance({qa:'0'}),{present:0,effective:null});
  assert.deepEqual(belgoBalance({qp:'10'}),{present:null,effective:null});
  assert.ok(text.includes('*Quadro ativo*  22 de 20 · Variação +2'));
  assert.ok(text.includes('Falta T ADM 2 · Falta T B 0 · Férias 1'));
  assert.ok(text.includes('*Presentes*  19 · Variação efetiva −1'));
  assert.doesNotMatch(text, /Falta T C/);
  assert.doesNotMatch(report(cr(data)), /Falta T|Férias|Presentes/);
});

test('Mostra motivos apenas quando o quadro está abaixo do planejado', () => {
  const data = {qp:'8', qa:'5', absences:'1', openPositions:'0'};
  assert.ok(report(cr(data)).includes('Ausências 1 · Vagas abertas 0'));
  for(const qa of ['8','9','']) assert.doesNotMatch(report(cr({...data,qa})),/Ausências|Vagas abertas/);
});

test('Inspeção inclui apenas o realizado e o quadro de pessoal', () => {
  for (const code of ['85080','85082']) {
    const text = report(cr({vehiclesActual:'0',vehiclesPlan:'3',volumePlan:'10',qa:'6',qp:'6'},{code, inspection:true}));
    assert.ok(text.includes('*Veículos inspecionados*  0'));
    assert.ok(text.includes('*Quadro ativo*  6 de 6 · Variação 0'));
    assert.doesNotMatch(text,/Programado|Volume|%/);
  }
});

test('Distingue a justificativa de déficit da observação de frota adicional', () => {
  const fleet = available => report(cr({
    fleetTotal:'10',fleetAvailable:available,fleetReason:'  Em   revisão  '
  },{fleet:true}));
  assert.ok(fleet('8').includes('*Frota disponível*  8 de 10 · Variação −2\n• *Justificativa*  Em revisão'));
  assert.ok(fleet('11').includes('*Observação*  Em revisão'));
  assert.doesNotMatch(fleet('10'),/revisão/);
});

test('Mantém os desvios e as pendências no CR de origem', () => {
  const text = report(cr({issues:'  Pátio   fechado.  \r\n  Chuva. ',pending:'Aguardar equipe.'},
    {headcountOnly:true}), cr({pending:'  '} ,{code:'20002'}));
  assert.ok(text.endsWith('*Desvios*  Pátio fechado.\nChuva.\n• *Pendências*  Aguardar equipe.'));
  assert.doesNotMatch(text,/20002/);
});
