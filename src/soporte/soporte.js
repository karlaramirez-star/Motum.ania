/**
 * Centro de soporte MOTUM (páginas importadas de motum-soporte.zip).
 * V6: capa de rediseño (v6.css) y recorrido del CIM sobre la integración V5.
 * Estilos del ZIP encapsulados bajo .motum-support-page para no alterar el resto del sitio, y los scripts
 * originales en su mismo orden (iconos → menú de áreas → animaciones de entrada). Las pestañas
 * (soporte-tabs.js) se cargan solo en las páginas que las usaban.
 */
import './base.css';
import './soporte.css';
import './v6.css'; // V6: identidad MOTUM y personalidad por página, encapsulada en .motum-support-page
import './js/iconos.js';
import './js/nav.js';
import './js/csm.js';
import './js/v6-recorrido.js'; // V6: recorrido de servicios del CIM
import './js/v6-nav.js'; // V6: selector de áreas en móvil
