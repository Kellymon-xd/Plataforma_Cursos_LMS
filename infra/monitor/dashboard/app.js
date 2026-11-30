'use strict';
const $ = (id) => document.getElementById(id);
const history = [];
const N = 48;
const nice = (num, unit) => Number.isFinite(num) ? num.toFixed(1) + (unit || '') : '—';
const bytes = (v) => {
  if (v == null) return '—';
  if (v < 1024) return Math.round(v) + ' B';
  if (v < 1024 ** 2) return (v / 1024).toFixed(1) + ' KiB';
  if (v < 1024 ** 3) return (v / (1024 ** 2)).toFixed(1) + ' MiB';
  return (v / (1024 ** 3)).toFixed(2) + ' GiB';
};
const rate = (v) => v == null ? '—' : bytes(v) + '/s';
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
function sparkline(key, id, areaId, vmax) {
  const samples = history.map((v) => v[key]);
  if (!samples.length) return;
  const x = (i) => (i / Math.max(N - 1, 1)) * 800;
  const y = (v) => 228 - (v / Math.max(1, vmax)) * 207;
  const points = samples.map((v, i) => [x(N - samples.length + i), y(v)]);
  const d = 'M ' + points.map((p) => p.join(' ')).join(' L ');
  $(id).setAttribute('d', d);
  $(areaId).setAttribute('d', d + ' L ' + points[points.length - 1][0] + ' 228 L ' + points[0][0] + ' 228 Z');
}
function drawChart(rx, tx) {
  history.push({ rx, tx });
  if (history.length > N) history.shift();
  const max = Math.max(1024, ...history.flatMap((v) => [v.rx, v.tx]));
  sparkline('rx', 'rx-line', 'rx-area', max * 1.12);
  sparkline('tx', 'tx-line', 'tx-area', max * 1.12);
  $('chart-scale').textContent = 'Escala máx. ' + rate(max * 1.12);
  $('data-points').textContent = history.length + ' muestras';
}
function createStatus(item) {
  const healthy = item.state === 'running' && item.health !== 'unhealthy' && item.health !== 'health: starting';
  const cls = healthy ? '' : item.state === 'running' && item.health === 'health: starting' ? 'start' : 'bad';
  const text = item.state !== 'running' ? item.state : item.health === 'healthy' ? 'Saludable' : item.health === 'unhealthy' ? 'No saludable' : item.health === 'health: starting' ? 'Iniciando' : 'Activo';
  const pill = el('span', 'status-pill ' + cls);
  pill.append(el('i', 'dot'), document.createTextNode(text));
  return pill;
}
function renderRows(containers) {
  const tbody = $('container-rows');
  tbody.replaceChildren();
  if (!containers.length) {
    const tr = el('tr'); const td = el('td', 'placeholder', 'No encontramos servicios del proyecto AulaNexo.'); td.colSpan = 7; tr.append(td); tbody.append(tr); return;
  }
  for (const c of containers) {
    const tr = el('tr');
    const name = el('td');
    name.append(el('div', '', c.service), el('div', 'service-details', c.id));
    tr.append(name);
    const state = el('td'); state.append(createStatus(c)); tr.append(state);
    const cpu = el('td'); cpu.append(el('span', '', c.cpu == null ? '—' : nice(c.cpu, '%')));
    const meter = el('div', 'meter'); const fill = el('span'); fill.style.width = `${Math.max(0, Math.min(100, c.cpu || 0))}%`; meter.append(fill); cpu.append(meter); tr.append(cpu);
    tr.append(el('td', '', c.memory == null ? '—' : bytes(c.memory)));
    tr.append(el('td', '', bytes(c.rx)));
    tr.append(el('td', '', bytes(c.tx)));
    tr.append(el('td', 'rate-cell', `${rate(c.rx_rate)} / ${rate(c.tx_rate)}`));
    tbody.append(tr);
  }
}
function renderNetworks(networks) {
  const list = $('network-list'); list.replaceChildren();
  if (!networks.length) { list.append(el('div', 'placeholder', 'Sin información de redes.')); return; }
  const preferred = ['dmz', 'frontend', 'backend', 'datos'];
  const ordered = networks.slice().sort((a, b) => {
    const x = preferred.indexOf(a.name), y = preferred.indexOf(b.name);
    return (x < 0 ? 99 : x) - (y < 0 ? 99 : y);
  });
  for (const net of ordered) {
    const n = el('div', 'net-entry ' + (preferred.includes(net.name) ? '' : 'mgmt'));
    const name = el('div', 'net-name');
    name.append(el('span', 'net-dot ' + net.name));
    const text = el('div'); text.append(el('strong', '', net.name.toUpperCase()), el('div', '', net.internal ? 'Red interna' : 'Red bridge'));
    name.append(text);
    const detail = el('div', 'net-details'); detail.append(el('div', '', net.subnet || 'Red de gestión'), el('span', '', net.gateway ? 'GW ' + net.gateway : 'Sin IP fija'));
    n.append(name, detail);
    list.append(n);
  }
}
function renderData(data) {
  const cs = data.containers || [];
  const active = cs.filter(c => c.state === 'running').length;
  const healthy = cs.filter(c => c.health === 'healthy').length;
  const missing = cs.length - active;
  const cpu = cs.reduce((s, c) => s + (c.cpu || 0), 0);
  const mem = cs.reduce((s, c) => s + (c.memory || 0), 0);
  const rx = cs.reduce((s, c) => s + (c.service === 'monitor' ? 0 : (c.rx_rate || 0)), 0);
  const tx = cs.reduce((s, c) => s + (c.service === 'monitor' ? 0 : (c.tx_rate || 0)), 0);
  $('s-active').textContent = active; $('s-total').textContent = 'de ' + cs.length;
  $('s-cpu').textContent = nice(cpu); $('s-memory').textContent = (mem / 1048576).toFixed(1);
  $('s-net-rx').textContent = rate(rx); $('s-net-tx').textContent = rate(tx);
  $('health-summary').textContent = `${healthy} saludables · ${missing ? missing + ' detenidos' : 'sin caídas'}`;
  $('last-update').textContent = new Date(data.timestamp * 1000).toLocaleTimeString('es-PA', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
  renderRows(cs); renderNetworks(data.networks || []); drawChart(rx, tx);
}
async function update() {
  try {
    const [metricsRes, packetsRes] = await Promise.all([fetch('api/metrics', {cache: 'no-store'}), fetch('api/packets', {cache: 'no-store'})]);
    if (!metricsRes.ok) throw new Error('No pudimos consultar Docker');
    const metrics = await metricsRes.json();
    renderData(metrics);
    const label = $('conn-status'); label.classList.remove('down'); label.lastElementChild.textContent = 'Docker conectado';
    if (packetsRes.ok) {
      const packets = await packetsRes.json();
      const lines = packets.lines || [];
      $('packet-output').textContent = lines.length ? lines.join('\n') : 'Aún no hay paquetes visibles desde backend1.\nGenera tráfico con: curl http://127.0.0.1:18090/api/health';
      $('packet-count').textContent = lines.length + ' líneas recientes';
    }
  } catch (e) {
    const label = $('conn-status'); label.classList.add('down'); label.lastElementChild.textContent = 'Sin conexión';
    $('last-update').textContent = e.message;
  }
}
update();
setInterval(update, 4000);
