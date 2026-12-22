/**
 * Industrias · formulario «¿Tu operación no aparece aquí?» (Entrega 1)
 *
 * Abre un diálogo independiente con Nombre, Empresa, Correo electrónico, Cantidad aproximada de unidades e
 * Industrias o necesidades. Valida campos obligatorios y formato de correo.
 *
 * Envío: el sitio todavía no tiene un canal de contacto conectado (los formularios comerciales existentes
 * quedan con «PENDIENTE: conectar al CRM»). Por eso no se simula un envío ni se muestra una confirmación falsa:
 * - si el formulario declara data-endpoint (URL HTTPS del servicio de contacto, sin claves en el frontend),
 *   se envía por POST y solo se confirma cuando el servicio responde correctamente;
 * - sin endpoint, se avisa con claridad de que los datos no se enviaron y se ofrece el teléfono del sitio.
 */
const dialogo = document.getElementById('ind-form-operacion');
const form = dialogo?.querySelector('[data-form-operacion]');
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TELEFONO = { texto: '800 8389 009', href: 'tel:+528008389009' };

function mensajeDe(campo) {
  const v = campo.value.trim();
  if (!v) return 'Completa este campo.';
  if (campo.name === 'correo' && !CORREO.test(v)) return 'Escribe un correo válido, por ejemplo nombre@empresa.com.';
  if (campo.name === 'unidades' && !(Number.isInteger(Number(v)) && Number(v) >= 1)) return 'Escribe un número entero de unidades, mayor a cero.';
  return '';
}

function marcar(campo, mensaje) {
  const error = document.getElementById(`${campo.id}-error`);
  campo.setAttribute('aria-invalid', mensaje ? 'true' : 'false');
  campo.closest('.ind-form__campo')?.classList.toggle('is-error', Boolean(mensaje));
  if (error) { error.textContent = mensaje; error.hidden = !mensaje; }
}

function estado(html, tipo) {
  const el = form.querySelector('[data-estado-operacion]');
  el.innerHTML = html;
  el.dataset.tipo = tipo;
  el.hidden = !html;
  if (html) el.scrollIntoView({ block: 'nearest' });
}

if (dialogo && form && typeof dialogo.showModal === 'function') {
  const campos = [...form.querySelectorAll('input, textarea')];
  let origen = null;

  const abrir = (e) => {
    e.preventDefault();
    origen = e.currentTarget;
    estado('', '');
    dialogo.showModal();
    document.documentElement.classList.add('ind-form-abierto');
    campos[0].focus();
  };
  const cerrar = () => dialogo.close();

  document.querySelectorAll('[data-abrir-operacion]').forEach((b) => b.addEventListener('click', abrir));
  dialogo.querySelectorAll('[data-cerrar-operacion]').forEach((b) => b.addEventListener('click', cerrar));
  // Clic fuera de la caja (sobre el fondo del diálogo) cierra
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) cerrar(); });
  dialogo.addEventListener('close', () => {
    document.documentElement.classList.remove('ind-form-abierto');
    origen?.focus();
  });

  // Validación al salir de cada campo y, si ya mostró error, mientras se corrige
  campos.forEach((c) => {
    c.addEventListener('blur', () => { if (c.value.trim() || c.getAttribute('aria-invalid') === 'true') marcar(c, mensajeDe(c)); });
    c.addEventListener('input', () => { if (c.getAttribute('aria-invalid') === 'true') marcar(c, mensajeDe(c)); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    let primero = null;
    campos.forEach((c) => { const m = mensajeDe(c); marcar(c, m); if (m && !primero) primero = c; });
    if (primero) {
      estado('Revisa los campos marcados.', 'error');
      primero.focus();
      return;
    }
    const datos = Object.fromEntries(campos.map((c) => [c.name, c.value.trim()]));
    const endpoint = form.dataset.endpoint || '';
    if (!/^https:\/\//.test(endpoint)) {
      estado(`Este formulario todavía no está conectado a un canal de envío, así que tus datos no se enviaron. Para atenderte, llámanos al <a href="${TELEFONO.href}">${TELEFONO.texto}</a>.`, 'aviso');
      return;
    }
    const boton = form.querySelector('[type="submit"]');
    boton.disabled = true;
    estado('Enviando…', 'enviando');
    try {
      const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ origen: 'industrias', ...datos }) });
      if (!r.ok) throw new Error(String(r.status));
      form.reset();
      campos.forEach((c) => marcar(c, ''));
      estado('Recibimos tus datos. El equipo de MOTUM te contactará.', 'exito');
    } catch {
      estado(`No pudimos enviar tus datos. Inténtalo de nuevo o llámanos al <a href="${TELEFONO.href}">${TELEFONO.texto}</a>.`, 'error');
    } finally {
      boton.disabled = false;
    }
  });
}
