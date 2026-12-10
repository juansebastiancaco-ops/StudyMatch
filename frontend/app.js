// StudyMatch - frontend estatico (despliegue automatico desde GitHub)
const root = document.getElementById('root');
const DIAS = {MONDAY:'Lunes',TUESDAY:'Martes',WEDNESDAY:'Miércoles',THURSDAY:'Jueves',FRIDAY:'Viernes',SATURDAY:'Sábado',SUNDAY:'Domingo'};
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const horario = s => (s || []).map(h => `${DIAS[h.day]} ${h.startTime}-${h.endTime}`).join(', ');
const opciones = (lista, sel = []) => lista.map(m => `<option value="${esc(m.subjectId)}" ${sel.includes(m.subjectId) ? 'selected' : ''}>${esc(m.name)}</option>`).join('');
const datos = f => Object.fromEntries(new FormData(f));

async function api(ruta, metodo = 'GET', cuerpo) {
  const token = localStorage.getItem('token');
  const r = await fetch('/api/v1' + ruta, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: cuerpo && JSON.stringify(cuerpo)
  });
  const json = r.status === 204 ? null : await r.json().catch(() => null);
  if (r.status === 401 && token) { localStorage.removeItem('token'); location.hash = '#login'; }
  if (!r.ok) throw new Error(json?.message || 'No se pudo conectar con el servidor');
  return json;
}
const intentar = async fn => { try { await fn(); } catch (e) { alert(e.message); } };

function entrar(res) { localStorage.setItem('token', res.token); location.hash = '#inicio'; }

async function acceso(registro) {
  const materias = registro ? await api('/subjects') : [];
  root.innerHTML = `<form class="card auth"><h1>StudyMatch</h1><p>Conecta. Estudia. Aprende juntos.</p>
    ${registro ? `<input name="fullName" placeholder="Nombre completo" required>
    <input name="career" placeholder="Carrera" required><input name="semester" type="number" min="1" max="12" placeholder="Semestre" required>
    <label>Materias (máximo 5)<select name="materias" multiple>${opciones(materias)}</select></label>` : ''}
    <input name="email" type="email" placeholder="usuario@ufps.edu.co" pattern=".+@ufps\\.edu\\.co" title="Usa tu correo @ufps.edu.co" required>
    <input name="password" type="password" minlength="8" placeholder="Contraseña" required>
    <button>${registro ? 'Crear cuenta' : 'Iniciar sesión →'}</button>
    <p><a href="#${registro ? 'login' : 'registro'}">${registro ? 'Ya tengo cuenta' : '¿No tienes cuenta? Regístrate'}</a></p></form>`;
  const f = root.querySelector('form');
  f.onsubmit = e => { e.preventDefault(); intentar(async () => {
    const d = datos(f);
    if (registro) {
      d.semester = Number(d.semester);
      d.subjectIds = new FormData(f).getAll('materias'); delete d.materias;
    }
    entrar(await api('/auth/' + (registro ? 'register' : 'login'), 'POST', d));
  }); };
}

const tarjeta = (g, botones) => `<div class="card"><h3>${esc(g.name)}</h3>
  <div>${esc(g.subject?.name)} · ${g.memberCount}/${g.maxMembers} · ${esc(g.status)}</div><small>${horario(g.schedule)}</small><br>
  ${g.affinityScore != null ? `<span class="chip">${Math.round(g.affinityScore <= 1 ? g.affinityScore * 100 : g.affinityScore)}% de afinidad</span><br>` : ''}${botones}</div>`;
const boton = (accion, id, texto) => `<button data-a="${accion}" data-id="${esc(id)}">${texto}</button>`;

const vistas = {
  async inicio() {
    const d = await api('/students/me/dashboard');
    return `<div class="card hero"><h1>¡Hola, ${esc(d.student.fullName.split(' ')[0])}!</h1>${d.unreadNotifications} notificaciones sin leer</div>
      <h2>Tus materias</h2>${d.student.profile.subjects.map(m => `<span class="chip">${esc(m.name)}</span>`).join('') || 'Agrégalas en tu perfil'}
      <h2>Matches para ti</h2><div class="grid">${d.recommendedGroups.map(g => tarjeta(g, boton('unirse', g.groupId, 'Solicitar unirme'))).join('') || 'Aún no hay'}</div>
      <h2>Compañeros para ti</h2><div class="grid">${d.recommendedStudents.map(s => `<div class="card"><b>${esc(s.fullName)}</b><br>${esc(s.career)}</div>`).join('')}</div>`;
  },
  async grupos() {
    const [mios, todos, materias, yo] = await Promise.all([api('/students/me/groups'), api('/groups?size=50'), api('/subjects'), api('/students/me')]);
    const ids = mios.map(g => g.groupId);
    return `<h1>Mis grupos</h1><div class="grid">${mios.map(g => tarjeta(g,
        boton('salir', g.groupId + '/members/' + yo.studentId, 'Salir') +
        (g.creatorId === yo.studentId ? boton('solicitudes', g.groupId, 'Solicitudes') : '') +
        (g.creatorId === yo.studentId && g.status === 'DRAFT' ? boton('publicar', g.groupId, 'Publicar') : ''))).join('')}</div>
      <div id="solicitudes"></div>
      <h2>Otros grupos</h2><div class="grid">${todos.items.filter(g => !ids.includes(g.groupId) && g.status === 'OPEN').map(g => tarjeta(g, boton('unirse', g.groupId, 'Solicitar unirme'))).join('')}</div>
      <h2>Crear grupo</h2><form class="card" id="crear"><input name="name" placeholder="Nombre" required><textarea name="description" placeholder="Descripción"></textarea>
      <select name="subjectId">${opciones(materias)}</select><input name="maxMembers" type="number" min="2" max="50" value="5">
      <select name="modality"><option value="VIRTUAL">Virtual</option><option value="IN_PERSON">Presencial</option><option value="HYBRID">Híbrido</option></select>
      <select name="day">${Object.entries(DIAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <input name="startTime" type="time" required><input name="endTime" type="time" required><button>+ Crear grupo</button></form>`;
  },
  async calendario() {
    const grupos = await api('/students/me/groups');
    return `<h1>Calendario semanal</h1><div class="grid">${Object.entries(DIAS).map(([k, v]) => `<div class="card"><h3>${v}</h3>${
      grupos.flatMap(g => g.schedule.filter(h => h.day === k).map(h => `<p>${h.startTime}-${h.endTime}<br>${esc(g.name)}</p>`)).join('') || 'Libre'}</div>`).join('')}</div>`;
  },
  async perfil() {
    const [yo, materias] = await Promise.all([api('/students/me'), api('/subjects')]);
    const p = yo.profile, h = p.availabilitySlots[0] || {};
    vistas.actual = p;
    return `<h1>${esc(yo.fullName)}</h1><p>${esc(yo.email)}</p>
      <form class="card" id="editar"><input name="career" value="${esc(yo.career)}" required><input name="semester" type="number" min="1" max="12" value="${yo.semester}">
      <textarea name="bio" placeholder="Sobre mí">${esc(p.bio)}</textarea>
      <select name="materias" multiple>${opciones(materias, p.subjects.map(m => m.subjectId))}</select><button>Guardar perfil</button></form>
      <h2>Disponibilidad</h2><p>${horario(p.availabilitySlots) || 'Sin horarios'}</p>
      <form class="card" id="horas"><select name="day">${Object.entries(DIAS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <input name="startTime" type="time" value="${esc(h.startTime)}" required><input name="endTime" type="time" value="${esc(h.endTime)}" required><button>Agregar horario</button></form>`;
  }
};

const acciones = {
  unirse: id => api(`/groups/${id}/requests`, 'POST', { message: 'Quiero unirme' }).then(() => alert('Solicitud enviada')),
  salir: ruta => api('/groups/' + ruta, 'DELETE'),
  publicar: id => api(`/groups/${id}/status`, 'PUT', { status: 'OPEN' }),
  aceptar: ruta => api(`/groups/${ruta}/accept`, 'POST'),
  rechazar: ruta => api(`/groups/${ruta}/reject`, 'POST')
};

async function pintar() {
  const v = location.hash.slice(1);
  if (!localStorage.getItem('token')) return intentar(() => acceso(v === 'registro'));
  const actual = ['inicio', 'grupos', 'calendario', 'perfil'].includes(v) ? v : 'inicio';
  await intentar(async () => {
    const html = await vistas[actual]();
    root.innerHTML = `<div class="app"><nav><h2>Study<span>Match</span></h2>${['inicio', 'grupos', 'calendario', 'perfil'].map(n =>
      `<a class="${n === actual ? 'on' : ''}" href="#${n}">${n[0].toUpperCase() + n.slice(1)}</a>`).join('')}
      <a href="#login" id="cerrar">Cerrar sesión</a><p>Grandes cosas pasan cuando estudias en equipo</p></nav><main>${html}</main></div>`;
    enlazar();
  });
}

function enlazar() {
  document.getElementById('cerrar').onclick = () => localStorage.removeItem('token');
  const enviar = (id, fn) => { const f = document.getElementById(id); if (f) f.onsubmit = e => { e.preventDefault(); intentar(async () => { await fn(datos(f), new FormData(f)); await pintar(); }); }; };
  enviar('crear', ({ day, startTime, endTime, maxMembers, ...g }) => api('/groups', 'POST', { ...g, maxMembers: Number(maxMembers), schedule: [{ day, startTime, endTime }] }));
  enviar('editar', (d, fd) => api('/students/me/profile', 'PUT', { career: d.career, semester: Number(d.semester), bio: d.bio, subjectIds: fd.getAll('materias') }));
  enviar('horas', nuevo => api('/students/me/availability', 'PUT', { availabilityStatus: vistas.actual.availabilityStatus,
    availabilitySlots: [...vistas.actual.availabilitySlots.map(({ day, startTime, endTime }) => ({ day, startTime, endTime })), nuevo] }));
}

root.onclick = e => {
  const { a, id } = e.target.dataset;
  if (!a) return;
  intentar(async () => {
    if (a === 'solicitudes') {
      const lista = (await api(`/groups/${id}/requests`)).filter(s => s.status === 'PENDING');
      document.getElementById('solicitudes').innerHTML = lista.map(s => `<div class="card">${esc(s.studentName)}: ${esc(s.message)}<br>
        ${boton('aceptar', id + '/requests/' + s.requestId, 'Aceptar')}${boton('rechazar', id + '/requests/' + s.requestId, 'Rechazar')}</div>`).join('') || '<p>Sin solicitudes</p>';
      return;
    }
    await acciones[a](id);
    await pintar();
  });
};
window.onhashchange = pintar;
pintar();
