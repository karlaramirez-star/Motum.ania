import { createIcons, icons } from 'lucide';
import { initCart } from './cart.js';
import { initParallax } from './parallax.js';
import { initBienvenida } from './bienvenida.js';
import { initPersonalizacion } from './personalizacion.js';
import { initRiesgos } from './riesgos.js';
import './ania/presencia.js';
import { initMovimiento } from './sistema/movimiento.js';
import { initRecorridos } from './sistema/recorrido.js';

export function refreshIcons() {
  createIcons({ icons });
}

window.refreshIcons = refreshIcons;

window.goWithReturn = function (targetUrl, currentLabel) {
  const currentFile = window.location.pathname.split('/').pop() || 'index.html';
  const separator = targetUrl.includes('?') ? '&' : '?';
  window.location.href = `${targetUrl}${separator}volver=${encodeURIComponent(currentFile)}&desde=${encodeURIComponent(currentLabel)}`;
};

document.addEventListener('DOMContentLoaded', () => {
  const rawPath = window.location.pathname.split('/').pop();
  const currentPage = (!rawPath || rawPath === '') ? 'index.html' : rawPath;
  const normalizedNavPage = currentPage === 'articulo.html' ? 'blog.html' : currentPage;

  // Marcar enlace activo (en index.html ninguno queda activo salvo el logo)
  document.querySelectorAll('[data-nav-page]').forEach((link) => {
    const target = link.getAttribute('data-nav-page');
    if (normalizedNavPage !== 'index.html' && target === normalizedNavPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Grupo del menú activo según la página actual
  document.querySelectorAll('[data-nav-group]').forEach((group) => {
    const pages = group.getAttribute('data-nav-group').split(' ');
    group.classList.toggle('is-current', pages.includes(currentPage));
    const link = group.querySelector('.nav-section');
    if (link?.getAttribute('href') === currentPage) link.setAttribute('aria-current', 'page');
  });

  // Destino del enlace "Saltar al contenido"
  const mainEl = document.querySelector('main');
  if (mainEl && !document.getElementById('contenido')) mainEl.id = 'contenido';

  // Año dinámico en el footer
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const headerEl = document.getElementById('global-header');
  const menuBtn = document.getElementById('mobile-menu-btn');
  const navDrawer = document.getElementById('nav-drawer');
  const scrim = document.getElementById('nav-scrim');
  const groups = Array.from(document.querySelectorAll('.nav-group'));
  const desktopMQ = window.matchMedia('(min-width: 1181px)');

  // Sombra al hacer scroll y encabezado compacto en escritorio:
  // se hace más pequeño al bajar y vuelve a su tamaño al subir.
  if (headerEl) {
    let lastY = window.scrollY;
    let ticking = false;
    const update = () => {
      const y = window.scrollY;
      headerEl.classList.toggle('is-scrolled', y > 8);
      const menuAbierto = groups.some(g => g.classList.contains('open'));
      if (!desktopMQ.matches || y <= 60) {
        headerEl.classList.remove('is-compact');
      } else if (!menuAbierto) {
        const delta = y - lastY;
        if (delta > 6 && y > 110) headerEl.classList.add('is-compact');
        else if (delta < -6) headerEl.classList.remove('is-compact');
      }
      lastY = y;
      ticking = false;
    };
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    desktopMQ.addEventListener('change', update);
    update();
  }

  const timers = new WeakMap();
  const cancelHover = (group) => clearTimeout(timers.get(group));
  const setGroup = (group, open) => {
    const trigger = group.querySelector('.nav-trigger');
    if (!trigger) return;
    cancelHover(group);
    group.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  };

  const syncScrim = () => {
    if (!scrim) return;
    const anyOpen = groups.some((g) => g.classList.contains('open'));
    scrim.classList.toggle('visible', desktopMQ.matches && anyOpen);
  };

  const closeAllGroups = (except) => {
    groups.forEach((g) => { if (g !== except) setGroup(g, false); });
    syncScrim();
  };

  const openGroup = (group) => {
    closeAllGroups(group);
    setGroup(group, true);
    syncScrim();
  };

  // El título navega. La flecha controla el menú con ratón, teclado o toque.
  groups.forEach((group) => {
    const trigger = group.querySelector('.nav-trigger');
    if (!trigger) return;
    const link = group.querySelector('.nav-section');
    const openFirst = (event) => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      openGroup(group);
      group.querySelector('.mega a')?.focus();
    };
    link?.addEventListener('keydown', openFirst);
    trigger.addEventListener('keydown', openFirst);

    trigger.addEventListener('click', () => {
      const isOpen = group.classList.contains('open');
      if (isOpen) {
        setGroup(group, false);
        closeAllGroups();
      } else {
        openGroup(group);
      }
    });

    group.addEventListener('pointerenter', (event) => {
      if (!desktopMQ.matches || event.pointerType !== 'mouse') return;
      cancelHover(group);
      timers.set(group, setTimeout(() => openGroup(group), 90));
    });
    group.addEventListener('pointerleave', (event) => {
      if (!desktopMQ.matches || event.pointerType !== 'mouse') return;
      cancelHover(group);
      timers.set(group, setTimeout(() => {
        if (group.querySelector('.mega')?.contains(document.activeElement)) return;
        setGroup(group, false);
        syncScrim();
      }, 160));
    });
    group.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !group.contains(event.relatedTarget)) {
        setGroup(group, false);
        syncScrim();
      }
    });
  });

  // Cerrar con Escape o clic fuera
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    groups.forEach(cancelHover);
    const openOne = groups.find((g) => g.classList.contains('open'));
    if (openOne) {
      setGroup(openOne, false);
      closeAllGroups();
      openOne.querySelector('.nav-trigger')?.focus();
    } else if (navDrawer?.classList.contains('open')) {
      toggleDrawer(false);
      menuBtn?.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (desktopMQ.matches && !e.target.closest('.nav-group')) closeAllGroups();
  });
  scrim?.addEventListener('click', () => closeAllGroups());

  // Menú móvil (cajón)
  function toggleDrawer(force) {
    if (!navDrawer || !menuBtn) return;
    const isOpen = typeof force === 'boolean' ? force : !navDrawer.classList.contains('open');
    navDrawer.classList.toggle('open', isOpen);
    menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    menuBtn.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
    document.body.classList.toggle('nav-locked', isOpen);
    if (!isOpen) closeAllGroups();
  }
  menuBtn?.addEventListener('click', () => toggleDrawer());

  // Al pasar a escritorio, limpiar estado del cajón
  desktopMQ.addEventListener('change', () => {
    toggleDrawer(false);
    closeAllGroups();
    scrim?.classList.remove('visible');
  });

  // Cerrar menús al seguir un enlace a la misma página (anclas) o al abrir la bienvenida («Cambiar mi industria»)
  navDrawer?.querySelectorAll('a, [data-welcome-open]').forEach((a) => {
    a.addEventListener('click', () => {
      toggleDrawer(false);
      closeAllGroups();
    });
  });

  // Barra contextual de retorno (?volver= & ?desde=)
  const params = new URLSearchParams(window.location.search);
  const returnUrl = params.get('volver');
  const fromLabel = params.get('desde');

  if (returnUrl) {
    const returnBar = document.getElementById('context-return-bar');
    if (returnBar) {
      document.getElementById('return-context-label').textContent = `Navegaste aquí desde: ${fromLabel || 'la página anterior'}`;
      document.getElementById('return-btn-text').textContent = `Regresar a ${fromLabel || 'donde estaba'}`;
      document.getElementById('return-btn-link').href = returnUrl;
      returnBar.classList.add('visible');
    }
  }

  initCart();
  initParallax();
  initRiesgos();
  initPersonalizacion();
  initBienvenida();

  // V8: el chat flotante de Ania (ania-widget.js) ya no se monta en el sitio. Ania vive en su propia página
  // (ania.html, con su demostración) y en la bienvenida; no hay asistente permanente en pantalla.

  initRecorridos();
  refreshIcons();
  initMovimiento();
});
