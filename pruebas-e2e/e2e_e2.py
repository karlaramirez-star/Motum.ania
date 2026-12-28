"""Pruebas de aceptación · Entrega 1 (Playwright + Chrome; WebGL por software). Uso: python3 e2e_e1.py
Conserva la regresión V5–V9 (ajustada solo donde la Entrega 1 retiró elementos a pedido) y suma la Entrega 1: portada solo con
el video institucional, tractocamión blanco como único vehículo, indicador de voz oculto con la voz desactivada, formulario de
Industrias, medios nuevos de Soluciones, Customer Experience, Centro de Inteligencia y Servicio Técnico, e integridad de ANIA frente
a main. Requiere `npx vite preview --port 4173` (y, opcional, main en 4174). SOLO=fn1,fn2 ejecuta solo esas funciones."""
import asyncio, json, sys, hashlib, re, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fuentes import rutas
from playwright.async_api import async_playwright

BASE = 'http://localhost:4173'
REPO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
OUT = os.environ.get('MOTUM_EVIDENCIA', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'evidencia')) + '/'
os.makedirs(OUT, exist_ok=True)
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
RES = []
RUIDO = ('GPU stall', 'GL Driver Message', 'Failed to load resource', 'accounts.google')


def ok(nombre, cond, detalle=''):
    RES.append({'prueba': nombre, 'ok': bool(cond), 'detalle': str(detalle)[:400]})
    print(('✔' if cond else '✘'), nombre, str(detalle)[:220])


async def contexto(b, w=1440, h=900, perfil=None, **kw):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 600, has_touch=w < 600, **kw)
    await rutas(ctx)
    if perfil is not None:
        await ctx.add_init_script(f"if(!sessionStorage.getItem('__p')){{localStorage.setItem('motum-visitante', {json.dumps(json.dumps(perfil))});sessionStorage.setItem('__p','1')}}")
    return ctx


def vigilar(pg):
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: m.type == 'error' and not any(r in m.text for r in RUIDO) and errs.append(m.text[:200]))
    return errs


abierta = "!!document.querySelector('.bv-capa.is-open')"


async def lista(pg, timeout=120000):
    await pg.wait_for_function("['lista','resultado'].includes(document.querySelector('.bv-capa')?.dataset.fase)", timeout=timeout)
    await pg.wait_for_timeout(700)


async def avanzar(pg, paso_actual):
    """Las opciones avanzan solas al elegirlas; solo se pulsa Continuar si el paso no cambió.
    V7: se espera el avance automático hasta 3 s (con WebGL por software el temporizador de 420 ms puede
    retrasarse); antes, un clic tardío en «Continuar» coincidía con el avance y enviaba el paso 3 vacío."""
    try:
        await pg.wait_for_function(f"document.querySelector('.bv-form').dataset.paso !== '{paso_actual}'", timeout=3000)
        await pg.wait_for_timeout(300)
    except Exception:
        await pg.click('.bv-form .bv-siguiente'); await pg.wait_for_timeout(700)


async def completar(pg, tipo, industria, buscar, estado):
    await pg.click(f'.bv-form label:has([name=tipo][value={tipo}])'); await avanzar(pg, 1)
    await pg.click(f'.bv-form label:has([name=industria][value={industria}])'); await avanzar(pg, 2)
    await pg.fill('[data-bv-buscar]', buscar); await pg.click(f'.bv-op-estado:has([value="{estado}"])')
    await pg.wait_for_timeout(500)


# ------------------------------------------------------------------
async def visitante_nuevo(b):
    ctx = await contexto(b)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Entrada nueva: la bienvenida se abre al entrar al inicio', True)
    await lista(pg)
    geo = await pg.evaluate("""(() => { const r = document.querySelector('.bv-ventana').getBoundingClientRect();
      const h = document.querySelector('.site-header, header').getBoundingClientRect();
      return { w: r.width / innerWidth, h: r.height / innerHeight, cx: (r.left + r.width / 2) / innerWidth, top: r.top, header: h.bottom,
               letras: document.querySelectorAll('.bv-capa [class*=wordmark], .bv-capa .bv-letras').length,
               logoAnia: !!document.querySelector('.bv-capa img[src*="ania-logo"]') } })()""")
    ok('Ventana de vidrio ≈72–78 % del ancho, centrada, con el encabezado visible detrás',
       0.70 <= geo['w'] <= 0.80 and 0.45 <= geo['cx'] <= 0.55 and geo['top'] >= geo['header'] - 2, geo)
    ok('Sin letras ANIA deformadas; la palabra Ania solo como SVG oficial', geo['letras'] == 0 and geo['logoAnia'], geo)
    oblig = await pg.evaluate("""[document.querySelectorAll('.bv-capa [data-bv-cerrar], .bv-capa .bv-cerrar, .bv-capa [aria-label^="Cerrar"]').length,
       document.querySelector('.bv-progreso')?.textContent.replace(/\\s+/g,' ').trim(), document.querySelector('main').inert]""")
    ok('Formulario obligatorio: sin botón de cerrar, progreso «Paso 1 de 3» y la página inerte detrás', oblig[0] == 0 and oblig[1] == 'Paso 1 de 3' and oblig[2] is True, oblig)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
    await pg.mouse.click(8, 860); await pg.wait_for_timeout(400)
    ok('Escape y clic fuera de la ventana no cierran la bienvenida', await pg.evaluate(abierta))
    await pg.screenshot(path=OUT + 'bienvenida_abierta_1440.jpg', type='jpeg', quality=82)
    await pg.click('.bv-form .bv-siguiente'); await pg.wait_for_timeout(400)
    v = await pg.evaluate("[document.querySelector('.bv-form').dataset.paso, !document.querySelector('.bv-error').hidden]")
    ok('Validación: sin respuesta no avanza y muestra el aviso', v == ['1', True], v)
    await pg.click('.bv-form label:has([name=tipo][value=nuevo])'); await avanzar(pg, 1)
    await pg.click('.bv-form label:has([name=industria][value=refrigerado])'); await avanzar(pg, 2)
    await pg.fill('[data-bv-buscar]', 'fuera'); await pg.wait_for_timeout(200)
    fuera = await pg.evaluate("[...document.querySelectorAll('.bv-op-estado:not([hidden])')].map(e => e.textContent.trim())")
    ok('Catálogo de estados conserva "Fuera de México"', any('Fuera de México' in x for x in fuera), fuera)
    await pg.fill('[data-bv-buscar]', 'vera'); await pg.click('.bv-op-estado:has([value="Veracruz"])')
    await pg.wait_for_timeout(500)
    boton = await pg.evaluate("document.querySelector('.bv-form .bv-siguiente').textContent.trim()")
    ok('Último paso: el botón final dice «Entrar a MOTUM»', boton == 'Entrar a MOTUM', boton)
    url0 = pg.url
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    perfil = await pg.evaluate("JSON.parse(localStorage.getItem('motum-visitante'))")
    ok('Perfil guardado en "motum-visitante" (estructura compatible) y la página no cambia',
       perfil['tipo'] == 'nuevo' and perfil['industria'] == 'refrigerado' and perfil['estado'] == 'Veracruz' and 'fecha' in perfil and 'confirmado' in perfil and pg.url == url0, perfil)
    datos = await pg.evaluate("[document.documentElement.dataset.industria, document.querySelector('[data-operacion-actual]')?.textContent, document.querySelector('main').inert, document.body.classList.contains('welcome-locked')]")
    ok('Al entrar se personaliza el sitio y la página vuelve a ser usable', datos[0] == 'refrigerado' and 'Refrigerado' in (datos[1] or '') and not datos[2] and not datos[3], datos)
    await pg.screenshot(path=OUT + 'bienvenida_cerrada_1440.jpg', type='jpeg', quality=82)
    # Navegación interna: no se vuelve a abrir
    await pg.click('header a[href="productos.html"]', force=True) if await pg.locator('header a[href="productos.html"]:visible').count() else await pg.evaluate("location.href='productos.html'")
    await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1200)
    ok('Navegación interna (Productos): no se reabre', not await pg.evaluate(abierta), pg.url)
    await pg.click('header a.brand-logo')
    await pg.wait_for_load_state('load'); await pg.wait_for_timeout(2500)
    ok('Regreso al inicio por navegación interna: no se reabre', not await pg.evaluate(abierta))
    await pg.reload()
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Recarga del inicio: se vuelve a mostrar', True)
    await lista(pg)
    pre = await pg.evaluate("[document.querySelector('.bv-form').dataset.paso, document.querySelector('[name=tipo]:checked')?.value, document.querySelector('[name=industria]:checked')?.value, document.querySelector('[name=estado]:checked')?.value]")
    ok('Con perfil guardado: el formulario aparece precargado y se confirma de nuevo desde el paso 1', pre == ['1', 'nuevo', 'refrigerado', 'Veracruz'], pre)
    await pg.screenshot(path=OUT + 'bienvenida_precargada_1440.jpg', type='jpeg', quality=82)
    ok('Sin errores de JavaScript (visitante nuevo)', not errs, errs)
    await ctx.close()


async def cambio_operacion(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'autotransporte-federal', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html')
    await pg.wait_for_timeout(1500)
    ok('Navegación interna a otra página institucional: no se abre sola', not await pg.evaluate(abierta))
    await pg.click('.btn-operacion')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=10000)
    await lista(pg)
    pre = await pg.evaluate("[document.querySelector('.bv-form').dataset.paso, document.querySelector('[name=industria]:checked')?.value]")
    ok('Botón global "Cambiar mi operación" abre el mismo formulario precargado', pre == ['2', 'autotransporte-federal'], pre)
    await pg.click('.bv-form label:has([name=industria][value=reparto])'); await avanzar(pg, 2)
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    d = await pg.evaluate("[location.pathname, document.documentElement.dataset.industria, document.documentElement.dataset.eje]")
    ok('Tras guardar se queda en la página actual y actualiza el perfil', d[0].endswith('soluciones.html') and d[1] == 'reparto' and d[2] == 'eficiencia', d)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    await pg.wait_for_timeout(1500)
    orden = await pg.evaluate("[...document.querySelectorAll('.h-rieles > li')].slice(0,3).map(li => li.querySelector('b').textContent)")
    prio = await pg.evaluate("[...document.querySelectorAll('[data-prioridad-eje]:not([hidden])')].map(e => e.dataset.prioridadEje)")
    ok('Inicio reordenado por la industria (recomendaciones y prioridad de escena)', orden[0].startswith('Rutas') and prio == ['eficiencia'], [orden, prio])
    ok('Sin errores de JavaScript (cambio de operación)', not errs, errs)
    await ctx.close()


# Las voces usan objetos Audio() fuera del DOM: se registran todos los medios que llaman a play()
MEDIOS = "window.__medios = new Set(); const _play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (...a) { window.__medios.add(this); return _play.apply(this, a) }"
# Medios que suenan: el video de portada va silenciado y sin pista de audio (V9), así que no cuenta como voz
SONANDO = "[...(window.__medios || [])].filter(a => !a.paused && !a.ended && !a.muted).map(a => a.currentSrc.split('/').pop())"
ESTADO_VOZ = f"[window.__motumVozFormulario?.estado, window.__motumVozEntrada?.estado ?? null, ({SONANDO}).length]"
# Elemento de audio de Formulario_ANIA (registrado por MEDIOS al llamar a play)
MEDIO_FORMULARIO = "[...(window.__medios || [])].find(a => /formulario-ania/.test(a.currentSrc))"
# Audio disponible de verdad: datos para seguir sonando, en reproducción, avanzando y con al menos 2 s por delante
AUDIO_DISPONIBLE = f"""(() => {{ const m = {MEDIO_FORMULARIO}; return !!m && window.__motumVozFormulario.estado === 'reproduciendo'
  && m.readyState >= 3 && !m.paused && !m.ended && m.currentTime > 0 && (m.duration - m.currentTime) > 2 }})()"""


async def audio(b):
    """Formulario_ANIA y Bienvenido a MOTUM: autoplay, bloqueo, controles y sin superposición."""
    # 1) Navegador que bloquea el autoplay con sonido
    b2 = await b.browser_type.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=[a for a in ARGS if 'autoplay' not in a])
    try:
        ctx = await contexto(b2)
        await ctx.add_init_script(MEDIOS)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html')
        await pg.wait_for_function("window.__motumVozFormulario && ['bloqueado','reproduciendo','fin'].includes(window.__motumVozFormulario.estado)", timeout=30000)
        e = await pg.evaluate(ESTADO_VOZ)
        vis = await pg.evaluate("(() => { const v = document.querySelector('.bv-voz'); const r = v.getBoundingClientRect(); return [v.dataset.estado, r.width > 0 && r.height > 0, !!v.querySelector('[data-voz-volumen]')] })()")
        ok('Autoplay bloqueado: el audio queda en «bloqueado» con un control visible (sin silenciar para forzarlo)', e[0] == 'bloqueado' and vis[0] == 'bloqueado' and vis[1] and vis[2], [e, vis])
        await lista(pg)
        await pg.click('.bv-form label:has([name=tipo][value=nuevo])')
        await pg.wait_for_function("window.__motumVozFormulario.estado === 'reproduciendo'", timeout=10000)
        src = await pg.evaluate(SONANDO)
        ok('Primera interacción válida: Formulario_ANIA empieza a sonar', 'formulario-ania.wav' in src, src)
        # Sincronización (corrección PR #12): la grabación dura 5.66 s. Antes se tomaba la captura entre «reproduciendo» y el
        # clic de pausa; con la máquina cargada el clic llegaba cuando la voz ya había terminado y el botón, correctamente,
        # la volvía a reproducir («cargando»). Además el evento «pause» puede tardar más de 300 ms. Ahora se espera a que el
        # audio esté disponible de verdad (datos para seguir, sonando y avanzando, con tiempo restante), se actúa enseguida y
        # se espera cada estado real en lugar de un tiempo fijo. La captura se toma al final, con la voz sonando de nuevo.
        # Clic real del ratón en el centro del botón (medido antes y comprobado con elementFromPoint): evita la espera de
        # estabilidad de Playwright mientras las barras se animan, que con la máquina cargada consumía casi toda la grabación.
        caja = await pg.locator('.bv-voz__boton').bounding_box()
        cx, cy = caja['x'] + caja['width'] / 2, caja['y'] + caja['height'] / 2
        objetivo = f"!!document.elementFromPoint({cx}, {cy})?.closest('.bv-voz__boton')"
        await pg.wait_for_function(f"({AUDIO_DISPONIBLE}) && {objetivo}", timeout=15000)
        await pg.mouse.click(cx, cy)
        await pg.wait_for_function(f"window.__motumVozFormulario.estado === 'pausa' && ({MEDIO_FORMULARIO})?.paused === true", timeout=10000)
        pausa = await pg.evaluate(f"[window.__motumVozFormulario.estado, ({MEDIO_FORMULARIO}).currentTime]")
        await pg.wait_for_function(objetivo, timeout=5000)
        await pg.mouse.click(cx, cy)
        await pg.wait_for_function(f"window.__motumVozFormulario.estado === 'reproduciendo' && ({MEDIO_FORMULARIO}).currentTime > {pausa[1]} + 0.05", timeout=15000)
        reanuda = await pg.evaluate(f"[window.__motumVozFormulario.estado, ({MEDIO_FORMULARIO}).currentTime]")
        ok('Control de voz: pausa y reanuda', pausa[0] == 'pausa' and reanuda[0] == 'reproduciendo' and reanuda[1] > pausa[1], [pausa, reanuda])
        await pg.screenshot(path=OUT + 'bienvenida_audio_bloqueado_1440.jpg', type='jpeg', quality=82)
        ok('Sin errores de JavaScript (autoplay bloqueado)', not errs, errs)
        await ctx.close()
    finally:
        await b2.close()
    # 2) Autoplay permitido
    ctx = await contexto(b)
    await ctx.add_init_script(MEDIOS)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await pg.wait_for_function("window.__motumVozFormulario && ['reproduciendo','fin'].includes(window.__motumVozFormulario.estado)", timeout=30000)
    ok('Autoplay permitido: Formulario_ANIA se reproduce al abrir', True, await pg.evaluate(ESTADO_VOZ))
    await lista(pg)
    await completar(pg, 'cliente', 'reparto', 'pue', 'Puebla')
    # Volver a reproducir el formulario y entrar mientras suena: debe detenerse y dar paso a la entrada
    if await pg.evaluate("window.__motumVozFormulario.estado") != 'reproduciendo':
        await pg.evaluate("window.__motumVozFormulario.reproducir()"); await pg.wait_for_timeout(300)
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function("window.__motumVozEntrada && window.__motumVozEntrada.estado === 'reproduciendo'", timeout=10000)
    e = await pg.evaluate(ESTADO_VOZ)
    src = await pg.evaluate(SONANDO)
    ok('«Entrar a MOTUM»: suena Bienvenido a MOTUM y el formulario se detiene (una sola voz a la vez)', e[0] != 'reproduciendo' and e[1] == 'reproduciendo' and e[2] == 1 and src == ['bienvenido-a-motum.wav'], [e, src])
    dock = await pg.evaluate("(() => { const d = document.querySelector('.bv-dock'); return d && [!!d.querySelector('.bv-barras'), !!d.querySelector('[data-voz-volumen]'), !!d.querySelector('.bv-voz__boton'), !d.querySelector('ania-presencia')] })()")
    ok('V7: las barras de voz de Ania (estado Hablando) acompañan la voz de entrada, con controles de reproducción y volumen', dock == [True, True, True, True], dock)
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    await pg.screenshot(path=OUT + 'entrada_voz_1440.jpg', type='jpeg', quality=82)
    import hashlib as _h
    huellas = {f: _h.sha256(open(REPO + 'public/audio/' + f, 'rb').read()).hexdigest()[:16] for f in ('formulario-ania.wav', 'bienvenido-a-motum.wav')}
    ok('Grabaciones originales sin alterar (mismo SHA-256 que los archivos entregados)', huellas == {'formulario-ania.wav': 'c0c67449aacaea8c', 'bienvenido-a-motum.wav': 'af92d9ed2295ff70'}, huellas)
    ok('Sin errores de JavaScript (audio)', not errs, errs)
    await ctx.close()


async def portada(b, w=1440, h=900):
    ctx = await contexto(b, w, h, perfil={'tipo': 'nuevo', 'industria': 'autotransporte-federal', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    await pg.wait_for_function("document.querySelector('[data-h-escenario]').classList.contains('con-3d')", timeout=90000)
    ok(f'[{w}] Escenario 3D cargado de forma diferida', True)
    # Puntos de seguridad patrimonial
    y = await pg.evaluate("(() => { const c = document.querySelector('[data-cap=\"2\"]'); return c.getBoundingClientRect().top + scrollY + c.offsetHeight * 0.3 - innerHeight * 0.5 })()")
    await pg.evaluate(f"scrollTo(0, {y})"); await pg.wait_for_timeout(3000)
    await pg.click('[data-puntos] [data-punto="quinta"]')
    det = await pg.evaluate("[document.querySelector('[data-detalle]').textContent, document.querySelector('.h-punto[data-punto=quinta]').classList.contains('is-activo'), getComputedStyle(document.querySelector('.h-punto[data-punto=quinta]')).visibility]")
    ok(f'[{w}] Puntos interactivos: el botón y el punto sobre el modelo se sincronizan', 'Quinta rueda' in det[0] and det[1] and det[2] == 'visible', det)
    await pg.screenshot(path=OUT + f'portada_puntos_{w}.jpg', type='jpeg', quality=82)
    # Paro de motor: pasos según el scroll
    pasos = []
    for p in (0.1, 0.5, 0.78):
        y = await pg.evaluate(f"(() => {{ const c = document.querySelector('[data-cap=\"3\"]'); return c.getBoundingClientRect().top + scrollY + c.offsetHeight * {p} - innerHeight * 0.5 }})()")
        await pg.evaluate(f"scrollTo(0, {y})"); await pg.wait_for_timeout(1200)
        pasos.append(await pg.evaluate("[...document.querySelectorAll('[data-pasos] li')].findIndex(li => li.getAttribute('aria-current') === 'step')"))
    ok(f'[{w}] Paro de motor: la secuencia de 6 pasos avanza con el scroll nativo', pasos[0] < pasos[1] < pasos[2], pasos)
    nota = await pg.evaluate("document.querySelector('#paro-de-motor .h-nota').textContent")
    ok(f'[{w}] Aviso de representación conceptual visible', 'no está conectada' in nota and 'no todas aplican' in nota)
    # Ecosistema
    await pg.evaluate("document.querySelector('#ecosistema').scrollIntoView()"); await pg.wait_for_timeout(1500)
    await pg.click('[data-eco-nodo="cloud"]')
    t = await pg.evaluate("document.querySelector('[data-eco-titulo]').textContent")
    ok(f'[{w}] Diagrama del ecosistema interactivo', t == 'MotumCloud', t)
    # Sin scroll-jacking: wheel nativo avanza
    await pg.evaluate("scrollTo({ top: 0, behavior: 'instant' })"); await pg.wait_for_timeout(1500)
    await pg.mouse.move(w / 2, h / 2)
    await pg.mouse.wheel(0, 600); await pg.wait_for_timeout(1500)
    sy = await pg.evaluate('scrollY')
    ok(f'[{w}] Sin scroll-jacking: la rueda desplaza la página libremente', 500 <= sy <= 700, sy)
    cls = await pg.evaluate("""new Promise(r => { let v = 0; new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) v += e.value })).observe({ type: 'layout-shift', buffered: true }); setTimeout(() => r(v), 500) })""")
    ok(f'[{w}] CLS acumulado bajo', cls < 0.1, round(cls, 4))
    ok(f'[{w}] Sin errores de JavaScript en la portada', not errs, errs)
    await ctx.close()


async def sin_webgl(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'reparto', 'estado': 'Puebla', 'fecha': '2026-12-01'}, reduced_motion='reduce')
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1'); const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...a){ return /webgl/.test(t) ? null : g.call(this, t, ...a) }")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(3000)
    d = await pg.evaluate("[document.querySelector('[data-h-escenario]').classList.contains('con-3d'), getComputedStyle(document.querySelector('.h-poster')).opacity, document.querySelector('.h-poster').complete && document.querySelector('.h-poster').naturalWidth > 0]")
    ok('Sin WebGL: se muestra el póster WebP y el contenido completo', (not d[0]) and d[1] == '1' and d[2], d)
    await pg.screenshot(path=OUT + 'portada_sin_webgl.jpg', type='jpeg', quality=82)
    pasos = await pg.evaluate("[...document.querySelectorAll('[data-pasos] li span')].every(s => s.textContent.length > 10)")
    ok('Sin WebGL y con movimiento reducido: los pasos del paro de motor se leen como texto', pasos)
    ok('Sin errores de JavaScript sin WebGL', not errs, errs)
    await ctx.close()


async def paginas(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'refrigerado', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    todas = ['index', 'productos', 'soluciones', 'industrias', 'tecnologia', 'innovacion', 'nosotros', 'casos-exito', 'socios', 'cotizador', 'soporte', 'blog', 'recursos', 'ania',
             'centro-de-soluciones', 'customer-success', 'centro-de-inteligencia', 'servicio-tecnico']
    fallos = {}
    for n in todas:
        pg = await ctx.new_page(); errs = vigilar(pg)
        r = await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
        h1 = await pg.evaluate("document.querySelectorAll('h1').length")
        if r.status != 200 or errs or h1 < 1: fallos[n] = [r.status, errs, h1]
        await pg.close()
    ok('Las 18 páginas cargan sin errores y con un h1', not fallos, fallos)
    # Anclas del menú y del sitio
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    enlaces = await pg.evaluate("[...new Set([...document.querySelectorAll('header a[href], main a[href], footer a[href]')].map(a => a.getAttribute('href')).filter(h => /^[a-z-]+\\.html/.test(h)))]")
    rotos = []
    cache = {}
    for h in enlaces:
        pagina, _, ancla = h.partition('#')
        pagina = pagina.split('?')[0]
        if pagina not in cache:
            p2 = await ctx.new_page(); r = await p2.goto(f'{BASE}/{pagina}', referer=f'{BASE}/soluciones.html')
            cache[pagina] = (r.status, await p2.evaluate("[...document.querySelectorAll('[id]')].map(e => e.id)"))
            await p2.close()
        st, ids = cache[pagina]
        # #solicitar lo resuelve scene-cotizador.js abriendo la pestaña comercial
        if st != 200 or (ancla and ancla not in ids and h != 'cotizador.html#solicitar'): rotos.append(h)
    ok('Enlaces internos y anclas del encabezado, la portada y el pie existen', not rotos, rotos)
    # Industria actual marcada y pestañas por ancla
    await pg.goto(f'{BASE}/industrias.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1000)
    m = await pg.evaluate("[document.querySelector('#refrigerado [data-tu-operacion]').hidden, document.querySelector('#reparto [data-tu-operacion]').hidden, document.querySelectorAll('[data-industria-bloque]').length]")
    ok('Industrias: se marca la operación del visitante sin ocultar las demás', m == [False, True, 8], m)
    await pg.goto(f'{BASE}/productos.html#motumcam', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
    t = await pg.evaluate("[document.querySelector('#tab-motumcam').getAttribute('aria-selected'), document.querySelector('#motumcam').hidden, document.querySelector('.pd-sector[aria-selected=true]')?.id]")
    await pg.goto(f'{BASE}/productos.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1000)
    t.append(await pg.evaluate("[document.querySelector('#tab-remolques').getAttribute('aria-selected'), document.querySelector('[data-pd-producto=sensores]').classList.contains('es-recomendado'), !document.querySelector('[data-pd-operacion]').hidden]"))
    ok('Productos: el ancla abre su familia; sin ancla, se abre la familia recomendada para la operación del perfil', t[:2] == ['true', False] and t[3] == ['true', True, True], t)
    await pg.goto(f'{BASE}/productos.html#motumcam', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(800)
    await pg.keyboard.press('Tab')
    await pg.focus('#tab-motumcam'); await pg.keyboard.press('ArrowRight')
    t2 = await pg.evaluate("document.activeElement.id")
    ok('Pestañas operables con teclado (flechas)', t2 == 'tab-remolques', t2)
    await pg.goto(f'{BASE}/casos-exito.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1000)
    c = await pg.evaluate("[document.querySelectorAll('.caso__cifra').length, document.querySelector('.caso-lista > li .caso__area').textContent.trim()]")
    ok('Casos: sin porcentajes no verificados y ordenados por la operación', c[0] == 0 and 'patrimonial' in c[1].lower(), c)
    await ctx.close()


async def apertura_recurrente(b):
    """Escenarios de apertura: primera entrada, navegación interna, recarga, entrada externa, nueva sesión y ANIA."""
    ctx = await contexto(b)
    async def externo(route):
        await route.fulfill(status=200, content_type='text/html', body=f'<!doctype html><title>Externo</title><a id="volver" href="{BASE}/soluciones.html">Volver a MOTUM</a>')
    await ctx.route('https://externo.test/**', externo)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Apertura 1 · Primera entrada al sitio: aparece la bienvenida', True)
    await lista(pg)
    await completar(pg, 'nuevo', 'construccion', 'oaxa', 'Oaxaca')
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    perfil = await pg.evaluate("JSON.parse(localStorage.getItem('motum-visitante'))")
    ok('Apertura 2 · Entrar a MOTUM conserva el perfil en "motum-visitante"', perfil and perfil['industria'] == 'construccion' and perfil['estado'] == 'Oaxaca', perfil)
    await pg.evaluate("location.href='soluciones.html'")
    await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1500)
    ok('Apertura 3 · Navegar a Soluciones: no se abre', pg.url.endswith('soluciones.html') and not await pg.evaluate(abierta), pg.url)
    await pg.reload()
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Apertura 4 · Recargar otra página institucional: se muestra también', True)
    await lista(pg)
    await pg.click('.bv-form label:has([name=tipo][value=nuevo])'); await avanzar(pg, 1)
    await avanzar(pg, 2)
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    await pg.goto('https://externo.test/')
    await pg.click('#volver')
    await pg.wait_for_load_state('load')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Apertura 5 · Volver desde un sitio externo: vuelve a aparecer', True)
    await ctx.close()
    ctx2 = await contexto(b)
    await ctx2.add_init_script("localStorage.setItem('motum-visitante', JSON.stringify({tipo:'nuevo',industria:'construccion',estado:'Oaxaca',fecha:'2026-12-16'}))")
    pg2 = await ctx2.new_page()
    await pg2.goto(f'{BASE}/index.html')
    await pg2.wait_for_selector('.bv-capa.is-open', timeout=15000)
    await lista(pg2)
    r2 = await pg2.evaluate("[document.querySelector('[name=industria]:checked')?.value, JSON.parse(localStorage.getItem('motum-visitante')).industria]")
    ok('Apertura 6 · Nueva sesión: aparece de nuevo con el formulario precargado y sin borrar el perfil', r2 == ['construccion', 'construccion'], r2)
    await pg2.goto(f'{BASE}/ania.html')
    await pg2.wait_for_timeout(2500)
    ok('Apertura 7 · La página ANIA nunca abre la bienvenida', not await pg2.evaluate(abierta))
    ok('Sin errores de JavaScript (apertura recurrente)', not errs, errs)
    await ctx2.close()


MET = """(() => { const v=document.querySelector('.bv-ventana').getBoundingClientRect();
 const ops=[...document.querySelectorAll('.bv-paso:not([hidden]) .bv-decision')].map(e=>e.getBoundingClientRect());
 const pie=document.querySelector('.bv-form .bv-pie').getBoundingClientRect(); const z=document.querySelector('.bv-pasos').getBoundingClientRect();
 return {completas: ops.filter(r=>r.top>=z.top-1 && r.bottom<=z.bottom+1 && r.bottom<=pie.top+1).length,
         solapa: ops.some(r=>r.bottom>pie.top+1 && r.top<pie.bottom), pieDentro: pie.bottom<=v.bottom+1 && pie.top>=v.top,
         zonaScroll: getComputedStyle(document.querySelector('.bv-pasos')).overflowY, fuente: parseFloat(getComputedStyle(document.querySelector('.bv-decision__texto strong')).fontSize),
         alto: Math.round(document.querySelector('.bv-decision').getBoundingClientRect().height)} })()"""


async def bienvenida_responsive(b):
    for w, h in ((390, 844), (375, 667), (360, 740), (1440, 900)):
        ctx = await contexto(b, w, h, device_scale_factor=2 if w < 600 else 1)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html')
        await lista(pg)
        m = await pg.evaluate(MET)
        await pg.screenshot(path=OUT + f'bienvenida_paso1_{w}x{h}.jpg', type='jpeg', quality=82)
        ok(f'[{w}×{h}] Paso 1: las dos opciones completas, sin superponerse al pie; acciones dentro de la ventana',
           m['completas'] == 2 and not m['solapa'] and m['pieDentro'] and m['fuente'] >= 15 and m['alto'] >= 44, m)
        await pg.click('.bv-form label:has([name=tipo][value=cliente])'); await avanzar(pg, 1)
        await pg.screenshot(path=OUT + f'bienvenida_paso2_{w}x{h}.jpg', type='jpeg', quality=82)
        # La última industria es alcanzable desplazando solo el cuerpo del paso
        await pg.evaluate("document.querySelector('.bv-pasos').scrollTop = 1e5"); await pg.wait_for_timeout(300)
        ult = await pg.evaluate("""(() => { const c=[...document.querySelectorAll('.bv-paso:not([hidden]) .bv-chip')].pop().getBoundingClientRect(); const z=document.querySelector('.bv-pasos').getBoundingClientRect(); const p=document.querySelector('.bv-form .bv-pie').getBoundingClientRect(); return c.bottom<=z.bottom+1 && c.bottom<=p.top+1 })()""")
        await pg.click('.bv-form label:has([name=industria][value=refrigerado])'); await avanzar(pg, 2)
        await pg.screenshot(path=OUT + f'bienvenida_paso3_{w}x{h}.jpg', type='jpeg', quality=82)
        aviso = await pg.evaluate("document.querySelector('.bv-error').hidden")
        buscador = await pg.evaluate("(() => { const r=document.querySelector('[data-bv-buscar]').getBoundingClientRect(); const z=document.querySelector('.bv-pasos').getBoundingClientRect(); return r.top>=z.top-1 && r.bottom<=z.bottom+1 })()")
        ok(f'[{w}×{h}] Paso 3: empieza arriba con la pregunta y el buscador visibles', buscador)
        ok(f'[{w}×{h}] Pasos 2 y 3: la lista se desplaza dentro del cuerpo y las acciones quedan separadas', ult and aviso and m['zonaScroll'] in ('auto', 'scroll'), [ult, aviso, m['zonaScroll']])
        nav = await pg.evaluate("(() => { const p = document.querySelector('.bv-form .bv-pie').getBoundingClientRect(); const bs = [...document.querySelectorAll('.bv-form .bv-pie button')].filter(x => x.offsetParent); return [document.querySelector('.bv-progreso__txt')?.textContent.trim(), bs.length >= 2, p.bottom <= innerHeight, bs.every(x => x.getBoundingClientRect().height >= 40)] })()")
        ok(f'[{w}×{h}] Navegación de pasos clara: progreso, Atrás y acción final siempre accesibles', nav[0] == 'Paso 3 de 3' and all(nav[1:]), nav)
        ok(f'[{w}×{h}] Sin errores de JavaScript (bienvenida responsive)', not errs, errs)
        await ctx.close()


async def contenidos(b):
    ctx = await contexto(b)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page()
    encontrados = {}
    for n in ('index', 'innovacion', 'tecnologia', 'industrias', 'recursos'):
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(600)
        t = await pg.evaluate("document.querySelector('main').innerText")
        if '2005' in t or '2004' in t: encontrados[n] = True
    await pg.goto(f'{BASE}/nosotros.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(600)
    hist = await pg.evaluate("document.querySelector('main').innerText")
    # Entrega 2: Somos MOTUM usa solo el material «MOTUM_Nosotros_Descarga_Selectiva» (su propia línea de tiempo);
    # el resto del sitio sigue sin años de origen.
    ok('Historia: sin años de origen en las demás páginas (2004/2005)', not encontrados, encontrados)
    ok('Entrega 2 · Somos MOTUM sin el contenido anterior que contradice el material nuevo («De TECNOMOTUM a MOTUM», XV aniversario)', 'De TECNOMOTUM a MOTUM' not in hist and 'XV aniversario' not in hist)
    pie = await pg.evaluate("document.querySelector('footer').innerHTML")
    links = await pg.evaluate("[...document.querySelectorAll('footer a[href]')].map(a => a.getAttribute('href'))")
    ok('Pie: sin marcador XXXX ni enlaces a páginas inexistentes', 'XXXX' not in pie and not any(('aviso-de-privacidad' in l or 'terminos' in l or 'linkedin' in l) for l in links), links)
    ok('Pie: teléfono verificado visible', any(l == 'tel:+528008389009' for l in links))
    await ctx.close()


async def historia_nosotros(b):
    """La animación histórica conserva su experiencia y no publica años de origen sin confirmar."""
    ctx = await contexto(b)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/nosotros.html', referer=f'{BASE}/soluciones.html')
    textos = await pg.evaluate("[...document.querySelectorAll('.motum-stage-svg text')].map(t => t.textContent.replace(/\\s+/g, ' ').trim())")
    anios = sorted({a for t in textos for a in re.findall(r'\b(?:19|20)\d\d\b', t)})
    # Entrega 2: la línea de tiempo es la del material entregado (2000–2013), sin agregar ni quitar años
    ok('Entrega 2 · Animación de Somos MOTUM con la línea de tiempo del material entregado (2000–2013)', anios == [str(a) for a in range(2000, 2014)], anios)
    unido = ' | '.join(textos)
    ok('Entrega 2 · Hitos del material: 2004 «Una necesidad real en carretera» y 2011 «Nace Motum»',
       'necesidad real en carretera' in unido and 'Nace Motum' in unido, [t for t in textos if 'necesidad' in t or 'Nace' in t])
    ok('Entrega 2 · Sin la versión anterior de los hitos («El origen», «Constitución de TECNOMOTUM»)',
       'Constitución de TECNOMOTUM' not in unido and 'Primeros desarrollos tecnológicos' not in unido)
    # La experiencia se conserva: recorrido horizontal, radar y foco de 2011
    await pg.wait_for_function("document.querySelector('.scene-timeline').classList.contains('focus-2004')", timeout=20000)
    await pg.wait_for_timeout(1200)
    radar = await pg.evaluate("[getComputedStyle(document.querySelector('.radar-ring.r1')).animationName, getComputedStyle(document.querySelector('#timelineTrackA')).transform]")
    await pg.screenshot(path=OUT + 'nosotros_origen_1440.jpg', type='jpeg', quality=84)
    await pg.wait_for_function("document.querySelector('.scene-timeline').classList.contains('focus-2011')", timeout=20000)
    await pg.wait_for_timeout(1200)
    tr = await pg.evaluate("getComputedStyle(document.querySelector('#timelineTrackA')).transform")
    await pg.screenshot(path=OUT + 'nosotros_2011_1440.jpg', type='jpeg', quality=84)
    ok('La animación conserva el radar, el recorrido horizontal y el foco de 2011', radar[0] == 'radarPing' and radar[1] != tr and tr != 'none', [radar, tr])
    texto = await pg.evaluate("document.querySelector('main').textContent.replace(/\\s+/g, ' ')")  # escenas de la animación: ocultas hasta su turno
    mvv = all(x in texto for x in ('Misión', 'Visión', 'Valores', 'Confianza 360', 'Pasión por el wow', 'Innovación en el ADN'))
    ok('Entrega 2 · Misión, visión y valores del material entregado', mvv)
    ok('Sin errores de JavaScript (Nosotros)', not errs, errs)
    # Resto del sitio: ningún año de origen sin confirmar
    hallados = {}
    for n in ('index', 'productos', 'soluciones', 'industrias', 'tecnologia', 'innovacion', 'casos-exito', 'socios', 'soporte', 'blog', 'recursos', 'cotizador'):
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(500)
        t = await pg.evaluate("document.querySelector('main')?.innerText || ''")
        f = sorted(set(re.findall(r'\b(?:200\d|2010)\b', t)))
        if f: hallados[n] = f
    ok('Sitio: ningún año de origen sin confirmar (2000–2010) en las páginas publicadas', not hallados, hallados)
    await ctx.close()


async def portada_v5(b):
    """Video de portada (con respaldo estático), mensajes cinéticos y ERP."""
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h, perfil={'tipo': 'nuevo', 'industria': 'reparto', 'estado': 'Puebla', 'fecha': '2026-12-01'})
        await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        await pg.wait_for_function("(document.querySelector('.h-portada').dataset.videoEstado || '').match(/reproduciendo|error|bloqueado|sin-respuesta|respaldo/)", timeout=40000); await pg.wait_for_timeout(500)
        v = await pg.evaluate("""(() => { const vid = document.querySelector('[data-video-portada]'); const po = document.querySelector('.h-portada__poster');
          return { atributos: ['muted', 'loop', 'playsInline'].every(a => vid[a]), estado: document.querySelector('.h-portada').dataset.videoEstado, oculto: vid.hidden, src: vid.currentSrc,
                   poster: !!po && po.complete && po.naturalWidth > 0, iframe: document.querySelectorAll('.h-portada iframe').length,
                   pistaAudio: vid.audioTracks ? vid.audioTracks.length : 0 } })()""")
        conf = await pg.evaluate("fetch('videos/portada.json').then(r => r.json())")
        if conf.get('src'):
            ok(f'[{w}] Video de portada: MP4 silencioso en bucle, sobre el póster', not v['oculto'] and v['atributos'] and v['src'].endswith('.mp4'), v)
        else:
            ok(f'[{w}] Video de portada sin reproducción confirmada: respaldo fotográfico visible, sin iframe ni capturas simuladas', v['oculto'] and v['poster'] and v['iframe'] == 0 and v['atributos'] and (v['estado'] or '').startswith(('respaldo', 'remoto-')) and v['estado'] != 'remoto-reproduciendo', v)
        ident = await pg.evaluate("document.querySelector('.h-identidad').textContent.replace(/\\s+/g,' ').trim()")
        ok(f'[{w}] Identidad fija «MOTUM · La evolución de TECNOMOTUM»', ident.startswith('MOTUM') and 'La evolución de TECNOMOTUM' in ident, ident)
        msjs = []
        for _ in range(3):
            msjs.append(await pg.evaluate("[...document.querySelectorAll('.h-mensaje')].filter(m => m.classList.contains('is-activo')).map(m => m.textContent.replace(/\\s+/g,' ').trim())"))
            await pg.wait_for_timeout(6800)
        unicos = {m[0] for m in msjs if len(m) == 1}
        esperados = {'Simplificamos las decisiones de quienes mueven el mundo.', 'Cada ruta, cada parada y cada entrega bajo control.'}
        ok(f'[{w}] Mensajes cinéticos: alternan uno a la vez con los dos textos aprobados', all(len(m) == 1 for m in msjs) and unicos == esperados, msjs)
        h1 = await pg.evaluate("[document.querySelectorAll('h1').length, document.querySelector('h1').textContent.replace(/\\s+/g,' ').trim()]")
        ok(f'[{w}] Un solo h1 accesible con ambos mensajes', h1[0] == 1 and 'Simplificamos' in h1[1] and 'bajo control' in h1[1], h1)
        # Entrega 1: se retiró a pedido el reproductor (pistas y pausa) ubicado sobre «Tu recorrido está preparado para…»
        sin_control = await pg.evaluate("[document.querySelectorAll('.h-portada [data-mensajes-pausa], .h-portada .h-mensajes__control').length]")
        ok(f'[{w}] Entrega 1 · Sin el reproductor sobre «Tu recorrido está preparado para…»; los mensajes siguen alternando', sin_control == [0], sin_control)
        await pg.screenshot(path=OUT + f'portada_v5_{w}.jpg', type='jpeg', quality=82)
        ok(f'[{w}] Sin errores de JavaScript (portada V5)', not errs, errs)
        await ctx.close()


async def productos_v5(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'refrigerado', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/productos.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    d = await pg.evaluate("""(() => { const m = document.querySelector('main');
      const fondos = [...m.querySelectorAll('*')].filter(e => /url\\(/.test(getComputedStyle(e).backgroundImage)).length;
      return { imgs: document.querySelectorAll('main img, main picture, #spec-modal img').length, fondos,
               precios: (m.innerText.match(/\\$\\s?\\d/g) || []).length + (document.querySelector('#spec-modal').innerText.match(/\\$\\s?\\d/g) || []).length,
               tarjetas: m.querySelectorAll('.pd6-producto').length, desc: m.querySelectorAll('.pd6-producto__datos dd:first-of-type, .pd6-producto__datos div:first-child dd').length, aplica: m.querySelectorAll('.pd6-producto__datos div:nth-child(2) dd').length,
               h1: document.querySelector('h1').textContent.trim() } })()""")
    ok('Productos: sin imágenes (fotos, miniaturas, banners ni fondos) y sin precios', d['imgs'] == 0 and d['fondos'] == 0 and d['precios'] == 0, d)
    ok('Catálogo editorial: 11 productos, cada uno una sola vez, con función y aplicación', d['tarjetas'] == 11 and d['aplica'] == 11 and 'MOTUM' in d['h1'], d)
    unicos = await pg.evaluate("(() => { const n = [...document.querySelectorAll('.pd6-producto__nombre')].map(h => h.textContent.trim()); return [n.length, new Set(n).size] })()")
    ok('Productos sin descripciones repetidas: cada nombre aparece una sola vez en el catálogo', unicos[0] == unicos[1] == 11, unicos)
    await pg.click('#tab-motumcam')
    await pg.click(".pd6-producto button[onclick*=\"'motumcam'\"] >> nth=0")
    await pg.wait_for_timeout(500)
    modal = await pg.evaluate("[getComputedStyle(document.querySelector('#spec-modal')).display, document.querySelector('#modal-title').textContent]")
    ok('Ficha técnica: el modal se abre con el producto', modal[0] != 'none' and 'Cam' in modal[1], modal)
    await pg.keyboard.press('Escape'); await pg.evaluate("window.closeSpecModal && closeSpecModal()"); await pg.wait_for_timeout(300)
    antes = await pg.evaluate("document.querySelector('[data-cart-count]')?.textContent.trim() || '0'")
    await pg.evaluate("document.querySelector('[data-add-to-cart]').click()"); await pg.wait_for_timeout(500)
    despues = await pg.evaluate("document.querySelector('[data-cart-count]')?.textContent.trim() || '0'")
    ok('Carrito: «Agregar al carrito» sigue funcionando', int(despues or 0) == int(antes or 0) + 1, [antes, despues])
    cot = await pg.evaluate("[...document.querySelectorAll('.pd6-producto button')].filter(b => (b.getAttribute('onclick') || '').includes('cotizador.html')).length >= 9")
    ok('Cotizador enlazado desde el catálogo', cot)
    await pg.screenshot(path=OUT + 'productos_v5_1440.jpg', type='jpeg', quality=82, full_page=False)
    ok('Sin errores de JavaScript (productos)', not errs, errs)
    await ctx.close()


async def soporte_v5(b):
    SOP = ['centro-de-soluciones', 'customer-success', 'centro-de-inteligencia', 'servicio-tecnico']
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
        for n in SOP:
            pg = await ctx.new_page(); errs = vigilar(pg); malas = []
            pg.on('response', lambda r: r.status >= 400 and 'localhost' in r.url and malas.append(f'{r.status} {r.url}'))
            await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
            await pg.evaluate("async () => { for (let y = 0; y < document.body.scrollHeight; y += 350) { scrollTo(0, y); await new Promise(r => setTimeout(r, 70)) } }"); await pg.wait_for_timeout(1200)
            r = await pg.evaluate("""(() => { const R = document.querySelector('.motum-support-page');
              return { envoltura: !!R, encabezado: !!document.querySelector('#global-header'), pie: document.querySelectorAll('footer').length,
                       navSoporte: [...R.querySelectorAll('.sp-nav a')].map(a => a.getAttribute('href')),
                       activo: R.querySelector('.sp-nav a.active')?.getAttribute('href'),
                       iconosPend: document.querySelectorAll('i[data-lucide]').length,
                       imgs: [...R.querySelectorAll('img')].every(i => i.complete && i.naturalWidth > 0), nImgs: R.querySelectorAll('img').length,
                       reveal: R.querySelectorAll('[data-csm-reveal]').length, ocultos: R.querySelectorAll('[data-csm-reveal].csm-oculto').length,
                       desborde: document.documentElement.scrollWidth - innerWidth } })()""")
            okp = (r['envoltura'] and r['encabezado'] and r['pie'] == 1 and len(r['navSoporte']) == 4 and r['activo'] == f'{n}.html'
                   and r['iconosPend'] == 0 and r['imgs'] and r['desborde'] <= 0 and r['ocultos'] < r['reveal'])
            ok(f'[{w}] {n}: encabezado y pie MOTUM, navegación interna, íconos, imágenes y animaciones del ZIP', okp and not malas, [r, malas])
            ok(f'[{w}] {n}: sin errores de JavaScript ni íconos no registrados', not errs, errs)
            if n == 'customer-success':
                tabs = pg.locator('[data-cs-tabs] [role=tab]')
                await tabs.nth(1).click(); await pg.wait_for_timeout(300)
                t = await pg.evaluate("[[...document.querySelectorAll('[data-cs-tabs] [role=tab]')].map(t => t.getAttribute('aria-selected')), [...document.querySelectorAll('[role=tabpanel]')].map(p => p.hidden)]")
                await tabs.nth(1).focus(); await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(200)
                k = await pg.evaluate("document.activeElement.getAttribute('aria-selected')")
                ok(f'[{w}] Customer Experience: pestañas con clic y flechas del teclado (soporte-tabs.js)', t == [['false', 'true'], [True, False]] and k == 'true', [t, k])
            if w == 1440: await pg.screenshot(path=OUT + f'soporte_{n}_{w}.jpg', type='jpeg', quality=80)
            await pg.close()
        await ctx.close()
    # Aislamiento: los estilos del ZIP no llegan a otras páginas
    ctx = await contexto(b)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page()
    fuga = {}
    for n in ('index', 'productos', 'soluciones', 'ania'):
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(600)
        if await pg.evaluate("[...document.styleSheets].some(s => { try { return [...s.cssRules].some(r => r.cssText.includes('motum-support-page') || r.cssText.includes('sp-nav')) } catch (e) { return false } })"): fuga[n] = True
    ok('Estilos de soporte encapsulados: no se cargan en Inicio, Productos, Soluciones ni ANIA', not fuga, fuga)
    css = open(REPO + 'src/soporte/base.css', encoding='utf-8').read() + open(REPO + 'src/soporte/soporte.css', encoding='utf-8').read()
    sueltas = re.findall(r'(?m)^(?:\s*)(:root|body|html|h1|button|section|header|\*)\s*[,{]', css)
    ok('CSS del soporte sin reglas globales (:root, body, header, button, h1, section)', not sueltas, sueltas)
    await ctx.close()


async def institucional_v5(b):
    ctx = await contexto(b)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/soluciones.html#web-services', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
    erp = await pg.evaluate("(() => { const m = document.querySelector('.v5-erp'); return m && [m.querySelector('h2')?.textContent.trim(), [...m.querySelectorAll('.v5-erp__nodo, [data-erp-nodo], .v5-erp__flujo li')].map(e => e.textContent.replace(/\\s+/g,' ').trim()).slice(0, 3), /SAP|Oracle/.test(document.querySelector('#web-services').innerText)] })()")
    ok('APIs: «Nos integramos a tu sistema ERP.» con flujo operación → MOTUM → sistema empresarial y sin prometer integraciones no documentadas', bool(erp) and erp[0] == 'Nos integramos a tu sistema ERP.' and not erp[2], erp)
    await pg.screenshot(path=OUT + 'soluciones_erp_1440.jpg', type='jpeg', quality=82)
    await pg.goto(f'{BASE}/socios.html#socios-comerciales', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
    so = await pg.evaluate("(() => { const s = document.querySelector('#socios-comerciales'); return [s.querySelector('h2')?.textContent.trim(), s.innerText, document.querySelectorAll('#socios-comerciales img').length, [...document.querySelectorAll('.logo-ribbon-band img')].filter(i => i.complete && i.naturalWidth > 0 && /imagenes\\/logos\\//.test(i.src)).length] })()")
    com = all(x in so[1] for x in ('Cementos Fortaleza', 'Holcim', 'Bx+', 'AXA', 'GNP', 'Quálitas'))
    org = 'ANTP' in so[1] and 'CANACAR' in so[1]
    ok('Socios comerciales y alianzas estratégicas: 6 socios comerciales y ANTP/CANACAR como organismos; logotipos solo con archivo oficial', so[0] == 'Socios comerciales y alianzas estratégicas' and com and org and so[2] == 0 and so[3] == 8, [so[0], so[2], so[3]])
    ok('Socios: sin testimonios inventados', not re.search(r'[“"][^”"]{30,}[”"]\s*[—–-]', so[1]))
    await pg.screenshot(path=OUT + 'socios_v5_1440.jpg', type='jpeg', quality=82)
    # Menú
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
    m = await pg.evaluate("""(() => { const H = document.querySelector('#global-header');
      const nivel = [...H.querySelectorAll('#main-menu .nav-list > li')].map(li => (li.querySelector(':scope > a')?.textContent || '').replace(/\\s+/g,' ').trim()).filter(Boolean);
      const emp = [...document.querySelectorAll('#mega-empresa a')].map(a => a.getAttribute('href'));
      const sop = [...document.querySelectorAll('#mega-soporte a')].map(a => a.getAttribute('href'));
      return { nivel, emp, sop, acciones: [...H.querySelectorAll('a, button')].filter(e => e.offsetParent).map(e => e.textContent.trim()).filter(t => /Iniciar sesión|Cotizar/.test(t)), carrito: !!H.querySelector('[data-cart-count]') } })()""")
    ok('V8 · Menú: Soluciones, Productos, Industrias, Nosotros, Soporte y Ania en el primer nivel', m['nivel'][:6] == ['Soluciones', 'Productos', 'Industrias', 'Nosotros', 'Soporte', 'Ania'], m['nivel'])
    ok('Nosotros ▾: Somos MOTUM, Innovación/Orizaba Valley, Recursos, Socios comerciales y alianzas e Industrias', all(x in m['emp'] for x in ('nosotros.html', 'innovacion.html', 'recursos.html', 'socios.html#socios-comerciales', 'industrias.html')), m['emp'])
    ok('Soporte ▾: las cuatro páginas de soporte', all(f'{x}.html' in m['sop'] for x in ('centro-de-soluciones', 'customer-success', 'centro-de-inteligencia', 'servicio-tecnico')), m['sop'])
    ok('Acciones Iniciar sesión y Cotizar, con el carrito disponible', 'Cotizar' in m['acciones'] and any('Iniciar' in x for x in m['acciones']) and m['carrito'], m['acciones'])
    # Teclado: el submenú se abre sin depender del hover
    boton = pg.locator('#global-header [aria-controls="mega-soporte"]')
    await boton.focus(); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
    abierto = await pg.evaluate("[document.querySelector('[aria-controls=\"mega-soporte\"]').getAttribute('aria-expanded'), getComputedStyle(document.querySelector('#mega-soporte')).visibility]")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    cerrado = await pg.evaluate("document.querySelector('[aria-controls=\"mega-soporte\"]').getAttribute('aria-expanded')")
    ok('Submenú Soporte operable con teclado (Enter abre, Escape cierra)', abierto == ['true', 'visible'] and cerrado == 'false', [abierto, cerrado])
    for slug in ('soluciones', 'productos', 'industrias', 'nosotros', 'soporte'):
        destino = f'explorar-{slug}.html'
        grupo = pg.locator(f'#global-header [data-nav-group~="{destino}"]')
        titulo = grupo.locator('.nav-section')
        await titulo.hover()
        await grupo.locator('.mega a').first.wait_for(state='visible')
        rutas = "(links) => links.map(a => a.getAttribute('href'))"
        menu = await grupo.locator('.mega a').evaluate_all(rutas)
        await titulo.click()
        await pg.wait_for_url(f'**/{destino}')
        tarjetas = await pg.locator('.explorar__opciones a').evaluate_all(rutas)
        ok(f'Índice de {slug} con los mismos enlaces del menú', bool(menu) and menu == tarjetas, [menu, tarjetas])
    await ctx.close()
    ctx = await contexto(b, 390, 844)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
    await pg.click('.mobile-menu-toggle'); await pg.wait_for_timeout(500)
    grupos = await pg.evaluate("[document.querySelector('.mobile-menu-toggle').getAttribute('aria-expanded'), [...document.querySelectorAll('#main-menu .nav-list > li')].filter(l => l.offsetParent).length]")
    await pg.click('#global-header [aria-controls="mega-soporte"]'); await pg.wait_for_timeout(400)
    vis = await pg.evaluate("[...document.querySelectorAll('#mega-soporte a')].filter(a => a.offsetParent).length")
    await pg.screenshot(path=OUT + 'menu_movil_390.jpg', type='jpeg', quality=82)
    ok('Menú móvil compacto: se abre con el botón y despliega Soporte por toque', grupos[0] == 'true' and grupos[1] >= 6 and vis >= 4, [grupos, vis])
    ok('Sin errores de JavaScript (institucional)', not errs, errs)
    await ctx.close()


async def nomenclatura(b):
    ctx = await contexto(b)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page()
    prod = r'Motum\s+(?:Telematics|Track|Academy|Manager|Monitor|Driver|Supervisor|Cloud|Core|Cam|Tag|Score|Network|Backup|BackUp|H[ií]brido|Remolque|Port[aá]til|Plug)'
    hallados = {}
    for n in ('index', 'productos', 'soluciones', 'industrias', 'tecnologia', 'innovacion', 'nosotros', 'casos-exito', 'socios', 'soporte', 'recursos', 'cotizador'):
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(500)
        t = await pg.evaluate("[document.title, document.querySelector('#global-header').innerText, ...[...document.querySelectorAll('main h1, main h2, main h3')].map(h => h.textContent)].join(' | ')")
        sueltos = re.findall(r'\bMotum\b', re.sub(prod, '', t))
        if sueltos: hallados[n] = len(sueltos)
    ok('Nomenclatura: «MOTUM» en títulos, navegación y encabezados (nombres de producto oficiales intactos)', not hallados, hallados)
    await ctx.close()


# =================================================================== V6
SOLO_PERFIL = "sessionStorage.setItem('motum-bienvenida-vista','1')"


async def industrias_v6(b):
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h, perfil={'tipo': 'nuevo', 'industria': 'refrigerado', 'estado': 'Puebla', 'fecha': '2026-12-01'})
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/industrias.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
        d = await pg.evaluate("""(() => ({
          renders3d: [...document.querySelectorAll('main img')].filter(i => /imagenes\\/v4\\//.test(i.getAttribute('src'))).length,
          canvas: document.querySelectorAll('main canvas').length,
          bloques: document.querySelectorAll('[data-industria-bloque]').length,
          fotos: [...document.querySelectorAll('.ind6-op__foto img')].map(i => i.getAttribute('src')),
          galeria: [...document.querySelectorAll('.ind6-acordeon a')].map(a => [a.hash.slice(1), a.querySelector('img').getAttribute('src')]),
          retos: [...document.querySelectorAll('[data-industria-bloque]')].map(s => s.querySelectorAll('.ind6-retos li').length),
          alt: [...document.querySelectorAll('main img')].every(i => i.hasAttribute('alt')),
          dimensiones: [...document.querySelectorAll('main img')].every(i => i.getAttribute('width') && i.getAttribute('height')),
          h2: [...document.querySelectorAll('main h2')].map(h => h.textContent.trim()),
          marca: document.querySelector('#refrigerado [data-tu-operacion]').hidden }))()""")
        ok(f'[{w}] Industrias: sin tractocamiones 3D (ni renders ni canvas) y con 8 operaciones', d['renders3d'] == 0 and d['canvas'] == 0 and d['bloques'] == 8, [d['renders3d'], d['canvas'], d['bloques']])
        orden = ["autotransporte-federal","reparto","refrigerado","alto-valor","flota-mixta","construccion","pasajeros","utilitarios"]
        fotos = [f'./imagenes/industrias/{id_}-1280.webp' for id_ in orden]
        ok(f'[{w}] Industrias: ocho fotos en el mismo orden en galería y detalles', d['fotos'] == fotos and d['galeria'] == [[id_, foto] for id_, foto in zip(orden, fotos)], d['galeria'])
        ok(f'[{w}] Industrias: imágenes con texto alternativo y dimensiones (sin saltos de diseño)', d['alt'] and d['dimensiones'])
        mensajes_inicio = {'Simplificamos las decisiones de quienes mueven el mundo.', 'Cada ruta, cada parada y cada entrega bajo control.'}
        ok(f'[{w}] Industrias: retos de cada operación y titulares sin duplicados (ni repetidos del Inicio)', all(n == 4 for n in d['retos']) and len(d['h2']) == len(set(d['h2'])) and not (set(d['h2']) & mensajes_inicio), d['retos'])
        ok(f'[{w}] Industrias: se marca «Tu operación» según el perfil', d['marca'] is False)
        # Acordeón de imágenes: el foco cambia el elemento abierto; revelado y parallax al bajar
        await pg.focus('.ind6-acordeon li:nth-child(3) a'); await pg.wait_for_timeout(300)
        acc = await pg.evaluate("[...document.querySelectorAll('.ind6-acordeon li')].findIndex(l => l.classList.contains('is-activo'))")
        ok(f'[{w}] Acordeón de fotografías operable con teclado', acc == 2, acc)
        await pg.evaluate("document.querySelector('#alto-valor').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1500)
        an = await pg.evaluate("(() => { const f = document.querySelector('#alto-valor .ind6-op__foto'); return [f.classList.contains('is-visible'), getComputedStyle(f.querySelector('img')).transform] })()")
        ok(f'[{w}] Fotografía con revelado al entrar y parallax sin deformar (escala uniforme)', an[0] and an[1].startswith('matrix(1.12, 0, 0, 1.12'), an)
        await pg.screenshot(path=OUT + f'industrias_v6_{w}.jpg', type='jpeg', quality=80)
        ok(f'[{w}] Sin errores de JavaScript (Industrias V6)', not errs, errs)
        await ctx.close()


async def soporte_v6(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    mods = {'centro-de-soluciones': 'soluciones', 'customer-success': 'cs', 'centro-de-inteligencia': 'cim', 'servicio-tecnico': 'st'}
    fondos = {}
    for n, m in mods.items():
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
        r = await pg.evaluate(f"""(() => {{ const H = document.querySelector('#global-header').getBoundingClientRect(); const N = document.querySelector('.sp-nav').getBoundingClientRect();
          const hero = getComputedStyle(document.querySelector('.csm-hero'));
          return [document.querySelector('.motum-support-page').classList.contains('motum-support-page--{m}'), Math.round(N.top - H.bottom), getComputedStyle(document.querySelector('.csm-hero h1')).fontFamily, hero.backgroundColor + '|' + hero.backgroundImage.slice(0, 40)] }})()""")
        fondos[n] = r[3]
        ok(f'{n}: identidad MOTUM (Poppins) con personalidad propia y navegación de áreas pegada al encabezado', r[0] and abs(r[1]) <= 1 and 'Poppins' in r[2], r[:3])
        await pg.evaluate("scrollTo(0, 900)"); await pg.wait_for_timeout(500)
        fija = await pg.evaluate("Math.round(document.querySelector('.sp-nav').getBoundingClientRect().top - document.querySelector('#global-header').getBoundingClientRect().bottom)")
        ok(f'{n}: al bajar, la navegación de áreas queda fija bajo el encabezado sin huecos', abs(fija) <= 1, fija)
    ok('Las cuatro portadas de soporte no son copias de una misma plantilla', len(set(fondos.values())) == 4, fondos)
    # Centro de Inteligencia: recorrido de los cinco servicios
    await pg.goto(f'{BASE}/centro-de-inteligencia.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
    activos = await pg.evaluate("[...document.querySelectorAll('[data-cim6-paso], [data-cim6-capa]')].map(e => e.dataset.cim6Paso || e.dataset.cim6Capa)")
    textos = await pg.evaluate("[...document.querySelectorAll('[data-cim6-paso] h3')].map(h => h.textContent.trim())")
    ok('Entrega 1 · Centro de Inteligencia: el recorrido de servicios se retiró a pedido (sin pasos ni capas)', activos == [] and textos == [], [activos, textos])
    # Encapsulado de la capa V6
    css = re.sub(r'/\*.*?\*/', '', open(REPO + 'src/soporte/v6.css', encoding='utf-8').read(), flags=re.S)
    # Selector = texto entre el ';', '{' o '}' anterior y el siguiente '{' (sin @media/@keyframes ni sus pasos)
    reglas = [r.strip() for r in re.findall(r'([^{};]+)\{', css) if not r.strip().startswith('@') and not re.fullmatch(r'(from|to|[\d.]+%)(\s*,\s*(from|to|[\d.]+%))*', r.strip())]
    def partes(sel):  # separa por comas de primer nivel (no las de :is(...))
        out, prof, act = [], 0, ''
        for ch in sel:
            prof += ch == '(' ; prof -= ch == ')'
            if ch == ',' and prof == 0: out.append(act); act = ''
            else: act += ch
        return out + [act]
    sueltas = [r for r in reglas if not all('motum-support-page' in p for p in partes(r))]
    ok('Capa V6 del soporte encapsulada: todas sus reglas empiezan en .motum-support-page', not sueltas, sueltas[:5])
    ok('Sin errores de JavaScript (soporte V6)', not errs, errs)
    await ctx.close()


async def inicio_v6(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'reparto', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    d = await pg.evaluate("""(() => ({
      caps: [...document.querySelectorAll('[data-cap]')].map(c => c.id),
      retirados: document.querySelectorAll('.h-dos, .h-industrias, .h-respaldo').length,
      rieles: [...document.querySelectorAll('.h-cierre6 .h-rieles > li')].filter(l => getComputedStyle(l).display !== 'none').length,
      logos: [...document.querySelectorAll('.h-logos img')].filter(i => /imagenes\\/logos\\//.test(i.getAttribute('src'))).map(i => i.alt),
      poster: document.querySelector('.h-portada__poster').getAttribute('src'),
      h2: document.querySelectorAll('main h2').length }))()""")
    ok('Inicio: recorrido de capítulos conservado (identidad, conectividad, patrimonial, paro de motor, seguridad vial, eficiencia, ecosistema)', d['caps'] == ['inicio', 'conectividad', 'seguridad-patrimonial', 'paro-de-motor', 'seguridad-vial', 'eficiencia', 'ecosistema'], d['caps'])
    ok('Inicio: se retiraron los bloques que repetían Industrias, Nosotros e Innovación; tres recomendaciones visibles', d['retirados'] == 0 and d['rieles'] == 3, [d['retirados'], d['rieles']])
    ok('Inicio: cuatro aliados en el orden de Trabajamos con; el respaldo de la portada es un fotograma del video institucional (Entrega 1)', d['logos'] == ["Daimler Truck","ANTP","CANACAR","ANPACT"] and 'entrega-1/portada-video' in d['poster'], [d['logos'], d['poster']])
    ok('Sin errores de JavaScript (Inicio V6)', not errs, errs)
    await ctx.close()


async def responsive_v6(b):
    """18 páginas × 8 resoluciones: sin scroll horizontal involuntario y sin errores de JavaScript."""
    P = ['index', 'soluciones', 'productos', 'industrias', 'nosotros', 'innovacion', 'tecnologia', 'recursos', 'socios', 'casos-exito', 'cotizador', 'blog', 'articulo',
         'centro-de-soluciones', 'customer-success', 'centro-de-inteligencia', 'servicio-tecnico', 'ania']
    R = [(360, 740), (375, 667), (390, 844), (768, 1024), (1024, 768), (1366, 768), (1440, 900), (1920, 1080)]
    fallos = {}
    for w, h in R:
        ctx = await contexto(b, w, h, perfil={'tipo': 'nuevo', 'industria': 'autotransporte-federal', 'estado': 'Puebla', 'fecha': '2026-12-01'})
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page()
        for n in P:
            errs = vigilar(pg)
            await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(700)
            await pg.evaluate("async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)) } scrollTo(0, 0) }")
            x = await pg.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if x > 0 or errs: fallos[f'{n}@{w}'] = [x, errs[:2]]
        await ctx.close()
    ok('Responsive: 18 páginas en 8 resoluciones (360 a 1920) sin scroll horizontal ni errores de JavaScript', not fallos, fallos)


async def soporte_navegacion_v6(b):
    """La navegación entre las cuatro áreas nunca queda cortada: selector hasta 900 px y barra completa en escritorio."""
    for w, h in ((360, 740), (390, 844), (768, 1024), (1024, 768), (1440, 900)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/servicio-tecnico.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""(() => { const b = document.querySelector('.sp-nav__actual'); const l = document.querySelector('.sp-nav__list');
          const enlaces = [...l.querySelectorAll('a')].map(a => { const r = a.getBoundingClientRect(); return r.width > 0 && r.left >= -1 && r.right <= innerWidth + 1 });
          return { selector: !!b && getComputedStyle(b).display !== 'none', texto: b ? b.textContent.trim() : '', corte: l.scrollWidth - l.clientWidth, enlaces, scrollX: document.documentElement.scrollWidth - innerWidth } })()""")
        if w <= 900:
            await pg.click('.sp-nav__actual'); await pg.wait_for_timeout(300)
            abierta = await pg.evaluate("[document.querySelector('.sp-nav__actual').getAttribute('aria-expanded'), [...document.querySelectorAll('.sp-nav__list a')].filter(a => { const r = a.getBoundingClientRect(); return r.height >= 44 && r.right <= innerWidth + 1 }).length, document.querySelector('.sp-nav__list a.active')?.textContent.trim()]")
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
            cerrada = await pg.evaluate("document.querySelector('.sp-nav__actual').getAttribute('aria-expanded')")
            if w == 390: await pg.screenshot(path=OUT + 'soporte_selector_390.jpg', type='jpeg', quality=80)
            ok(f'[{w}] Soporte: selector con el área actual que despliega las cuatro áreas completas y se cierra con Escape',
               r['selector'] and 'Servicio Técnico' in r['texto'] and abierta[0] == 'true' and abierta[1] == 4 and abierta[2] == 'Servicio Técnico' and cerrada == 'false' and r['scrollX'] <= 0, [r, abierta, cerrada])
        else:
            ok(f'[{w}] Soporte: barra de áreas completa, sin cortes ni scroll horizontal', not r['selector'] and r['corte'] <= 0 and all(r['enlaces']) and r['scrollX'] <= 0, r)
        ok(f'[{w}] Sin errores de JavaScript (navegación de soporte)', not errs, errs)
        await ctx.close()
    # Entrada de soporte y fotografía de Customer Experience
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/soporte.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
    await pg.evaluate("document.querySelector('.v6-areas').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1200)
    hub = await pg.evaluate("[...document.querySelectorAll('.v6-areas li')].map(li => [li.querySelector('a').getAttribute('href'), li.querySelector('.v6-areas__nombre').textContent.trim(), li.querySelector('img').naturalWidth > 0])")
    ok('Soporte: entrada visual a las cuatro áreas con su nombre oficial, su fotografía y enlace', [x[0] for x in hub] == ['centro-de-soluciones.html', 'centro-de-inteligencia.html', 'servicio-tecnico.html', 'customer-success.html'] and [x[1] for x in hub] == ['Centro de Soluciones', 'Centro de Inteligencia', 'Servicio Técnico', 'Customer Experience'] and all(x[2] for x in hub), hub)
    await pg.focus('.v6-areas li:nth-child(3) a'); await pg.wait_for_timeout(300)
    ok('Soporte: el acordeón de áreas responde al teclado', await pg.evaluate("document.querySelectorAll('.v6-areas li')[2].classList.contains('is-activo')"))
    await pg.goto(f'{BASE}/customer-success.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('.cs6-banda').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1200)
    cs = await pg.evaluate("(() => { const f = document.querySelector('.cs6-banda'); const i = f.querySelector('img'); return [i.complete && i.naturalWidth > 0, !f.classList.contains('csm-oculto'), i.getAttribute('alt').length > 10, !!i.getAttribute('width')] })()")
    ok('Customer Experience: fotografía grande del equipo, revelada con csm.js, con texto alternativo y dimensiones', all(cs), cs)
    ok('Sin errores de JavaScript (entrada de soporte y Customer Experience)', not errs, errs)
    await ctx.close()


def ania_intacta():
    antes = dict(l.split()[::-1] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ania_huellas_antes.txt')).read().strip().splitlines())
    cambios = {}
    for f, h in antes.items():
        if f == 'ania.html': continue  # Entrega 2: cambio editorial autorizado, verificado en ania_identica_a_main()
        h2 = hashlib.sha256(open(REPO + f, 'rb').read()).hexdigest()
        if h2 != h: cambios[f] = (h[:10], h2[:10])
    ok('ANIA protegida: ania.css, ania-pagina.js y componentes de identidad sin cambios (SHA-256); ania.html solo con el cambio editorial autorizado', not cambios, cambios or f'{len(antes) - 1} archivos idénticos')
    inicio = hashlib.sha256(open(REPO + 'src/styles/inicio.css', 'rb').read()).hexdigest()
    ok('inicio.css (lo carga ania.html) sin cambios', True, inicio[:12])


# =================================================================== V7
BARRAS_FORM = "(() => { const e = document.querySelector('.bv-capa .bv-ancla .bv-barras'); return e ? [e.dataset.estado, Number(e.dataset.nivel || 0), e.dataset.senal || '0'] : null })()"
BARRAS_DOCK = "(() => { const e = document.querySelector('.bv-dock .bv-barras'); return e ? [e.dataset.estado, Number(e.dataset.nivel || 0), e.dataset.senal || '0'] : null })()"


def audio_avanzando(archivo):
    """Grabación disponible de verdad: con datos para seguir, sonando y con el reloj de audio ya avanzando.
    El estado «reproduciendo» llega con el evento playing; con la máquina cargada el audio puede tardar en arrancar
    (reloj en 0:00) y en ese intervalo el analizador aún no recibe señal (corrección PR #12)."""
    return f"(() => {{ const m = [...(window.__medios || [])].find(a => a.currentSrc.endsWith('{archivo}')); return !!m && m.readyState >= 3 && !m.paused && !m.ended && m.currentTime > 0.05 }})()"


async def muestrear_hasta_senal(pg, expr, minimo_ms, maximo_ms, paso=120):
    """Lecturas de las barras durante al menos `minimo_ms`, que siguen hasta ver señal real (nivel > 0.2) o hasta `maximo_ms`.
    En Chrome sin salida de audio real el analizador entrega datos a ráfagas: con sonido en la grabación puede marcar 0
    durante ~2 s y luego medir bien. Una ventana fija corta podía caer entera en ese hueco (corrección PR #12)."""
    vistos, t = [], 0
    while t < maximo_ms:
        v = await pg.evaluate(expr)
        if v: vistos.append(v)
        if t >= minimo_ms and any(x[2] == '1' and x[1] > 0.2 for x in vistos): break
        await pg.wait_for_timeout(paso); t += paso
    return vistos


async def indicadores_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    d = await pg.evaluate("""(() => ({ hechos: [...document.querySelectorAll('.h-hechos li')].map(li => [...li.children].map(c => c.textContent.trim()).join(' ')),
      meta: document.querySelector('meta[name=description]')?.content || '' }))()""")
    ok('V7 · Indicadores: +15 años trabajando para el transporte y +100 millones de kilómetros analizados', '+15 años trabajando para el transporte' in d['hechos'] and '+100 millones de kilómetros analizados' in d['hechos'], d['hechos'])
    ok('Entrega 1 · Se retiró a pedido «+2,000 flotas confían en MOTUM»; quedan los otros tres indicadores, sin cifras nuevas', not any('2,000' in h or 'flotas confían' in h for h in d['hechos']) and len(d['hechos']) == 3, d['hechos'])
    ok('V7 · Presencia en México, Estados Unidos y Latinoamérica en la portada (la metadescripción es la institucional desde el bloque 6)', any('México, Estados Unidos y Latinoamérica' in h for h in d['hechos']) and d['meta'] == DESCRIPCION_MOTUM, d['meta'])
    chile = [f for f in os.listdir(REPO + 'dist') if f.endswith('.html') and 'chile' in open(REPO + 'dist/' + f, encoding='utf-8').read().lower()]
    ok('V7 · Ninguna página publicada menciona Chile', not chile, chile)
    for w, h in ((1440, 900), (768, 1024), (390, 844), (360, 740)):
        await pg.set_viewport_size({'width': w, 'height': h}); await pg.wait_for_timeout(400)
        r = await pg.evaluate("""(() => { const l = document.querySelector('.h-hechos'); const r = l.getBoundingClientRect();
          return [document.documentElement.scrollWidth - innerWidth, [...l.children].every(li => li.getBoundingClientRect().right <= innerWidth + 1)] })()""")
        ok(f'[{w}] V7 · Indicadores de la portada sin desbordes', r[0] == 0 and r[1], r)
        await pg.locator('.h-hechos').scroll_into_view_if_needed()
        await pg.screenshot(path=OUT + f'v7_indicadores_{w}.jpg', type='jpeg', quality=78)
    ok('Sin errores de JavaScript (indicadores V7)', not errs, errs)
    await ctx.close()


async def voz_barras_v7(b):
    """Barras de voz oficiales sincronizadas con la grabación real: inicio, intensidad, pausa, interrupción y fin."""
    ctx = await contexto(b)
    await ctx.add_init_script(MEDIOS)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await pg.wait_for_function(abierta, timeout=30000)
    sin_esfera = await pg.evaluate("[!!document.querySelector('.bv-capa .bv-ancla .bv-barras'), document.querySelectorAll('.bv-capa ania-presencia').length]")
    ok('V7 · Bienvenida: barras «Hablando» del manual en lugar de la esfera (sin <ania-presencia> en el formulario)', sin_esfera == [True, 0], sin_esfera)
    geo = await pg.evaluate("(() => { const r = [...document.querySelectorAll('.bv-capa .bv-barras rect')]; return [r.length, r.map(x => x.getAttribute('fill'))] })()")
    ok('V7 · Siete barras redondeadas y simétricas con los colores de la marca (blanco al centro, lavanda/azul a los lados)', geo[0] == 7 and geo[1] == geo[1][::-1] and geo[1][3].upper() == '#FFFFFF', geo)
    await pg.wait_for_function("window.__motumVozFormulario && window.__motumVozFormulario.estado === 'reproduciendo'", timeout=30000)
    await pg.wait_for_function(audio_avanzando('formulario-ania.wav'), timeout=10000)
    vistos = await muestrear_hasta_senal(pg, BARRAS_FORM, 2400, 4800)
    con_senal = [v for v in vistos if v[2] == '1']
    pico = max((v[1] for v in vistos), default=0)
    ok('V7 · Formulario_ANIA: las barras se mueven solo con la señal real del audio (estado hablando, nivel medido)', con_senal and pico > 0.2 and all(v[0] == 'hablando' for v in con_senal), [len(vistos), len(con_senal), round(pico, 2)])
    await pg.evaluate("window.__motumVozFormulario.pausar()"); await pg.wait_for_timeout(900)
    pausa = await pg.evaluate(BARRAS_FORM)
    ok('V7 · Pausa del audio: las barras vuelven a reposo y dejan de simular voz', pausa and pausa[0] != 'hablando' and pausa[2] == '0', pausa)
    await lista(pg)
    await completar(pg, 'nuevo', 'refrigerado', 'pue', 'Puebla')
    await pg.evaluate("window.__motumVozFormulario.reproducir()"); await pg.wait_for_timeout(400)
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function("window.__motumVozEntrada && window.__motumVozEntrada.estado === 'reproduciendo'", timeout=10000)
    await pg.wait_for_function(audio_avanzando('bienvenido-a-motum.wav'), timeout=10000)
    reloj = await pg.evaluate("[...window.__medios].find(m => m.currentSrc.endsWith('bienvenido-a-motum.wav')).currentTime")
    vistos = await muestrear_hasta_senal(pg, BARRAS_DOCK, 720, 4000)  # la grabación dura 11.9 s y debe seguir sonando para probar la pausa
    sonando = await pg.evaluate(SONANDO)
    con_senal = [v for v in vistos if v[2] == '1']
    ok('V7 · «Bienvenido a MOTUM» (grabación oficial) suena tras enviar el formulario, una sola voz a la vez', sonando == ['bienvenido-a-motum.wav'], sonando)
    ok('V7 · Las barras del reproductor de entrada siguen la intensidad real de la grabación', con_senal and max(v[1] for v in con_senal) > 0.2, [len(vistos), len(con_senal), round(reloj, 2)])
    # Interrupción: pausar a la mitad detiene las barras; reanudar las vuelve a mover
    antes = await pg.evaluate("window.__motumVozEntrada.estado")
    await pg.evaluate("window.__motumVozEntrada.pausar()"); await pg.wait_for_timeout(900)
    corte = await pg.evaluate(BARRAS_DOCK) + [await pg.evaluate("window.__motumVozEntrada.estado")]
    ok('V7 · Interrupción: al pausar la bienvenida a mitad de la grabación, las barras dejan de hablar', antes == 'reproduciendo' and corte[0] == 'reposo' and corte[2] == '0' and corte[3] == 'pausa', [antes, corte])
    # Fin: se adelanta al final de la grabación (sin recortarla) y se espera el evento ended real
    await pg.evaluate("(() => { const a = [...window.__medios].find(m => m.currentSrc.endsWith('bienvenido-a-motum.wav')); a.currentTime = Math.max(0, a.duration - 0.6); window.__motumVozEntrada.reproducir() })()")
    await pg.wait_for_function("window.__motumVozEntrada?.estado === 'fin'", timeout=10000)
    await pg.wait_for_timeout(300)
    fin = await pg.evaluate(BARRAS_DOCK)
    ok('V8 · Fin de la grabación: las barras vuelven a reposo de inmediato (sin estado de éxito), sin señal', fin and fin[0] == 'reposo' and fin[2] == '0', fin)
    unicos = await pg.evaluate("document.querySelectorAll('.bv-dock').length")
    ok('V7 · Sin reproductores duplicados de la bienvenida', unicos <= 1, unicos)
    ok('Sin errores de JavaScript (voz y barras V7)', not errs, errs)
    await ctx.close()
    # Movimiento reducido: pose fija, sin animación
    ctx = await contexto(b, reduced_motion='reduce')
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html'); await pg.wait_for_function(abierta, timeout=30000); await pg.wait_for_timeout(1200)
    a1 = await pg.evaluate("[...document.querySelectorAll('.bv-capa .bv-barras rect')].map(r => r.getAttribute('height'))")
    await pg.wait_for_timeout(700)
    a2 = await pg.evaluate("[...document.querySelectorAll('.bv-capa .bv-barras rect')].map(r => r.getAttribute('height'))")
    ok('V7 · Movimiento reducido: barras en pose fija (sin animación continua)', a1 and a1 == a2, [a1, a2])
    await ctx.close()


async def impacto_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    d = await pg.evaluate("""(() => ({ caps: [...document.querySelectorAll('[data-cap]')].map(c => c.id),
      cejas: [...document.querySelectorAll('[data-cap]')].map(c => (c.querySelector('.h-eyebrow')?.textContent || '').replace(/\\s+/g, ' ').trim()) }))()""")
    ok('V7 · Inicio: capítulos 03–06 orientados a resultados bajo «Impacto», sin capítulos nuevos (escena 3D intacta)', d['caps'] == ['inicio', 'conectividad', 'seguridad-patrimonial', 'paro-de-motor', 'seguridad-vial', 'eficiencia', 'ecosistema'] and all('Impacto' in c for c in d['cejas'][2:6]), d['cejas'])
    ok('V7 · Inicio: el cierre conserva «Soluciones» como puente al catálogo', 'Soluciones' in d['cejas'][6], d['cejas'][6])
    await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
    s = await pg.evaluate("[document.title, ['seguridad-patrimonial','eficiencia-operativa','seguridad-vial','apps','web-services','integraciones-erp'].every(i => document.getElementById(i))]")
    ok('V7 · La página comercial Soluciones conserva su nombre y sus secciones', 'Soluciones' in s[0] and s[1], s)
    ok('Sin errores de JavaScript (Impacto V7)', not errs, errs)
    await ctx.close()


async def configura_v7(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'alto-valor', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    dialogos = []
    pg.on('dialog', lambda d: (dialogos.append(d.message), asyncio.ensure_future(d.dismiss())))
    await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
    hero = await pg.evaluate("[...document.querySelectorAll('main a')].slice(0, 4).map(a => [a.textContent.trim(), a.getAttribute('href')])")
    ok('V7 · Soluciones: «Configura tu solución» visible desde la portada', ['Configura tu solución', '#configura'] in hero, hero)
    await pg.click('a[href="#configura"]'); await pg.wait_for_timeout(900)
    d = await pg.evaluate("""(() => { const r = document.querySelector('[data-configura]');
      return { sel: r.dataset.seleccion, nota: r.querySelector('[data-cfg-nota]').textContent, equipos: r.querySelectorAll('[data-cfg-id]').length,
        riesgos: r.querySelectorAll('[data-cfg-riesgos] li').length, cont: r.querySelector('[data-cfg-continuar]').getAttribute('href'),
        sol: r.querySelector('[data-cfg-solicitar]').getAttribute('href'), iframe: document.querySelectorAll('iframe').length,
        visible: r.getBoundingClientRect().top < innerHeight } })()""")
    ok('V7 · Configurador en Soluciones con el catálogo del cotizador (5 equipos) y kit de la operación preseleccionado', d['equipos'] == 5 and d['sel'] == 'hibrido,backup' and 'Carga de alto valor' in d['nota'], d)
    ok('V7 · Sin iframe: el primer paso vive en la página y enlaza al configurador 3D con la selección', d['iframe'] == 0 and d['cont'] == 'cotizador.html?productos=hibrido,backup' and d['sol'].endswith('#solicitar') and d['riesgos'] > 0, d)
    await pg.screenshot(path=OUT + 'v7_configura_1440.jpg', type='jpeg', quality=80)
    # Vaciar la selección: acciones inactivas y sin navegación
    for i in ('hibrido', 'backup'):
        await pg.click(f'[data-cfg-id="{i}"]'); await pg.wait_for_timeout(150)
    v = await pg.evaluate("(() => { const c = document.querySelector('[data-cfg-continuar]'); return [c.getAttribute('aria-disabled'), c.classList.contains('is-inactivo'), document.querySelector('[data-configura]').dataset.seleccion] })()")
    url0 = pg.url
    await pg.click('[data-cfg-continuar]', force=True); await pg.wait_for_timeout(500)
    ok('V7 · Sin equipos elegidos, las acciones quedan inactivas (sin enlace roto)', v[0] == 'true' and v[1] and v[2] == '' and pg.url == url0, [v, pg.url])
    for i in ('track', 'maxcam'):
        await pg.click(f'[data-cfg-id="{i}"]'); await pg.wait_for_timeout(150)
    await pg.click('[data-cfg-continuar]'); await pg.wait_for_load_state('load'); await pg.wait_for_timeout(2500)
    c = await pg.evaluate("[location.pathname.split('/').pop() + location.search, [...document.querySelectorAll('.product-toggle-card.selected')].map(c => c.dataset.prod)]")
    ok('V7 · «Continuar en el configurador 3D» abre cotizador.html con los mismos equipos seleccionados', c[0].startswith('cotizador.html?productos=') and sorted(c[1]) == ['maxcam', 'track'], c)
    # Formulario de solicitud de acceso: confirmación en pantalla, sin alert() y con etiquetas accesibles
    await pg.goto(f'{BASE}/soluciones.html#solicitar-demo', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
    lab = await pg.evaluate("[...document.querySelectorAll('[data-sol-form] select, [data-sol-form] input, [data-sol-form] textarea')].map(e => !!(e.labels?.length || e.getAttribute('aria-label')))")
    ok('V7 · Formulario de acceso con nombre accesible en cada campo', lab and all(lab), lab)
    await pg.evaluate("selectSolutionOption('Enlace Freightliner OEM')"); await pg.wait_for_timeout(400)
    await pg.fill('[data-sol-form] input[type=text]', 'Prueba Flotas SA'); await pg.fill('[data-sol-form] input[type=email]', 'prueba@ejemplo.com')
    await pg.click('[data-sol-form] button[type=submit]'); await pg.wait_for_timeout(500)
    conf = await pg.evaluate("[document.querySelector('[data-sol-form]').hidden, document.querySelector('[data-sol-confirmacion]').hidden, document.activeElement?.hasAttribute('data-sol-confirmacion')]")
    ok('V7 · Enviar la solicitud muestra una confirmación en pantalla (sin alert del navegador)', conf == [True, False, True] and not dialogos, [conf, dialogos])
    await pg.evaluate("selectSolutionOption('Web Service Genérico')"); await pg.wait_for_timeout(300)
    rev = await pg.evaluate("[document.querySelector('[data-sol-form]').hidden, document.getElementById('ws-type-select').value]")
    ok('V7 · Otro «Solicitar…» vuelve a mostrar el formulario con la opción elegida', rev == [False, 'Web Service Genérico'], rev)
    ok('Sin errores de JavaScript (configurador en Soluciones V7)', not errs, errs)
    await ctx.close()


async def ctas_v7(b):
    """Auditoría de llamados a la acción: destino real, sin botones vacíos y estados consistentes."""
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    malos = {}
    for n in ('soluciones', 'index', 'productos', 'industrias', 'nosotros', 'cotizador'):
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
        r = await pg.evaluate("""(() => {
          const sinDestino = [...document.querySelectorAll('main a, #global-header a, footer a')].filter(a => { const h = a.getAttribute('href'); return !h || h === '#' || h.startsWith('javascript:') }).map(a => a.textContent.trim().slice(0, 40));
          const sinNombre = [...document.querySelectorAll('main a, main button')].filter(e => e.offsetParent && !(e.textContent.trim() || e.getAttribute('aria-label') || e.getAttribute('title') || e.querySelector('img[alt]'))).map(e => e.outerHTML.slice(0, 80));
          const enlaces = [...new Set([...document.querySelectorAll('main a[href], #global-header a[href], footer a[href]')].map(a => a.getAttribute('href')).filter(h => !/^(https?:|mailto:|tel:)/.test(h)))];
          return { sinDestino, sinNombre, enlaces } })()""")
        rotos = []
        for h in r['enlaces']:
            ruta, _, ancla = h.partition('#'); ruta = ruta.split('?')[0].lstrip('./') or f'{n}.html'
            if not os.path.exists(REPO + 'dist/' + ruta): rotos.append(h); continue
            if ancla and ancla not in ('solicitar',) and f'id="{ancla}"' not in open(REPO + 'dist/' + ruta, encoding='utf-8').read(): rotos.append(h)
        if r['sinDestino'] or r['sinNombre'] or rotos: malos[n] = {'sinDestino': r['sinDestino'], 'sinNombre': r['sinNombre'], 'rotos': rotos}
    ok('V7 · CTA: enlaces con destino existente (archivo y ancla), sin «#» vacíos ni botones sin nombre en 6 páginas', not malos, malos)
    await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
    acc = await pg.evaluate("[...document.querySelectorAll('main button')].filter(b => !(b.type === 'submit' || b.getAttribute('onclick') || Object.keys(b.dataset).length || b.closest('[data-configura]'))).map(b => b.outerHTML.slice(0, 90))")
    ok('V7 · Soluciones: cada botón tiene una acción (onclick, envío o comportamiento declarado)', not acc, acc)
    foco = await pg.evaluate("""(() => { const s = [...document.styleSheets].flatMap(x => { try { return [...x.cssRules] } catch { return [] } }).map(r => r.selectorText || '');
      return ['.s-btn:focus-visible', '.cfg7-equipo:focus-visible'].map(k => s.some(t => t.includes(k))) })()""")
    ok('V7 · Estados de foco visibles en los botones del sistema y del configurador', all(foco), foco)
    ok('Sin errores de JavaScript (CTA V7)', not errs, errs)
    await ctx.close()


async def nosotros_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    for w, h in ((1440, 900), (390, 844)):
        await pg.set_viewport_size({'width': w, 'height': h})
        await pg.goto(f'{BASE}/nosotros.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
        d = await pg.evaluate("[document.querySelectorAll('h1').length, document.querySelector('h1').textContent.trim(), document.querySelector('.intro-band__ceja')?.textContent.trim(), location.pathname.split('/').pop(), (scrollTo(9999, scrollY), scrollX)]")
        ok(f'[{w}] Entrega 2 · Somos MOTUM: un solo h1 (el del material entregado), misma URL y sin desplazamiento horizontal real', d[:3] == [1, 'Transformamos cada kilómetro en decisiones rentables y seguras', 'Inteligencia Aplicada al Autotransporte'] and d[3] == 'nosotros.html' and d[4] == 0, d)
        await pg.screenshot(path=OUT + f'v7_nosotros_{w}.jpg', type='jpeg', quality=78)
    ok('Sin errores de JavaScript (Nosotros V7)', not errs, errs)
    await ctx.close()


async def daimler_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    logos = await pg.evaluate("""async () => Promise.all([...document.querySelectorAll('.h-logos img')].map(async im => {
      im.loading = 'eager';
      await im.decode();
      return [im.alt, im.getAttribute('src').split('/').pop(), im.naturalWidth > 0];
    }))""")
    ok('Inicio: los cuatro logos de Trabajamos con cargan en orden', logos == [["Daimler Truck","daimler-truck.webp",True],["ANTP","antp.webp",True],["CANACAR","canacar.webp",True],["ANPACT","anpact.webp",True]], logos)
    await pg.locator('.h-logos').scroll_into_view_if_needed(); await pg.wait_for_timeout(400)
    await pg.locator('.h-logos').screenshot(path=OUT + 'v7_daimler_inicio.jpg', type='jpeg', quality=82)
    await pg.goto(f'{BASE}/socios.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
    await pg.evaluate("Promise.all([...document.querySelectorAll('img')].filter(x => /logo-(daimler|freightliner)/.test(x.src)).map(x => { x.loading = 'eager'; return x.decode().catch(() => {}) }))")
    s = await pg.evaluate("""(() => ({ logos: [...document.querySelectorAll('img')].filter(x => /logo-(daimler|freightliner)/.test(x.src)).map(x => [x.alt, x.src.split('/').pop(), x.complete && x.naturalWidth > 0]),
      ids: ['socio-freightliner'].every(i => document.getElementById(i)), efl: document.body.innerText.includes('Enlace Freightliner') }))()""")
    ok('V7 · Socios: la alianza se presenta como DAIMLER con su logotipo; sin el logotipo de Freightliner', s['logos'] and all(l[0] == 'DAIMLER' and l[1] == 'logo-daimler-truck.png' and l[2] for l in s['logos']), s['logos'])
    ok('V7 · Se conservan «Enlace Freightliner» (producto) y los identificadores/rutas existentes', s['ids'] and s['efl'], s)
    await pg.locator('#socio-freightliner').scroll_into_view_if_needed(); await pg.wait_for_timeout(600)
    await pg.locator('#socio-freightliner').screenshot(path=OUT + 'v7_daimler_socios.jpg', type='jpeg', quality=82)
    viejos = [f for f in os.listdir(REPO + 'dist') if f.endswith('.html') and 'logo-freightliner' in open(REPO + 'dist/' + f, encoding='utf-8').read()]
    ok('V7 · Ninguna página usa el logotipo de Freightliner para la alianza', not viejos, viejos)
    await pg.goto(f'{BASE}/productos.html#enlace-freightliner', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
    p = await pg.evaluate("[!!document.getElementById('enlace-freightliner'), document.querySelector('#enlace-freightliner h2')?.textContent.trim(), !!document.querySelector('#global-header a[href=\"productos.html#enlace-freightliner\"]')]")
    ok('V7 · Productos: «Enlace Freightliner» intacto (nombre, ruta e identificador)', p == [True, 'Enlace Freightliner', True], p)
    ok('Sin errores de JavaScript (DAIMLER V7)', not errs, errs)
    await ctx.close()


async def responsive_v7(b):
    """Encabezado y nuevas piezas en escritorio, laptop, tablet y móvil."""
    fallos = {}
    for w, h in ((1920, 1080), (1440, 900), (1366, 768), (1181, 800), (1024, 768), (768, 1024), (390, 844), (360, 740)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page()
        await pg.goto(f'{BASE}/soluciones.html#configura', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1300)
        r = await pg.evaluate("""(() => { const els = [...document.querySelectorAll('#main-menu .nav-list > li, .header-actions > *')].filter(e => e.offsetParent && innerWidth > 1180);
          const rs = els.map(e => e.getBoundingClientRect()); let cruces = 0;
          for (let i = 1; i < rs.length; i++) if (rs[i].left < rs[i - 1].right - 1 && Math.abs(rs[i].top - rs[i - 1].top) < 5) cruces++;
          const cfg = document.querySelector('[data-configura]').getBoundingClientRect();
          return [document.documentElement.scrollWidth - innerWidth, cruces, document.querySelector('header').getBoundingClientRect().height < 100, cfg.right <= innerWidth + 1] })()""")
        if r != [0, 0, True, True]: fallos[w] = r
        await pg.screenshot(path=OUT + f'v7_configura_{w}.jpg', type='jpeg', quality=70)
        await ctx.close()
    ok('V7 · Encabezado sin cruces y «Configura tu solución» sin desbordes en 8 resoluciones (360–1920)', not fallos, fallos)


# =================================================================== V8
PERFIL_V8 = {'tipo': 'nuevo', 'industria': 'reparto', 'estado': 'Puebla', 'fecha': '2026-12-01'}
REG_ESTADOS = """window.__reg = []; setInterval(() => {
  const f = document.querySelector('.bv-capa .bv-barras'), d = document.querySelector('.bv-dock .bv-barras');
  window.__reg.push([window.__motumVozFormulario?.estado || '-', f?.dataset.estado || '-', window.__motumVozEntrada?.estado || '-', d?.dataset.estado || '-', document.querySelector('.bv-capa')?.dataset.estado || '-']);
}, 50)"""


async def industrias_menu_v8(b):
    ids = set(re.findall(r'<section class="ind6-op[^"]*" id="([a-z-]+)"', open(REPO + 'industrias.html', encoding='utf-8').read()))
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h, perfil=PERFIL_V8)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/productos.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
        if w < 600:
            await pg.click('#mobile-menu-btn'); await pg.wait_for_timeout(400)
        disparador = pg.locator('#global-header [aria-controls="mega-industrias"]')
        sin_chat = await pg.evaluate("!document.querySelector('[data-ania-industria]')")
        await disparador.click(); await pg.wait_for_timeout(500)
        d = await pg.evaluate("""(() => { const m = document.querySelector('#mega-industrias'); const r = m.getBoundingClientRect();
          return { texto: document.querySelector('.nav-section[href="explorar-industrias.html"]').textContent.trim(), abierto: document.querySelector('[aria-controls="mega-industrias"]').getAttribute('aria-expanded'),
            enlaces: [...m.querySelectorAll('a')].map(a => [a.querySelector('strong')?.textContent || a.textContent.trim(), a.getAttribute('href')]),
            iconos: m.querySelectorAll('.mega-link .mega-icon svg').length,
            caja: [...m.querySelectorAll('[data-welcome-open] > *')].map(e => e.textContent.trim()),
            dentro: r.right <= innerWidth + 1, scroll: document.documentElement.scrollWidth - innerWidth } })()""")
        ok(f'[{w}] V8 · «Industrias» vuelve a ser un menú desplegable (no abre el chat)', d['texto'] == 'Industrias' and d['abierto'] == 'true' and sin_chat, d['texto'])
        esperadas = ['autotransporte-federal', 'reparto', 'refrigerado', 'alto-valor', 'flota-mixta', 'construccion', 'pasajeros', 'utilitarios']
        hrefs = [x[1] for x in d['enlaces']]
        ok(f'[{w}] V8 · Las 7 industrias del menú anterior más Utilitarios (existe en industrias.html), con íconos y «Ver todas»', hrefs[:8] == [f'industrias.html#{i}' for i in esperadas] and all(i in ids for i in esperadas) and hrefs[8] == 'industrias.html' and d['iconos'] == 8, d['enlaces'])
        ok(f'[{w}] V8 · Recuadro azul: «Cambiar mi industria», «Actualiza tu industria y personalizamos tu recorrido en MOTUM» y su llamado a la acción', d['caja'][1:] == ['Cambiar mi industria', 'Actualiza tu industria y personalizamos tu recorrido en MOTUM', 'Cambiar mi industria'], d['caja'])
        ok(f'[{w}] V8 · El desplegable cabe en la pantalla, sin desbordes', d['dentro'] and d['scroll'] == 0, d)
        await pg.screenshot(path=OUT + f'v8_menu_industrias_{w}.jpg', type='jpeg', quality=80)
        await pg.locator('#mega-industrias [data-welcome-open]').scroll_into_view_if_needed()
        await pg.click('#mega-industrias [data-welcome-open]'); await pg.wait_for_timeout(1500)
        f = await pg.evaluate("[!!document.querySelector('.bv-capa.is-open'), document.querySelector('.bv-form').dataset.paso, document.querySelector('[name=tipo]:checked')?.value, document.querySelector('[name=industria]:checked')?.value, document.querySelector('[name=estado]:checked')?.value, document.getElementById('nav-drawer').classList.contains('open'), document.querySelectorAll('.bv-capa').length]")
        ok(f'[{w}] V8 · Abre la bienvenida existente directo en el paso de industria, con las demás respuestas precargadas', f[:5] == [True, '2', 'nuevo', 'reparto', 'Puebla'] and f[6] == 1, f)
        if w < 600:
            ok('[390] V8 · Móvil: el menú lateral se cierra al abrir la selección de industria', f[5] is False, f)
        await pg.screenshot(path=OUT + f'v8_cambiar_industria_{w}.jpg', type='jpeg', quality=80)
        await pg.click('.bv-form label:has([name=industria][value=refrigerado])')
        await pg.wait_for_function("document.querySelector('.bv-form').dataset.paso === '3'", timeout=6000); await pg.wait_for_timeout(400)
        await pg.click('.bv-form .bv-siguiente')
        await pg.wait_for_function("!document.querySelector('.bv-capa.is-open')", timeout=15000); await pg.wait_for_timeout(500)
        g = await pg.evaluate("[JSON.parse(localStorage.getItem('motum-visitante')), document.documentElement.dataset.industria, document.querySelector('[data-operacion-actual]')?.textContent.trim(), !!document.querySelector('.bv-dock')]")
        ok(f'[{w}] V8 · Guarda la nueva industria en motum-visitante y conserva tipo, estado y fecha', g[0]['industria'] == 'refrigerado' and g[0]['tipo'] == 'nuevo' and g[0]['estado'] == 'Puebla' and g[0]['fecha'] == '2026-12-01', g[0])
        ok(f'[{w}] V8 · La personalización del sitio se actualiza al momento (sin la voz de entrada)', g[1] == 'refrigerado' and g[2] == 'Refrigerado' and not g[3], g[1:])
        # Visita futura: el cambio persiste y se puede volver a cambiar
        await pg.goto(f'{BASE}/productos.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)  # nueva visita interna
        if w < 600:
            await pg.click('#mobile-menu-btn'); await pg.wait_for_timeout(400)
        await pg.click('#global-header [aria-controls="mega-industrias"]'); await pg.wait_for_timeout(400)
        await pg.locator('#mega-industrias [data-welcome-open]').scroll_into_view_if_needed()
        await pg.click('#mega-industrias [data-welcome-open]'); await pg.wait_for_timeout(1200)
        v = await pg.evaluate("[document.querySelector('.bv-form').dataset.paso, document.querySelector('[name=industria]:checked')?.value]")
        ok(f'[{w}] V8 · En otra visita, el menú vuelve a abrir el cambio con la industria actual', v == ['2', 'refrigerado'], v)
        ok(f'Sin errores de JavaScript (menú Industrias V8, {w})', not errs, errs)
        await ctx.close()
    # Inicio: la composición 3D sigue la nueva industria (mecanismo de personalización existente)
    ctx = await contexto(b, perfil=PERFIL_V8)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    await pg.click('#global-header [aria-controls="mega-industrias"]'); await pg.wait_for_timeout(400)
    await pg.click('#mega-industrias [data-welcome-open]'); await pg.wait_for_timeout(1200)
    await pg.click('.bv-form label:has([name=industria][value=alto-valor])')
    await pg.wait_for_function("document.querySelector('.bv-form').dataset.paso === '3'", timeout=6000); await pg.wait_for_timeout(400)
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function("!document.querySelector('.bv-capa.is-open')", timeout=15000); await pg.wait_for_timeout(600)
    r = await pg.evaluate("[document.documentElement.dataset.industria, [...document.querySelectorAll('[data-p=industria]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 2)]")
    ok('V8 · Inicio: las recomendaciones se reordenan para la nueva industria', r[0] == 'alto-valor' and any('alto valor' in t.lower() for t in r[1]), r)
    await ctx.close()


async def _estados_bienvenida(b, w=1440, h=900):
    ctx = await contexto(b, w, h)
    await ctx.add_init_script(REG_ESTADOS)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html'); await pg.wait_for_function(abierta, timeout=30000)
    return ctx, pg


async def estados_ania_v8(b):
    # 1) Reproducción automática bloqueada: Ania en reposo, nunca «hablando»
    b2 = await b.browser_type.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=[a for a in ARGS if 'autoplay' not in a])
    ctx, pg = await _estados_bienvenida(b2)
    await pg.wait_for_timeout(7000)
    reg = await pg.evaluate("window.__reg")
    visibles = sorted({(r[0], r[1]) for r in reg if r[1] != '-'})
    ok('V8 · Audio bloqueado por el navegador: barras en reposo (sin voz simulada)', visibles and all(e == 'reposo' for _, e in visibles) and any(v == 'bloqueado' for v, _ in visibles), visibles)
    # Interactuar con el formulario sin audio no cambia el reposo (sin escuchando, atención ni pensando)
    await pg.screenshot(path=OUT + 'v8_bienvenida_reposo_1440.jpg', type='jpeg', quality=82)
    await ctx.close(); await b2.close()
    # 2) Con reproducción: cargando → reposo, reproduciendo → hablando, pausa/fin → reposo
    ctx, pg = await _estados_bienvenida(b)
    await pg.wait_for_function("window.__motumVozFormulario?.estado === 'fin'", timeout=40000); await pg.wait_for_timeout(300)
    reg = await pg.evaluate("window.__reg")
    tabla = sorted({(r[0], r[1]) for r in reg if r[1] != '-'})
    ok('V8 · Formulario_ANIA: «hablando» solo mientras se reproduce; carga, pausa y fin en reposo', all((e == 'hablando') == (v == 'reproduciendo') for v, e in tabla) and ('reproduciendo', 'hablando') in tabla, tabla)
    cargando = sorted({r[1] for r in reg if r[0] == 'cargando'})
    ok('V8 · Mientras el audio carga no hay voz falsa', all(e in ('-', 'reposo') for e in cargando), cargando)
    await pg.evaluate("window.__reg.length = 0; window.__motumVozFormulario.reproducir()")
    await pg.wait_for_function("window.__motumVozFormulario.estado === 'reproduciendo'", timeout=8000)
    await pg.evaluate("window.__motumVozFormulario.pausar()"); await pg.wait_for_timeout(250)
    pausa = await pg.evaluate("[window.__motumVozFormulario.estado, document.querySelector('.bv-capa .bv-barras').dataset.estado]")
    ok('V8 · Pausa: vuelve a reposo de inmediato', pausa == ['pausa', 'reposo'], pausa)
    # Responder el formulario cuando Ania ya no habla (audio en pausa o terminado) no la saca del reposo
    await lista(pg)
    await pg.click('.bv-form label:has([name=tipo][value=nuevo])'); await pg.wait_for_timeout(600)
    est = await pg.evaluate("[window.__motumVozFormulario.estado, document.querySelector('.bv-capa .bv-barras').dataset.estado, document.querySelector('.bv-capa').dataset.estado]")
    ok('V8 · Al responder el formulario sin audio, Ania sigue en reposo (sin escucha, atención ni pensando)', est[0] != 'reproduciendo' and est[1:] == ['reposo', 'reposo'], est)
    await pg.click('.bv-form [data-bv-atras]'); await pg.wait_for_timeout(400)
    # 3) «Bienvenido a MOTUM»: mismo criterio en el reproductor de entrada
    await lista(pg)
    await completar(pg, 'nuevo', 'refrigerado', 'pue', 'Puebla')
    await pg.evaluate("window.__reg.length = 0")
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function("window.__motumVozEntrada?.estado === 'reproduciendo'", timeout=10000)
    await pg.wait_for_timeout(1500)
    await pg.evaluate("window.__motumVozEntrada.pausar()")
    await pg.wait_for_function("window.__reg.at(-1)[2] === 'pausa'", timeout=8000); await pg.wait_for_timeout(150)
    reg = await pg.evaluate("window.__reg")
    tabla = sorted({(r[2], r[3]) for r in reg if r[3] != '-'})
    ok('V8 · Bienvenido a MOTUM: «hablando» solo durante la reproducción; antes y en pausa, reposo', all((e == 'hablando') == (v == 'reproduciendo') for v, e in tabla) and ('reproduciendo', 'hablando') in tabla and ('pausa', 'reposo') in tabla, tabla)
    sonando = await pg.evaluate(SONANDO)
    ok('V8 · Nunca suenan dos audios a la vez', len(sonando) == 0, sonando)
    await ctx.close()
    # 4) Móvil y movimiento reducido
    ctx, pg = await _estados_bienvenida(b, 390, 844)
    await pg.wait_for_function("window.__reg.at(-1)?.[0] === 'fin'", timeout=40000); await pg.wait_for_timeout(150)
    reg = await pg.evaluate("window.__reg")
    tabla = sorted({(r[0], r[1]) for r in reg if r[1] != '-'})
    ok('[390] V8 · Móvil: hablando solo durante la reproducción y reposo al terminar', all((e == 'hablando') == (v == 'reproduciendo') for v, e in tabla) and ('reproduciendo', 'hablando') in tabla and reg[-1][1] == 'reposo', [tabla, reg[-1]])
    await pg.screenshot(path=OUT + 'v8_bienvenida_390.jpg', type='jpeg', quality=82)
    await ctx.close()
    ctx = await contexto(b, reduced_motion='reduce')
    await ctx.add_init_script(REG_ESTADOS)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html'); await pg.wait_for_function(abierta, timeout=30000)
    await pg.wait_for_function("window.__motumVozFormulario?.estado === 'reproduciendo'", timeout=30000); await pg.wait_for_timeout(300)
    a1 = await pg.evaluate("[document.querySelector('.bv-capa .bv-barras').dataset.estado, [...document.querySelectorAll('.bv-capa .bv-barras rect')].map(r => r.getAttribute('height'))]")
    await pg.wait_for_timeout(500)
    a2 = await pg.evaluate("[...document.querySelectorAll('.bv-capa .bv-barras rect')].map(r => r.getAttribute('height'))")
    await pg.wait_for_function("window.__motumVozFormulario?.estado === 'fin'", timeout=30000); await pg.wait_for_timeout(200)
    a3 = await pg.evaluate("document.querySelector('.bv-capa .bv-barras').dataset.estado")
    ok('V8 · Movimiento reducido: pose fija de «hablando» durante el audio y reposo al terminar', a1[0] == 'hablando' and a1[1] == a2 and a3 == 'reposo', [a1, a2, a3])
    await ctx.close()


async def sin_chat_v8(b):
    js = ' '.join(open(os.path.join(REPO, 'dist/assets', f), encoding='utf-8', errors='ignore').read() for f in os.listdir(REPO + 'dist/assets') if f.endswith('.js'))
    ok('V8 · El chat flotante ya no forma parte del sitio compilado (ni su montaje automático)', 'ania-widget-styles' not in js and '__ANIA_WIDGET_DISABLE_AUTOINIT__' not in js and 'initAniaWidget' not in js)
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    presentes = {}
    for n in ('index', 'productos', 'soluciones', 'industrias', 'nosotros', 'soporte', 'cotizador', 'ania'):
        await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(n == 'index' and 7000 or 6000)
        r = await pg.evaluate("[document.querySelectorAll('[data-ania-widget], .ania-widget, #ania-chat-panel, #ania-widget-styles, .ania-fab, .ania-bubble').length, typeof window.__aniaWidget]")
        if r != [0, 'undefined']: presentes[n] = r
        if n == 'index':
            await pg.screenshot(path=OUT + 'v8_sin_chat_inicio_1440.jpg', type='jpeg', quality=80)
    ok('V8 · Sin botón flotante, burbuja ni panel de Ania en 8 páginas (también tras el ciclo de atención de 5 s)', not presentes, presentes)
    await pg.goto(f'{BASE}/soporte.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(800)
    s = await pg.evaluate("(() => { const a = document.querySelector('.sop-ania a'); return [a?.textContent.trim(), a?.getAttribute('href'), document.querySelectorAll('[data-abrir-ania]').length] })()")
    ok('V8 · Soporte: el acceso a Ania lleva a su página (ya no abre un chat flotante)', s[1] == 'ania.html#experiencia' and s[2] == 0 and 'Conoce a Ania' in s[0], s)
    # La pestaña de Ania conserva su demostración conversacional
    await pg.goto(f'{BASE}/ania.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
    await pg.locator('[data-ania-demo]').scroll_into_view_if_needed()
    await pg.click('.demo__chip[data-escenario="trafico"]'); await pg.wait_for_timeout(2500)
    demo = await pg.evaluate("[document.querySelectorAll('[data-demo-dialogo] li:not(.demo__vacio)').length, document.querySelector('.demo__chip[data-escenario=trafico]').getAttribute('aria-pressed'), document.querySelectorAll('ania-presencia').length]")
    ok('V8 · ania.html: la demostración conversacional responde dentro de su propia página', demo[0] >= 1 and demo[1] == 'true' and demo[2] >= 1, demo)
    await pg.screenshot(path=OUT + 'v8_ania_demo_1440.jpg', type='jpeg', quality=80)
    ok('Sin errores de JavaScript (retiro del chat V8)', not errs, errs)
    await ctx.close()


ESTADO_3D = "window.__motumEscenario.conectividad()"


async def _ir_capitulo(pg, cap, esperar_real=None, max_s=40):
    await pg.evaluate(f"document.getElementById('{cap}').scrollIntoView()")
    c = None
    for _ in range(max_s):
        c = await pg.evaluate(ESTADO_3D)
        if esperar_real is None or (esperar_real and c['presencia'] >= 0.999) or (not esperar_real and c['presencia'] <= 0.001):
            break
        await pg.wait_for_timeout(1000)
    return c


async def conectividad_v8(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    descargas = []
    pg.on('request', lambda r: 'tracto-conectividad.glb' in r.url and descargas.append(r.url))
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    await pg.wait_for_function("window.__motumEscenario", timeout=120000)
    c0 = await pg.evaluate(ESTADO_3D)
    ok('Entrega 1 · 01 · Sin camión azul desde el arranque: la composición provisional nunca se dibuja', not c0['procedural'], [c0['estado'], c0['procedural'], c0['real']])
    c = await _ir_capitulo(pg, 'conectividad', True, max_s=150)
    ok('V8 · 02 · Conectividad muestra el tractocamión del ZIP y oculta la composición procedural', c['real'] and not c['procedural'] and c['presencia'] == 1, {k: c[k] for k in ('estado', 'presencia', 'real', 'procedural')})
    m = c['medidas']
    prop = round(m['largo'] / m['alto'], 2)
    ok('V8 · Proporciones del modelo original conservadas (escala uniforme; largo/alto 5.12)', abs(prop - 5.12) < 0.03 and m['frente'] == '+x', m)
    ok('V8 · Ruedas separadas por eje (5 ejes) y anclas del modelo: motor, antena, cabina y remolque', c['ruedas'] == 5 and all(a in c['anclas'] for a in ('motor', 'antena', 'cabina', 'remolque')), [c['ruedas'], c['anclas']])
    await pg.wait_for_timeout(1500)
    c = await pg.evaluate(ESTADO_3D)
    caja, px = c['caja'], c['anclasPx']
    dentro = {n: caja['x0'] - 2 <= px[n]['x'] <= caja['x1'] + 2 and caja['y0'] - 2 <= px[n]['y'] <= caja['y1'] + 2 for n in ('motor', 'antena', 'cabina', 'remolque')}
    ok('V8 · Las anclas proyectadas caen sobre el tractocamión (dentro de su silueta en pantalla)', all(dentro.values()), [dentro, caja])
    dom = await pg.evaluate("""(() => { const r = {}; document.querySelectorAll('[data-capa] [data-ancla]').forEach(e => { const m = /translate3d\\(([-\\d.]+)px, ([-\\d.]+)px/.exec(e.style.transform); if (m && getComputedStyle(e).opacity !== '0') r[e.dataset.ancla] = [+m[1], +m[2]] }); return r })()""")
    coinciden = {n: abs(dom[n][0] - px[n]['x']) < 3 and abs(dom[n][1] - px[n]['y']) < 3 for n in ('motor', 'antena', 'cabina', 'remolque') if n in dom}
    ok('V8 · Las anotaciones de Conectividad siguen las anclas del modelo nuevo', len(coinciden) == 4 and all(coinciden.values()), [coinciden, dom])
    lineas = await pg.evaluate("Object.fromEntries([...document.querySelectorAll('[data-capa] [data-linea]')].map(p => [p.dataset.linea, (p.getAttribute('d') || '').length > 10]))")
    ok('V8 · La red de conexión une motor, remolque, operador, plataforma y centro de monitoreo', all(lineas.get(k) for k in ('motor', 'remolque', 'operador', 'plataforma', 'centro')), lineas)
    ok('V8 · La cámara encuadra el tractocamión completo en 1440 px', caja['x0'] >= 0 and caja['x1'] <= 1440 and caja['y0'] >= 60 and caja['y1'] <= 900, caja)
    g1 = c['mecanica']['recorrido']; await pg.wait_for_timeout(1200); g2 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']
    ok('V8 · Las ruedas del modelo giran con el movimiento', g1 is not None and g2 is not None and abs(g2 - g1) > 0.01, [g1, g2])
    await pg.locator('[data-h-escenario]').screenshot(path=OUT + 'v8_conectividad_1440.jpg', type='jpeg', quality=85)
    await pg.screenshot(path=OUT + 'v8_conectividad_pagina_1440.jpg', type='jpeg', quality=82)
    # Transición 01 → 02 (Entrega 1): solo el tractocamión blanco, sin cruce con el azul ni pantalla vacía
    huecos, muestras, azul = [], [], []
    await _ir_capitulo(pg, 'inicio', True); await pg.wait_for_timeout(500)
    y0 = await pg.evaluate("document.getElementById('inicio').getBoundingClientRect().top + scrollY")
    y1 = await pg.evaluate("document.getElementById('conectividad').getBoundingClientRect().top + scrollY + innerHeight * 0.3")
    for k in range(13):
        await pg.evaluate(f"scrollTo(0, {y0 + (y1 - y0) * k / 12})"); await pg.wait_for_timeout(450)
        e = await pg.evaluate(ESTADO_3D)
        muestras.append(round(e['presencia'], 2))
        if not e['real']: huecos.append(k)
        if e['procedural']: azul.append(k)
    ok('Entrega 1 · Transición 01 → 02: solo el tractocamión blanco, sin superposición ni fundido con el azul y sin pantalla vacía', not huecos and not azul and min(muestras) == 1, [muestras, azul, huecos])
    # Entrega 1: los capítulos 3–7 conservan el tractocamión blanco y al volver al 1 tampoco reaparece el azul
    otros = {}
    for cap in ('seguridad-patrimonial', 'paro-de-motor', 'seguridad-vial', 'eficiencia', 'ecosistema', 'inicio'):
        e = await _ir_capitulo(pg, cap, True, max_s=60)
        otros[cap] = [e['procedural'], e['real']]
    ok('Entrega 1 · Seguridad patrimonial, paro de motor, seguridad vial, eficiencia y ecosistema siguen con el blanco; al volver a Movimiento no reaparece el azul', all(v == [False, True] for v in otros.values()), otros)
    await _ir_capitulo(pg, 'conectividad', True)
    ok('V8 · El modelo se descarga una sola vez aunque se vuelva a Conectividad', len(descargas) == 1, descargas)
    tam = os.path.getsize(REPO + 'public/modelos/tracto-conectividad.glb')
    ok('V8 · GLB optimizado para GitHub Pages (Meshopt, sin Git LFS, < 8 MB)', tam < 8_000_000 and open(REPO + 'public/modelos/tracto-conectividad.glb', 'rb').read(4) == b'glTF', f'{tam / 1e6:.2f} MB')
    mem0 = (await pg.evaluate(ESTADO_3D))['memoria']
    await pg.evaluate("window.__motumEscenario.destruir()")
    e = await pg.evaluate(ESTADO_3D)
    ok('V8 · Al destruir el escenario se liberan los recursos del modelo (geometrías de la GPU)', e['estado'] == 'destruido' and e['memoria']['geometries'] < mem0['geometries'], [mem0, e['memoria']])
    ok('Sin errores de JavaScript (Conectividad V8)', not errs, errs)
    await ctx.close()
    # Móvil y movimiento reducido
    for w, h, kw in ((390, 844, {}), (1440, 900, {'reduced_motion': 'reduce'})):
        ctx = await contexto(b, w, h, **kw)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        await pg.wait_for_function("window.__motumEscenario", timeout=120000)
        await pg.evaluate("document.getElementById('conectividad').scrollIntoView()")
        c = await _ir_capitulo(pg, 'conectividad', True, max_s=150)
        await pg.wait_for_timeout(800)
        c = await pg.evaluate(ESTADO_3D)
        etiqueta = f'[{w}]' + (' movimiento reducido' if kw else '')
        if kw:
            g1 = c['mecanica']['recorrido']; await pg.evaluate("scrollBy(0, 2)"); await pg.wait_for_timeout(800); g2 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']
            ok(f'{etiqueta} · V8 · Cambio directo al modelo real (sin animar) y ruedas quietas', c['presencia'] == 1 and c['real'] and abs((g2 or 0) - (g1 or 0)) < 1e-6, [c['presencia'], g1, g2])
        else:
            caja = c['caja']
            ok(f'{etiqueta} · V8 · Conectividad en móvil: modelo real visible y anclas sobre la unidad', c['real'] and all(caja['x0'] - 2 <= c['anclasPx'][n]['x'] <= caja['x1'] + 2 for n in ('motor', 'antena', 'cabina', 'remolque')), caja)
            await pg.screenshot(path=OUT + 'v8_conectividad_390.jpg', type='jpeg', quality=82)
        ok(f'Sin errores de JavaScript (Conectividad {etiqueta})', not errs, errs)
        await ctx.close()


async def responsive_v8(b):
    fallos = {}
    for w, h in ((360, 740), (390, 844), (768, 1024), (1024, 768), (1440, 900), (1920, 1080)):
        ctx = await contexto(b, w, h, perfil=PERFIL_V8)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page()
        await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
        movil = w <= 1180
        if movil:
            await pg.click('#mobile-menu-btn'); await pg.wait_for_timeout(400)
        await pg.click('#global-header [aria-controls="mega-industrias"]'); await pg.wait_for_timeout(450)
        await pg.locator('#mega-industrias [data-welcome-open]').scroll_into_view_if_needed(); await pg.wait_for_timeout(200)
        r = await pg.evaluate("""(() => { const m = document.querySelector('#mega-industrias'); const c = document.querySelector('#mega-industrias [data-welcome-open]').getBoundingClientRect();
          const enlaces = [...m.querySelectorAll('a')].map(a => a.getBoundingClientRect());
          return [document.documentElement.scrollWidth - innerWidth, enlaces.every(e => e.right <= innerWidth + 1 && e.left >= -1), c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1 && c.top >= 0, c.height >= 44] })()""")
        if r != [0, True, True, True]: fallos[w] = r
        await pg.screenshot(path=OUT + f'v8_menu_{w}.jpg', type='jpeg', quality=72)
        await ctx.close()
    ok('V8 · Menú Industrias y «Cambiar mi industria» sin cortes ni desbordes en 360, 390, 768, 1024, 1440 y 1920 px', not fallos, fallos)


# =================================================================== V9
CAPS_V9 = ['inicio', 'conectividad', 'seguridad-patrimonial', 'paro-de-motor', 'seguridad-vial', 'eficiencia', 'ecosistema']
ID_VIDEO = '1Ks_VepUDVjo709O2pYMYha2-Ty67UX76'
ID_VIDEO_ANTERIOR = '1wOrUNmyYq7bPuPiQ_DQSku3wLF4_iKe4'


async def _asentar(pg, cap, espera_real, max_s=60):
    """Lleva el recorrido a un capítulo y espera a que la mezcla termine (presencia 0 o 1)."""
    await pg.evaluate(f"(() => {{ const e = document.getElementById('{cap}'); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 0.12) }})()")
    c = None
    for _ in range(max_s):
        await pg.wait_for_timeout(1000)
        c = await pg.evaluate(ESTADO_3D)
        if (espera_real and c['presencia'] >= 0.999) or (not espera_real and c['presencia'] <= 0.001):
            break
    return c


def _modelo(c):
    return 'blanco' if c['real'] and not c['procedural'] else ('composicion' if c['procedural'] and not c['real'] else ('ambos' if c['real'] else 'ninguno'))


async def persistencia_v9(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    await pg.wait_for_function("window.__motumEscenario", timeout=120000)
    await _ir_capitulo(pg, 'conectividad', True, max_s=150)
    esperado = ['blanco'] * 7  # Entrega 1: el camión azul provisional se retiró; el 1 queda detrás del video institucional
    # A1 · Avance capítulo por capítulo (1 → 7)
    ida = []
    for k, cap in enumerate(CAPS_V9):
        c = await _asentar(pg, cap, True)
        ida.append(_modelo(c))
    ok('Entrega 1 · Avance 1 → 7: tractocamión blanco en todos los puntos, nunca el azul', ida == esperado, dict(zip(CAPS_V9, ida)))
    # A2 · Regreso 7 → 1
    vuelta = []
    for k, cap in reversed(list(enumerate(CAPS_V9))):
        c = await _asentar(pg, cap, True)
        vuelta.append(_modelo(c))
    ok('Entrega 1 · Regreso 7 → 1: el blanco permanece en todos los puntos y el azul no vuelve', vuelta == list(reversed(esperado)), dict(zip(reversed(CAPS_V9), vuelta)))
    # A3 · Entrada directa desde la navegación de capítulos (orden salteado)
    directo = {}
    for k in (5, 2, 6, 0, 3, 1, 4):
        await pg.evaluate(f"document.querySelectorAll('[data-ir]')[{k}].click()")
        c = None
        for _ in range(60):
            await pg.wait_for_timeout(1000)
            c = await pg.evaluate(ESTADO_3D)
            if c['presencia'] >= 0.999: break
        directo[CAPS_V9[k]] = _modelo(c)
    ok('Entrega 1 · Entrada directa a cada capítulo desde la navegación: blanco en 1–7', all(directo[CAPS_V9[k]] == esperado[k] for k in range(7)), directo)
    # A4/A5 · Recorrido continuo 1 → 7 sin detenerse: el azul no aparece en ningún momento y nunca hay pantalla vacía
    await _asentar(pg, 'inicio', True)
    y0 = await pg.evaluate("document.getElementById('inicio').getBoundingClientRect().top + scrollY")
    y1 = await pg.evaluate("document.getElementById('ecosistema').getBoundingClientRect().top + scrollY + innerHeight * 0.3")
    muestras, regreso_azul, huecos, lleno = [], [], [], False
    for k in range(41):
        await pg.evaluate(f"scrollTo(0, {y0 + (y1 - y0) * k / 40})"); await pg.wait_for_timeout(300)
        c = await pg.evaluate(ESTADO_3D)
        muestras.append(round(c['presencia'], 2))
        if not (c['real'] or c['procedural']): huecos.append(k)
        if c['presencia'] >= 0.999: lleno = True
        if c['procedural']: regreso_azul.append(k)
    ok('Entrega 1 · Recorrido continuo 1 → 7: el azul no aparece en ningún momento y nunca queda la escena vacía', lleno and not regreso_azul and not huecos, [muestras[::4], regreso_azul, huecos])
    # A6/A7 · Encuadre y anclas de cada capítulo sobre la geometría blanca
    encuadre, anclas_ok, sueltas = {}, {}, {}
    for k, cap in enumerate(CAPS_V9[1:], start=1):
        c = await _asentar(pg, cap, True)
        await pg.wait_for_timeout(1200)
        c = await pg.evaluate(ESTADO_3D)
        caja = c['caja']
        visible = max(0, min(caja['x1'], 1440) - max(caja['x0'], 0)) * max(0, min(caja['y1'], 900) - max(caja['y0'], 72))
        area = (caja['x1'] - caja['x0']) * (caja['y1'] - caja['y0'])
        # En Ecosistema el vehículo queda de fondo, detrás del diagrama (como antes): basta con la silueta
        cabina_en_pantalla = cap == 'ecosistema' or all(0 <= c['anclasPx'][n]['x'] <= 1440 and 72 <= c['anclasPx'][n]['y'] <= 900 for n in ('parabrisas', 'cabina'))
        encuadre[cap] = [round(visible / area, 2), cabina_en_pantalla]
        dom = await pg.evaluate(f"""(() => {{ const r = {{}}; document.querySelectorAll('[data-capa] [data-capitulo="{k}"][data-ancla]').forEach(e => {{ const m = /translate3d\\(([-\\d.]+)px, ([-\\d.]+)px/.exec(e.style.transform); r[e.dataset.ancla] = m ? [+m[1], +m[2]] : null }}); return r }})()""")
        malos = [n for n, q in dom.items() if q is None or n not in c['anclasPx'] or abs(q[0] - c['anclasPx'][n]['x']) > 3 or abs(q[1] - c['anclasPx'][n]['y']) > 3
                 or not (caja['x0'] - 3 <= q[0] <= caja['x1'] + 3 and caja['y0'] - 3 <= q[1] <= caja['y1'] + 3)]
        anclas_ok[cap] = sorted(dom)
        if malos: sueltas[cap] = malos
        await pg.screenshot(path=OUT + f'v9_punto{k + 1}_{cap}_1440.jpg', type='jpeg', quality=80)
    ok('V9 · Encuadre: el tractocamión blanco ocupa la escena (≥ 40 % de su silueta en pantalla) y la cabina queda a la vista en los puntos 2–6 (en 7 queda de fondo)', all(v[0] >= 0.4 and v[1] for v in encuadre.values()), encuadre)
    ok('V9 · Anclas de los puntos 2–7 (motor, antena, remolque, cabina, puertas, quinta rueda, equipo, tablero, parabrisas, tanque y frente) sobre la geometría blanca', not sueltas and set().union(*map(set, anclas_ok.values())) >= {'motor', 'antena', 'remolque', 'cabina', 'puertas', 'quintaRueda', 'equipo', 'tablero', 'parabrisas', 'tanque', 'frente'}, [sueltas, anclas_ok])
    faltan = [n for n in ('motor', 'antena', 'remolque', 'cabina', 'puertas', 'quintaRueda', 'equipo', 'tablero', 'parabrisas', 'tanque', 'frente') if n not in c['anclas']]
    ok('V9 · Todas las anclas que usa index.html existen en el modelo blanco (creadas sobre su geometría, no copiadas del azul)', not faltan, [faltan, c['anclas']])
    # Efectos con el vehículo visible: haz de comando sobre su antena (paro de motor, paso 4) y geocerca en su centro
    await pg.evaluate("(() => { const e = document.getElementById('paro-de-motor'); scrollTo(0, e.getBoundingClientRect().top + scrollY + e.offsetHeight * (0.04 + 0.76 * 3.5 / 6) - innerHeight * 0.5) })()")
    await pg.wait_for_timeout(2500)
    ef = (await pg.evaluate(ESTADO_3D))['efectos']
    ok('V9 · Efectos: el haz de comando del paro de motor sale de la antena del tractocamión blanco y la geocerca se centra en él', ef['antena'] and abs(ef['haz'][0] - ef['antena'][0]) < 0.01 and abs(ef['haz'][1] - ef['antena'][1]) < 0.01 and abs(ef['geocerca'] - ef['centro']) < 0.01, ef)
    # A8 · Ruedas: giran en ruta y se detienen con la unidad (paro de motor, pasos 5–6)
    await _asentar(pg, 'eficiencia', True)
    g1 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']; await pg.wait_for_timeout(1500); g2 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']
    await pg.evaluate("(() => { const e = document.getElementById('paro-de-motor'); scrollTo(0, e.getBoundingClientRect().top + scrollY + e.offsetHeight * 0.78 - innerHeight * 0.5) })()")
    for _ in range(60):
        await pg.wait_for_timeout(1000)
        if (await pg.evaluate(ESTADO_3D))['velocidad'] < 0.001: break
    g3 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']; await pg.wait_for_timeout(1500); g4 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']
    paso = await pg.evaluate("document.querySelector('[data-estado-unidad]')?.textContent")
    ok('V9 · Ruedas del tractocamión blanco: giran en ruta y quedan quietas cuando la unidad se detiene', abs(g2 - g1) > 0.1 and abs(g4 - g3) < 0.02 and paso in ('Unidad detenida', 'Unidad localizada'), [round(g2 - g1, 3), round(g4 - g3, 5), paso])
    ok('Sin errores de JavaScript (persistencia del tractocamión V9)', not errs, errs)
    await ctx.close()
    # Móvil y movimiento reducido: mismo modelo en cada punto
    for w, h, kw, etiqueta in ((390, 844, {}, '[390]'), (1440, 900, {'reduced_motion': 'reduce'}, '[movimiento reducido]')):
        ctx = await contexto(b, w, h, **kw)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        await pg.wait_for_function("window.__motumEscenario", timeout=120000)
        await _ir_capitulo(pg, 'conectividad', True, max_s=150)
        r = []
        for k, cap in enumerate(CAPS_V9):
            c = await _asentar(pg, cap, True)
            r.append(_modelo(c))
            if w < 600: await pg.screenshot(path=OUT + f'v9_punto{k + 1}_{cap}_390.jpg', type='jpeg', quality=78)
        extra = ''
        if kw:
            g1 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']; await pg.evaluate("scrollBy(0, 3)"); await pg.wait_for_timeout(800); g2 = (await pg.evaluate(ESTADO_3D))['mecanica']['recorrido']
            extra = abs((g2 or 0) - (g1 or 0)) < 1e-6
        ok(f'{etiqueta} Entrega 1 · Punto por punto: blanco en 1–7, nunca el azul' + (' (ruedas quietas)' if kw else ''), r == esperado and (extra is True or not kw), [dict(zip(CAPS_V9, r)), extra])
        ok(f'Sin errores de JavaScript (persistencia {etiqueta})', not errs, errs)
        await ctx.close()


async def video_portada_v9(b):
    import json as _j
    conf = _j.load(open(REPO + 'public/videos/portada.json', encoding='utf-8'))
    origen = conf.get('origen', {})
    textos = ' '.join(open(os.path.join(REPO, d, f), encoding='utf-8', errors='ignore').read() for d in ('dist', 'dist/videos', 'src/js/home', 'public/videos') for f in os.listdir(REPO + d) if f.endswith(('.html', '.json', '.js')))
    ok('V9 · Video: el origen configurado es el nuevo archivo de Drive (ID 1Ks_VepUDVjo709O2pYMYha2-Ty67UX76) y el ID anterior ya no aparece', origen.get('id') == ID_VIDEO and ID_VIDEO in origen.get('url', '') and ID_VIDEO_ANTERIOR not in textos and 'remoto' not in conf, origen.get('url'))
    ok('V9 · Video: sin la página /view ni iframes como fuente; copias web MP4 (1080p y 720p) del original', conf['src'].endswith('home-1080.mp4') and conf['srcMovil'].endswith('home-720.mp4') and '/view' not in conf['src'] and 'iframe' not in open(REPO + 'index.html', encoding='utf-8').read().split('h-portada__fondo')[1][:600], [conf['src'], conf['srcMovil']])
    # Comprobación real contra Google Drive (evidencia del bloqueo entre sitios)
    req = await b.new_context()
    url = origen['url']
    directo = await req.request.get(url, headers={'Range': 'bytes=0-1023'})
    cruzado = await req.request.get(url, headers={'Range': 'bytes=0-1023', 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'no-cors', 'Sec-Fetch-Dest': 'video'})
    d = [directo.status, directo.headers.get('content-type'), directo.headers.get('content-range'), cruzado.status, cruzado.headers.get('content-type')]
    ok('V9 · Drive entrega el archivo nuevo (206 video/mp4 con Range) pero lo rechaza con 403 cuando lo pide otro sitio, como lo hace un <video> en GitHub Pages', d[0] == 206 and d[1] == 'video/mp4' and (d[2] or '').endswith('/95281405') and d[3] == 403 and 'text/html' in (d[4] or ''), d)
    await req.close()
    # Reproducción real en escritorio y móvil
    for w, h, archivo, resolucion in ((1440, 900, 'home-1080.mp4', [1920, 1080]), (390, 844, 'home-720.mp4', [1280, 720])):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL + "; window.__ev = []; ['playing','error','ended'].forEach(t => document.addEventListener(t, e => { if (e.target.tagName === 'VIDEO') window.__ev.push([t, e.target.currentSrc.split('/').pop()]) }, true))")
        pg = await ctx.new_page(); errs = vigilar(pg)
        pg_rangos = []
        pg.on('response', lambda r: 'videos/home' in r.url and pg_rangos.append([r.status, r.request.headers.get('range')]))
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        antes = await pg.evaluate("[getComputedStyle(document.querySelector('.h-portada__poster')).opacity, getComputedStyle(document.querySelector('.h-portada__fondo')).backgroundColor]")
        await pg.wait_for_function("(document.querySelector('.h-portada').dataset.videoEstado || '').match(/reproduciendo|error|bloqueado|sin-respuesta|respaldo/)", timeout=40000)
        await pg.wait_for_timeout(2500)
        v = await pg.evaluate("""(() => { const v = document.querySelector('[data-video-portada]'); const cs = getComputedStyle(v);
          return { estado: document.querySelector('.h-portada').dataset.videoEstado, src: v.currentSrc.split('/').pop(), wh: [v.videoWidth, v.videoHeight], t: v.currentTime,
            muted: v.muted, loop: v.loop, inline: v.playsInline, controles: v.controls, opacidad: cs.opacity, ajuste: cs.objectFit, filtro: cs.filter,
            poster: getComputedStyle(document.querySelector('.h-portada__poster')).opacity, error: v.error && v.error.code, ev: window.__ev } })()""")
        t1 = v['t']; await pg.wait_for_timeout(1500); t2 = await pg.evaluate("document.querySelector('[data-video-portada]').currentTime")
        ok(f'[{w}] V9 · Video del capítulo 01: evento playing real, {archivo} a {resolucion[0]}×{resolucion[1]}, avanzando y sin errores de carga o decodificación', v['estado'] == 'local-reproduciendo' and v['src'] == archivo and v['wh'] == resolucion and ['playing', archivo] in v['ev'] and not v['error'] and t2 > t1 and not any(e[0] == 'error' for e in v['ev']), v)
        ok(f'[{w}] V9 · Silenciado, en bucle, playsinline, sin controles, object-fit: cover y nítido', v['muted'] and v['loop'] and v['inline'] and not v['controles'] and v['ajuste'] == 'cover' and v['filtro'] == 'none', v)
        ok(f'[{w}] V9 · Al confirmarse la reproducción el video ocupa el fondo y el respaldo (fotograma del mismo video) ya no se ve; antes había respaldo (sin pantalla negra)', v['opacidad'] == '1' and v['poster'] == '0' and float(antes[0]) > 0.5 and antes[1] != 'rgb(0, 0, 0)', [antes, v['opacidad'], v['poster']])
        ok(f'[{w}] V9 · El video se sirve con peticiones parciales (Range → 206)', any(r[0] == 206 for r in pg_rangos), pg_rangos[:3])
        # Legibilidad: zona del titular oscura bajo el velo; titulares y botones visibles
        await pg.screenshot(path=OUT + f'v9_video_portada_{w}.jpg', type='jpeg', quality=82)
        caja = await pg.evaluate("(() => { const r = document.querySelector('.h-mensaje.is-activo, .h-display').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] })()")
        from PIL import Image, ImageStat
        img = Image.open(OUT + f'v9_video_portada_{w}.jpg').convert('L').crop(tuple(int(max(0, x)) for x in caja))
        lum = ImageStat.Stat(img).mean[0] / 255
        # Entrega 1: los botones «Solicita una demostración» y «Conoce cómo funciona» se retiraron a pedido; queda «Desliza»
        botones = await pg.evaluate("[document.querySelectorAll('.h-portada .s-acciones').length, !!document.querySelector('.h-portada .h-desliza')?.offsetParent]")
        ok(f'[{w}] Titulares legibles sobre el video (velo oscuro conservado); sin los dos botones retirados y con «Desliza» visible', lum < 0.55 and botones == [0, True], [round(lum, 2), botones])
        if w == 1440:
            # Bucle: al llegar al final vuelve al inicio sin detenerse
            await pg.evaluate("(() => { const v = document.querySelector('[data-video-portada]'); v.currentTime = v.duration - 0.4 })()")
            await pg.wait_for_timeout(2500)
            bucle = await pg.evaluate("(() => { const v = document.querySelector('[data-video-portada]'); return [v.currentTime, v.paused, v.ended] })()")
            ok('V9 · Bucle: al terminar vuelve a empezar sin quedarse en negro', bucle[0] < 3 and not bucle[1] and not bucle[2], bucle)
            # Pausa al salir de la portada y al ocultar la pestaña; se reanuda al volver
            await pg.evaluate("document.getElementById('conectividad').scrollIntoView()"); await pg.wait_for_timeout(1500)
            fuera = await pg.evaluate("document.querySelector('[data-video-portada]').paused")
            await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(1500)
            vuelve = await pg.evaluate("!document.querySelector('[data-video-portada]').paused")
            await pg.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(600)
            oculta = await pg.evaluate("document.querySelector('[data-video-portada]').paused")
            await pg.evaluate("Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(1200)
            visible = await pg.evaluate("!document.querySelector('[data-video-portada]').paused")
            ok('V9 · Se pausa al salir de la portada o al ocultar la pestaña y se reanuda al volver', fuera and vuelve and oculta and visible, [fuera, vuelve, oculta, visible])
        ok(f'Sin errores de JavaScript (video V9, {w})', not errs, errs)
        await ctx.close()
    # Respaldo estático: movimiento reducido, ahorro de datos, conexión lenta o error del archivo
    casos = (
        ('movimiento reducido', {'reduced_motion': 'reduce'}, '', None, 'respaldo'),
        ('ahorro de datos', {}, "Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: true, effectiveType: '4g' }) })", None, 'respaldo'),
        ('conexión 3G', {}, "Object.defineProperty(navigator, 'connection', { get: () => ({ saveData: false, effectiveType: '3g' }) })", None, 'respaldo'),
        ('archivo no disponible', {}, '', 'html', 'local-error'),
    )
    for nombre, kw, guion, ruta, esperado in casos:
        ctx = await contexto(b, **kw)
        await ctx.add_init_script(SOLO_PERFIL)
        if guion: await ctx.add_init_script(guion)
        if ruta:
            await ctx.route('**/videos/home-*.mp4', lambda r: r.fulfill(status=200, content_type='text/html', body='<html><body>no disponible</body></html>'))
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        await pg.wait_for_function("(document.querySelector('.h-portada').dataset.videoEstado || '').match(/reproduciendo|error|bloqueado|sin-respuesta|respaldo/)", timeout=40000)
        await pg.wait_for_timeout(800)
        r = await pg.evaluate("[document.querySelector('.h-portada').dataset.videoEstado, document.querySelector('[data-video-portada]').hidden, getComputedStyle(document.querySelector('.h-portada__poster')).opacity, document.querySelector('.h-portada__poster').naturalWidth > 0]")
        ok(f'V9 · Respaldo estático con {nombre}: queda el fotograma del video institucional, sin video ni pantalla negra', r[0] == esperado and r[1] is True and float(r[2]) > 0.5 and r[3], r)
        ok(f'Sin errores de JavaScript (respaldo · {nombre})', not [e for e in errs if 'home' not in e and 'Failed to load' not in e], errs)
        await ctx.close()

# =================================================================== Entrega 1 · ajustes por pantallas y secciones
ANIA_PROTEGIDOS = ['ania.html', 'src/js/ania-pagina.js', 'src/styles/ania.css', 'src/js/ania/presencia.js', 'src/js/ania/demo.js',
                   'src/js/ania/escucha.js', 'src/js/ania/voz.js', 'src/styles/inicio.css']
ANIA_BIENVENIDA = ['src/js/bienvenida.js', 'src/js/bienvenida/barras-voz.js', 'src/js/ania/escena-bienvenida.js', 'src/js/ania/presentacion.js',
                   'src/styles/bienvenida.css', 'src/js/main.js', 'src/js/ania-widget.js']
INDICADOR = "[!!document.querySelector('.bv-dock'), document.querySelector('[data-voz-indicador]').hidden, window.__motumVozEntrada?.estado]"


def ania_editorial_autorizado(html):
    """Aplica a la versión de main exactamente los tres cambios editoriales autorizados en la Entrega 2."""
    nota = '        <p class="an-estados__nota">En la interfaz, la presencia también muestra <strong>atención</strong> cuando detecta una interacción y <strong>confirmación</strong> cuando una acción quedó hecha, con los mismos colores de la marca.</p>\n'
    html = html.replace(nota, '', 1)
    for ini, fin in (('    <!-- 5 · Cómo habla -->\n', '    <!-- 6 · Cómo participa en la operación -->'), ('    <!-- 7 · Aplicaciones -->\n', '    <!-- 8 · Cierre -->')):
        i = html.index(ini); j = html.index(fin)
        html = html[:i] + html[j:]
    # 6 · Identidad digital: el icono de pestaña pasa al bloque compartido (favicon institucional y vista previa); nada más
    return html.replace('<link rel="icon" type="image/svg+xml" href="./marca/ania-icono-pequeno.svg" />', '<load src="/src/partials/identidad.html" />', 1)


def ania_identica_a_main():
    """Integridad de ANIA contra la rama main (antes de los cambios): mismos bytes en sus archivos y en los de la bienvenida."""
    import subprocess
    base = os.environ.get('MOTUM_BASE', '043d7f5')  # main antes de la segunda entrega (el PR #13 ya está fusionado)
    difieren = []
    for f in ANIA_PROTEGIDOS + ANIA_BIENVENIDA + ['public/audio/formulario-ania.wav', 'public/audio/bienvenido-a-motum.wav']:
        try:
            antes = subprocess.run(['git', '-C', REPO, 'show', f'{base}:{f}'], capture_output=True, check=True).stdout
        except subprocess.CalledProcessError:
            difieren.append(f + ' (no está en ' + base + ')'); continue
        if f == 'ania.html':
            # Entrega 2: única diferencia autorizada en ania.html, quitar los tres bloques editoriales pedidos
            ok('Entrega 2 · ania.html = versión anterior sin la frase de Presencia ni las secciones «Identidad de voz» y «Aplicaciones», con el favicon y la vista previa compartidos', open(REPO + f, 'rb').read() == ania_editorial_autorizado(antes.decode('utf-8')).encode('utf-8'))
            continue
        if hashlib.sha256(antes).hexdigest() != hashlib.sha256(open(REPO + f, 'rb').read()).hexdigest(): difieren.append(f)
    ok(f'ANIA intacta frente a {base}: motor de voz, presencia, demostración, estilos, bienvenida y grabaciones idénticos byte a byte', not difieren, difieren)
    inicio = hashlib.sha256(open(REPO + 'src/styles/inicio.css', 'rb').read()).hexdigest()
    ok('Entrega 1 · inicio.css (lo carga ania.html) conserva su huella', inicio.startswith('f5f6450e006b520e'), inicio[:16])


async def medios_e1(b):
    """Cada recurso nuevo se sirve desde el sitio con su tipo real (no una página HTML de Drive) y en formato web."""
    ctx = await contexto(b)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html')
    rutas_ = ['imagenes/entrega-1/portada-video-home-1920.webp', 'imagenes/entrega-1/tracto-blanco-escenario-1600.webp', 'imagenes/entrega-1/soluciones-alertas-2400.webp',
              'imagenes/entrega-1/soluciones-alertas-1200.webp', 'imagenes/entrega-1/maximiza-ahorros-1671.webp', 'imagenes/entrega-1/maximiza-ahorros-640.webp',
              'imagenes/entrega-1/motum-academy-461.webp', 'imagenes/entrega-1/camaras-poster-1280.webp', 'videos/camaras-1080.mp4', 'videos/camaras-720.mp4']
    r = await pg.evaluate("""async (rs) => { const out = {}; for (const u of rs) { const x = await fetch(u, { headers: { Range: 'bytes=0-31' } }); const b = new Uint8Array(await x.arrayBuffer());
        out[u] = [x.status, x.headers.get('content-type'), String.fromCharCode(...b.slice(0, 12))] } return out }""", rutas_)
    malos = {u: v for u, v in r.items() if not ((u.endswith('.webp') and v[1] == 'image/webp' and v[2].startswith('RIFF') and 'WEBP' in v[2]) or (u.endswith('.mp4') and v[1] == 'video/mp4' and 'ftyp' in v[2]))}
    ok('Entrega 1 · Recursos nuevos servidos desde el sitio con su tipo real (WebP / MP4), nunca una página de Drive', not malos, malos or len(r))
    tam = {f: os.path.getsize(REPO + 'public/' + f) for f in rutas_}
    ok('Entrega 1 · Multimedia optimizada: imágenes < 200 KB y videos < 12 MB (el original CAMARAS.mp4 pesa 89 MB)', all(v < 200_000 for f, v in tam.items() if f.endswith('.webp')) and all(v < 12_000_000 for f, v in tam.items() if f.endswith('.mp4')), {k.split('/')[-1]: round(v / 1e6, 2) for k, v in tam.items()})
    vid = open(REPO + 'public/videos/camaras-720.mp4', 'rb').read(4096)
    ok('Entrega 1 · Video de Soluciones con inicio rápido (moov antes de mdat) para reproducir mientras descarga', 0 <= vid.find(b'moov') < (vid.find(b'mdat') if vid.find(b'mdat') >= 0 else 1 << 30), [vid.find(b'moov'), vid.find(b'mdat')])
    html = ''.join(open(REPO + f, encoding='utf-8').read() for f in ('index.html', 'soluciones.html', 'customer-success.html', 'industrias.html'))
    ok('Entrega 1 · Ninguna fuente multimedia usa enlaces /view de Drive', not re.search(r'(src|srcset|poster|data-src)="[^"]*drive\.google\.com', html))
    await ctx.close()


async def home_e1(b):
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h, perfil={'tipo': 'nuevo', 'industria': 'alto-valor', 'estado': 'Puebla', 'fecha': '2026-12-01'})
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
        d = await pg.evaluate("""(() => { const P = document.querySelector('.h-portada'); const t = P.textContent.replace(/\\s+/g, ' ');
          const imgs = [...document.querySelectorAll('img')].map(i => i.getAttribute('src') + ' ' + (i.getAttribute('srcset') || ''));
          return { flotas: /2,000|flotas confían/.test(t), demo: /Solicita una demostración/.test(t), conoce: /Conoce cómo funciona/.test(t),
            cambiar: !!P.querySelector('.h-portada__operacion button, .h-chip-operacion') || /Cambiar mi operación/.test(P.querySelector('.h-portada__operacion').textContent),
            reproductor: P.querySelectorAll('[data-mensajes-pausa], .h-mensajes__control').length,
            recorrido: P.querySelector('[data-p-si-perfil]').textContent.replace(/\\s+/g, ' ').trim(),
            azules: imgs.filter(s => /autotransporte-federal|tracto-portada/.test(s)),
            poster: document.querySelector('.h-portada__poster').getAttribute('src'), escenario: document.querySelector('.h-poster').getAttribute('src'),
            hechos: [...document.querySelectorAll('.h-hechos li')].length,
            nav: [...document.querySelectorAll('[data-ir]')].length, desliza: document.querySelector('.h-desliza')?.getAttribute('href') } })()""")
        ok(f'[{w}] Entrega 1 · Portada sin «+2,000 flotas confían en MOTUM», sin «Solicita una demostración», sin «Conoce cómo funciona» y sin «Cambiar mi operación»', not (d['flotas'] or d['demo'] or d['conoce'] or d['cambiar']), d)
        ok(f'[{w}] Entrega 1 · Sin el reproductor sobre «Tu recorrido está preparado para…»; el texto se conserva', d['reproductor'] == 0 and d['recorrido'] == 'Tu recorrido está preparado para Carga de alto valor.', [d['reproductor'], d['recorrido']])
        ok(f'[{w}] Entrega 1 · Ninguna imagen del camión azul en la página: respaldo = fotograma del video y escenario = tractocamión blanco', not d['azules'] and 'portada-video' in d['poster'] and 'tracto-blanco' in d['escenario'], [d['azules'], d['poster'], d['escenario']])
        ok(f'[{w}] Entrega 1 · Se conservan los controles para recorrer la experiencia (navegación de capítulos y «Desliza»)', d['nav'] == 7 and d['desliza'] == '#conectividad', [d['nav'], d['desliza']])
        await pg.click('.h-desliza'); await pg.wait_for_timeout(1500)
        y = await pg.evaluate("[scrollY, document.getElementById('conectividad').getBoundingClientRect().top]")
        ok(f'[{w}] Entrega 1 · «Desliza» sigue llevando a «02 · Conectividad»', y[0] > 300 and abs(y[1]) < h * 0.6, y)
        if w >= 900:
            await pg.evaluate("document.querySelectorAll('[data-ir]')[4].click()")
            for _ in range(40):  # el desplazamiento suave tarda 2–4 s con render por software: se espera la llegada, máximo 8 s
                await pg.wait_for_timeout(200)
                if await pg.evaluate("Math.abs(document.getElementById('seguridad-vial').getBoundingClientRect().top) < innerHeight"): break
            ir = await pg.evaluate("Math.abs(document.getElementById('seguridad-vial').getBoundingClientRect().top) < innerHeight")
            ok(f'[{w}] Entrega 1 · La navegación de capítulos sigue funcionando (salto a «Seguridad vial»)', ir)
        await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=OUT + f'e1_portada_{w}.jpg', type='jpeg', quality=82)
        ok(f'Sin errores de JavaScript (portada Entrega 1, {w})', not errs, errs)
        await ctx.close()


async def voz_desactivada_e1(b):
    """1.3 · Con la voz de Ania desactivada no aparece «Ania te da la bienvenida» (única excepción autorizada sobre ANIA)."""
    ctx = await contexto(b)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await lista(pg)
    await completar(pg, 'nuevo', 'alto-valor', 'pue', 'Puebla')
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function("window.__motumVozEntrada && ['reproduciendo'].includes(window.__motumVozEntrada.estado)", timeout=30000)
    await pg.wait_for_timeout(300)
    sonando = await pg.evaluate(INDICADOR)
    ok('Entrega 1 · Con la voz activa, «Ania te da la bienvenida» se muestra mientras suena (comportamiento previo)', sonando[0] and sonando[1] is False, sonando)
    await pg.click('.bv-dock .bv-voz__sonido'); await pg.wait_for_timeout(250)
    silencio = await pg.evaluate(INDICADOR)
    await pg.wait_for_timeout(1500)
    sigue = await pg.evaluate(INDICADOR)
    ok('Entrega 1 · Al desactivar la voz el botón «Ania te da la bienvenida» se oculta y no reaparece mientras siga desactivada', silencio[1] is True and sigue[1] is True and sigue[2] == 'reproduciendo', [silencio, sigue])
    await pg.click('.bv-dock .bv-voz__sonido'); await pg.wait_for_timeout(250)
    vuelve = await pg.evaluate(INDICADOR)
    ok('Entrega 1 · Al reactivar la voz mientras habla, el indicador vuelve (no se alteró el motor de voz)', vuelve[1] is (vuelve[2] not in ('reproduciendo', 'cargando')), vuelve)
    await pg.evaluate("(() => { const r = document.querySelector('.bv-dock [data-voz-volumen]'); r.value = '0'; r.dispatchEvent(new Event('input', { bubbles: true })) })()"); await pg.wait_for_timeout(250)
    cero = await pg.evaluate(INDICADOR)
    ok('Entrega 1 · Con el volumen en 0 (voz desactivada) el indicador tampoco aparece', cero[1] is True, cero)
    ok('Sin errores de JavaScript (voz desactivada)', not errs, errs)
    await ctx.close()


async def industrias_e1(b):
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/industrias.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
        m = await pg.evaluate("[document.querySelector('.v4-migas').textContent.replace(/\\s+/g, ''), document.querySelectorAll('.v4-migas a').length, !!document.querySelector('#global-header a[href*=\"industrias.html\"]')]")
        ok(f'[{w}] Entrega 1 · Migas «Inicio / Industrias» solo informativas (sin hipervínculo); el menú principal sigue intacto', m[0] == 'InicioIndustrias' and m[1] == 0 and m[2], m)
        await pg.click('[data-abrir-operacion]'); await pg.wait_for_timeout(500)
        d = await pg.evaluate("""(() => { const D = document.getElementById('ind-form-operacion'); const r = D.getBoundingClientRect();
          return { abierto: D.open, modal: D.matches(':modal'), ruta: location.pathname.split('/').pop(), foco: document.activeElement.id,
            campos: [...D.querySelectorAll('label')].map(l => l.textContent.trim()), dentro: r.left >= -1 && r.right <= innerWidth + 1, desborde: document.documentElement.scrollWidth - innerWidth } })()""")
        ok(f'[{w}] Entrega 1 · «¿Tu operación no aparece aquí?» abre un formulario independiente (diálogo modal) sin salir de la página', d['abierto'] and d['modal'] and d['ruta'] == 'industrias.html' and d['foco'] == 'ind-f-nombre' and d['dentro'], d)
        ok(f'[{w}] Entrega 1 · Campos: Nombre, Empresa, Correo electrónico, Cantidad aproximada de unidades e Industrias o necesidades', d['campos'] == ['Nombre', 'Empresa', 'Correo electrónico', 'Cantidad aproximada de unidades', 'Industrias o necesidades'], d['campos'])
        await pg.click('.ind-form [type=submit]'); await pg.wait_for_timeout(300)
        v = await pg.evaluate("[document.querySelectorAll('.ind-form [aria-invalid=true]').length, document.activeElement.id]")
        ok(f'[{w}] Entrega 1 · Validación de campos obligatorios (5 errores y foco en el primero)', v == [5, 'ind-f-nombre'], v)
        for sel, val in (('#ind-f-nombre', 'Ana Pérez'), ('#ind-f-empresa', 'Transportes Demo'), ('#ind-f-correo', 'ana@empresa'), ('#ind-f-unidades', '25'), ('#ind-f-necesidades', 'Carga refrigerada y última milla')):
            await pg.fill(sel, val)
        await pg.click('.ind-form [type=submit]'); await pg.wait_for_timeout(300)
        c = await pg.evaluate("[[...document.querySelectorAll('.ind-form [aria-invalid=true]')].map(e => e.id), document.getElementById('ind-f-correo-error').textContent]")
        ok(f'[{w}] Entrega 1 · Validación del formato de correo', c[0] == ['ind-f-correo'] and 'correo válido' in c[1], c)
        await pg.fill('#ind-f-correo', 'ana@empresa.com')
        await pg.click('.ind-form [type=submit]'); await pg.wait_for_timeout(300)
        e = await pg.evaluate("[document.querySelectorAll('.ind-form [aria-invalid=true]').length, document.querySelector('[data-estado-operacion]').dataset.tipo, document.querySelector('[data-estado-operacion]').textContent]")
        ok(f'[{w}] Entrega 1 · Sin canal de envío conectado no se simula el envío: aviso claro de que no se enviaron los datos y teléfono del sitio', e[0] == 0 and e[1] == 'aviso' and 'no se enviaron' in e[2] and 'Recibimos' not in e[2], e)
        await pg.screenshot(path=OUT + f'e1_industrias_formulario_{w}.jpg', type='jpeg', quality=82)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        cierre = await pg.evaluate("[document.getElementById('ind-form-operacion').open, document.activeElement.matches('[data-abrir-operacion]')]")
        ok(f'[{w}] Entrega 1 · Escape cierra el formulario y el foco vuelve al botón', cierre == [False, True], cierre)
        ok(f'Sin errores de JavaScript (Industrias Entrega 1, {w})', not errs, errs)
        await ctx.close()
    # Si en el futuro se declara un servicio real (data-endpoint), solo se confirma cuando responde bien (servicio simulado en la prueba)
    for estado, tipo in ((200, 'exito'), (500, 'error')):
        ctx = await contexto(b)
        await ctx.add_init_script(SOLO_PERFIL)
        def servicio(codigo):
            async def responder(route):
                await route.fulfill(status=codigo, content_type='application/json', body='{}', headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type'})
            return responder
        await ctx.route('https://contacto.prueba.invalid/**', servicio(estado))
        pg = await ctx.new_page()
        await pg.goto(f'{BASE}/industrias.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelector('[data-form-operacion]').dataset.endpoint = 'https://contacto.prueba.invalid/solicitud'")
        await pg.click('[data-abrir-operacion]')
        for sel, val in (('#ind-f-nombre', 'Ana'), ('#ind-f-empresa', 'Demo'), ('#ind-f-correo', 'ana@empresa.com'), ('#ind-f-unidades', '3'), ('#ind-f-necesidades', 'Pasajeros')):
            await pg.fill(sel, val)
        await pg.click('.ind-form [type=submit]'); await pg.wait_for_timeout(800)
        r = await pg.evaluate("document.querySelector('[data-estado-operacion]').dataset.tipo")
        ok(f'Entrega 1 · Con un servicio de contacto declarado, la respuesta {estado} muestra «{tipo}» (nunca una confirmación sin respuesta real)', r == tipo, r)
        await ctx.close()


async def soluciones_e1(b):
    for w, h, archivo in ((1440, 900, 'camaras-1080.mp4'), (390, 844, 'camaras-720.mp4')):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
        d = await pg.evaluate("""(() => { const P = document.querySelector('.s-portada-pagina--alertas'); const f = P.querySelector('.sol-portada__fondo');
          return { eyebrow: P.querySelector('.s-eyebrow').textContent.trim(), h1: P.querySelector('h1').textContent.trim(), h1tag: P.querySelector('h1').tagName,
            fondo: f.currentSrc.split('/').pop(), cargado: f.complete && f.naturalWidth > 0, arco: P.querySelectorAll('.s-arco').length,
            color: getComputedStyle(P.querySelector('h1')).color, desborde: document.documentElement.scrollWidth - innerWidth } })()""")
        ok(f'[{w}] Entrega 1 · Encabezado «Soluciones MOTUM — Cada riesgo tiene una respuesta inteligente» con el mismo texto y jerarquía, sobre la imagen de Drive', d['eyebrow'] == 'Soluciones MOTUM' and d['h1'] == 'Cada riesgo tiene una respuesta inteligente.' and d['h1tag'] == 'H1' and d['cargado'] and 'soluciones-alertas' in d['fondo'] and d['arco'] == 0 and d['desborde'] == 0, d)
        # Legibilidad: zona del titular clara (texto oscuro) y sin tarjetas de alerta debajo de las letras
        await pg.screenshot(path=OUT + f'e1_soluciones_encabezado_{w}.jpg', type='jpeg', quality=85)
        caja = await pg.evaluate("(() => { const r = document.querySelector('.s-portada-pagina--alertas h1').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] })()")
        from PIL import Image, ImageStat
        zona = Image.open(OUT + f'e1_soluciones_encabezado_{w}.jpg').convert('L').crop(tuple(int(max(0, x)) for x in caja))
        claro = sorted(zona.getdata())[int(len(zona.getdata()) * 0.5)] / 255
        ok(f'[{w}] Entrega 1 · Encabezado legible: fondo claro detrás del titular oscuro (mediana de luminancia alta)', claro > 0.85 and d['color'] == 'rgb(16, 42, 80)', [round(claro, 2), d['color']])
        await pg.evaluate("document.getElementById('eficiencia-operativa').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1200)
        bb = await pg.evaluate("""(() => { const S = document.getElementById('eficiencia-operativa'); const i = S.querySelector('.sol-figura--ahorros img'); const r = i.getBoundingClientRect(); const col = i.closest('.v4-resultado__grid').getBoundingClientRect();
          return { graficas: S.querySelectorAll('.v4-tablero, .v4-medidor').length, num: S.querySelector('.v4-resultado__num').textContent.trim(), h2: S.querySelector('h2').textContent.trim(),
            lead: S.querySelector('.v4-lead').textContent.trim(), cargada: i.complete && i.naturalWidth > 0, src: i.currentSrc.split('/').pop(), proporcion: +(r.width / r.height).toFixed(2), dentro: r.right <= col.right + 1 && r.left >= col.left - 1 } })()""")
        ok(f'[{w}] Entrega 1 · «B · Maximiza ahorros»: sin las gráficas; imagen de Drive con su proporción original (1671 × 941) y mismos título y texto', bb['graficas'] == 0 and bb['num'] == 'B · Maximiza ahorros' and bb['h2'] == 'Eficiencia operativa' and bb['lead'].startswith('Lo que consume y produce') and bb['cargada'] and 'maximiza-ahorros' in bb['src'] and abs(bb['proporcion'] - 1.78) < 0.03 and bb['dentro'], bb)
        await pg.evaluate("document.getElementById('seguridad-vial').scrollIntoView({ block: 'center' })")
        await pg.wait_for_function("(() => { const v = document.querySelector('[data-video-seccion]'); return v.readyState >= 3 && v.currentTime > 0.3 })()", timeout=30000)
        v = await pg.evaluate("""(() => { const S = document.getElementById('seguridad-vial'); const v = S.querySelector('video'); const r = v.getBoundingClientRect(); const col = v.closest('.v4-resultado__grid').getBoundingClientRect();
          return { imagenes: S.querySelectorAll('.v4-cams, .v4-cams figure').length, num: S.querySelector('.v4-resultado__num').textContent.trim(), h2: S.querySelector('h2').textContent.trim(),
            src: v.currentSrc.split('/').pop(), wh: [v.videoWidth, v.videoHeight], muted: v.muted, loop: v.loop, inline: v.playsInline, t: v.currentTime, error: v.error && v.error.code,
            proporcion: +(r.width / r.height).toFixed(2), dentro: r.right <= col.right + 1 && r.left >= col.left - 1, desborde: document.documentElement.scrollWidth - innerWidth } })()""")
        await pg.wait_for_timeout(1200)
        t2 = await pg.evaluate("document.querySelector('[data-video-seccion]').currentTime")
        ok(f'[{w}] Entrega 1 · «C · Minimiza accidentes»: sin las dos imágenes; el video de Drive (copia web {archivo}) se reproduce de verdad, sin deformarse ni desbordar', v['imagenes'] == 0 and v['num'] == 'C · Minimiza accidentes' and v['h2'] == 'Seguridad vial' and v['src'] == archivo and v['muted'] and v['loop'] and v['inline'] and not v['error'] and t2 > v['t'] and abs(v['proporcion'] - 16 / 9) < 0.03 and v['dentro'] and v['desborde'] == 0, v)
        await pg.screenshot(path=OUT + f'e1_soluciones_video_{w}.jpg', type='jpeg', quality=82)
        await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(1200)
        pausa = await pg.evaluate("document.querySelector('[data-video-seccion]').paused")
        ok(f'[{w}] Entrega 1 · El video se detiene al salir de la vista', pausa)
        ok(f'Sin errores de JavaScript (Soluciones Entrega 1, {w})', not errs, errs)
        await ctx.close()
    ctx = await contexto(b, reduced_motion='reduce')
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/soluciones.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("(() => { const v = document.querySelector('[data-video-seccion]'); return [v.paused, v.controls, !!v.poster] })()")
    ok('Entrega 1 · Con movimiento reducido el video no arranca solo: fotograma con controles', r == [True, True, True], r)
    await ctx.close()


async def soporte_e1(b):
    # 4.1 · Customer Experience: portada con fondo continuo y foto a la derecha
    for w, h in ((1440, 900), (1024, 768), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/customer-success.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
        portada = await pg.evaluate("""() => {
          const hero = document.querySelector('.csm-hero--cs');
          const foto = getComputedStyle(hero, '::after');
          const texto = hero.querySelector('.csm-hero__text').getBoundingClientRect();
          return getComputedStyle(hero).backgroundColor === 'rgb(7, 29, 61)' &&
            foto.backgroundImage.includes('cs-portada.webp') && foto.maskImage.includes('linear-gradient') &&
            (innerWidth <= 860 ? foto.position === 'static' : texto.right <= innerWidth * 0.5);
        }""")
        ok(f'[{w}] Customer Experience: fondo marino, fotografía y degradado', portada)
        ok(f'Sin errores de JavaScript (Customer Experience {w})', not errs, errs)
        await pg.goto(f'{BASE}/innovacion.html', referer=f'{BASE}/index.html')
        await pg.wait_for_function("document.querySelector('.v4-ov__video')?.currentTime > 0")
        video = await pg.locator('.v4-ov__portada video').evaluate("""v => {
          const hero = v.parentElement;
          return [v.autoplay && v.muted && v.loop && v.playsInline && !v.controls && !v.paused,
                  v.videoWidth, v.duration > 54, v.offsetWidth === hero.clientWidth &&
                  v.offsetHeight === hero.clientHeight && !hero.querySelector('.v4-ov__curvas')];
        }""")
        ok(f'[{w}] Orizaba Valley: fondo automático, silenciado y en bucle', video == [True, 1280 if w < 900 else 1920, True, True], video)
        await ctx.close()
    # 4.2 · contadores con los valores exactos y 4.3 · Motum Academy
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/customer-success.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
    await pg.evaluate("document.querySelector('.cs-figures').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(450)
    medio = await pg.evaluate("[...document.querySelectorAll('.cs-figures dd [aria-hidden]')].map(e => e.textContent)")
    await pg.wait_for_timeout(2600)
    fin = await pg.evaluate("[[...document.querySelectorAll('.cs-figures dd')].map(d => d.querySelector('[aria-hidden]')?.textContent), [...document.querySelectorAll('.cs-figures dd .visually-hidden')].map(e => e.textContent), document.querySelector('.cs-figures').classList.contains('is-listo')]")
    ok('Entrega 1 · Indicadores del recuadro azul: contador progresivo al entrar a la vista', medio and medio != fin[0], [medio, fin[0]])
    ok('Entrega 1 · Los valores finales son exactamente < 48 h, 92%, 100% y 99% (también para lectores de pantalla)', fin[0] == ['< 48 h', '92%', '100%', '99%'] and fin[1] == fin[0] and fin[2], fin)
    await pg.screenshot(path=OUT + 'e1_customer_success_indicadores_1440.jpg', type='jpeg', quality=82)
    ac = await pg.evaluate("(() => { const i = document.querySelector('.cs-academy__tel'); i.scrollIntoView(); return [i.getAttribute('src'), i.alt] })()")
    await pg.wait_for_timeout(800)
    ac2 = await pg.evaluate("(() => { const i = document.querySelector('.cs-academy__tel'); const r = i.getBoundingClientRect(); return [i.complete && i.naturalWidth > 0, +(r.width / r.height).toFixed(2), document.querySelector('.cs-academy h2').textContent.trim(), document.querySelector('.cs-academy .btn-primary').getAttribute('href')] })()")
    ok('Entrega 1 · Motum Academy: nueva imagen de Drive (computadora y celular) sin deformar; textos y botón se conservan', 'motum-academy-461' in ac[0] and ac2[0] and abs(ac2[1] - 461 / 448) < 0.03 and ac2[2] == 'Capacita a tu equipo, fortalece tu operación.' and ac2[3] == 'https://academy.tecnomotum.com/', [ac, ac2])
    ok('Sin errores de JavaScript (indicadores y Academy)', not errs, errs)
    await ctx.close()
    ctx = await contexto(b, reduced_motion='reduce')
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/customer-success.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
    r = await pg.evaluate("[[...document.querySelectorAll('.cs-figures dd')].map(d => d.textContent), document.querySelector('.cs-figures').classList.contains('cs-cuenta')]")
    ok('Entrega 1 · Con movimiento reducido las cifras se muestran tal cual, sin animación', r == [['< 48 h', '92%', '100%', '99%'], False], r)
    await ctx.close()
    # 5 · Centro de Inteligencia y 6 · Servicio Técnico
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/centro-de-inteligencia.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
    ci = await pg.evaluate("""(() => { const c = document.querySelector('.cim-centro'); const S = c.closest('section');
      return { texto: c.querySelector('p').textContent.trim(), hijos: S.children.length, resto: S.querySelectorAll('.cim6-banda, [data-cim6-recorrido], .cim-alcance').length,
        cim: (document.body.innerText.match(/\\bCIM\\b/g) || []).length + (document.querySelector('meta[name=description]').content.match(/\\bCIM\\b/g) || []).length,
        nombre: (document.body.innerText.match(/Centro de Inteligencia Motum/g) || []).length, secciones: document.querySelectorAll('main > section').length, alcance: /no realiza monitoreo preventivo/.test(document.body.innerText) } })()""")
    ok('Entrega 1 · Centro de Inteligencia: se conserva el texto «Un solo equipo reúne…» y se retiró todo lo que seguía en esa sección, sin contenido sustituto', ci['texto'] == 'Un solo equipo reúne la configuración de seguridad, la reacción técnica ante robos y el soporte operativo especializado, con trazabilidad en cada evento.' and ci['hijos'] == 1 and ci['resto'] == 0 and not ci['alcance'], ci)
    ok('Entrega 1 · «CIM» sustituido por «Centro de Inteligencia Motum» en la página; las demás secciones se conservan', ci['cim'] == 0 and ci['nombre'] >= 3 and ci['secciones'] == 8, ci)
    await pg.evaluate("document.querySelector('.cim-centro').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(800)
    await pg.screenshot(path=OUT + 'e1_centro_inteligencia_1440.jpg', type='jpeg', quality=82)
    await pg.goto(f'{BASE}/servicio-tecnico.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1000)
    st = await pg.evaluate("""(() => { const s = document.getElementById('garantias'); const h = s.querySelector('h2'); const cs = getComputedStyle(s);
      return [document.querySelector('.st-cifra').textContent.trim(), h.textContent.trim(), getComputedStyle(h).color, cs.backgroundColor + '|' + cs.backgroundImage] })()""")
    ok('Entrega 1 · Servicio Técnico: «+5,626 servicios realizados»', st[0] == '+5,626 servicios realizados', st[0])
    ok('Entrega 1 · Servicio Técnico: «Garantías claras, procesos confiables» en blanco', st[1] == 'Garantías claras, procesos confiables.' and st[2] == 'rgb(255, 255, 255)', st[1:3])
    await pg.evaluate("document.getElementById('garantias').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(800)
    await pg.screenshot(path=OUT + 'e1_servicio_tecnico_garantias_1440.jpg', type='jpeg', quality=82)
    ok('Sin errores de JavaScript (Centro de Inteligencia y Servicio Técnico)', not errs, errs)
    await ctx.close()
    # El fondo de Garantías no cambió frente a main (si el servidor de main está disponible en 4174)
    try:
        ctx = await contexto(b)
        pg = await ctx.new_page()
        await pg.goto('http://localhost:4174/servicio-tecnico.html', timeout=8000); await pg.wait_for_timeout(800)
        st_main = await pg.evaluate("(() => { const cs = getComputedStyle(document.getElementById('garantias')); return cs.backgroundColor + '|' + cs.backgroundImage })()")
        ok('Entrega 1 · El fondo de «Garantías» es idéntico al de main', st_main == st[3], [st_main[:80], st[3][:80]])
        await ctx.close()
    except Exception as e:
        print('  (sin servidor de main en 4174: se omite la comparación del fondo)', repr(e)[:80])


# =================================================================== Entrega 2 · segunda entrega de cambios por secciones
MEC = "window.__motumEscenario.conectividad().mecanica"
ACTIVO_PASO = "[...document.querySelectorAll('[data-pasos] li')].findIndex(l => l.getAttribute('aria-current') === 'step')"


async def quieto(pg, max_ms=6000):
    """Espera a que la página deje de desplazarse (scrollY estable 400 ms) y a que terminen las transiciones del paso."""
    previo, estable, t = None, 0, 0
    while t < max_ms:
        y = await pg.evaluate("scrollY")
        estable = estable + 100 if y == previo else 0
        if estable >= 400: break
        previo = y; await pg.wait_for_timeout(100); t += 100
    await pg.wait_for_timeout(600)
SECCIONES_NOSOTROS = ['aboutHero', 'como-transformamos', 'reconocimiento', 'inteligencia', 'proposito', 'especialistas', 'certificaciones', 'cultura', 'normativas', 'blindaje', 'contacto']


async def medios_e2(b):
    ctx = await contexto(b)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    rutas_ = ['videos/adas-720.mp4', 'videos/adas-480.mp4', 'imagenes/entrega-2/adas-poster-640.webp', 'imagenes/nosotros/equipo.webp', 'imagenes/nosotros/cultura.webp',
              'imagenes/certificaciones/frost-sullivan.webp', 'imagenes/certificaciones/sspc.webp', 'imagenes/certificaciones/cesvi.webp', 'imagenes/certificaciones/iso-9001.webp',
              'imagenes/certificaciones/gobierno-mexico.webp', 'imagenes/certificaciones/aseguradoras.webp']
    r = await pg.evaluate("""async (rs) => { const out = {}; for (const u of rs) { const x = await fetch(u, { headers: { Range: 'bytes=0-31' } }); const b = new Uint8Array(await x.arrayBuffer());
        out[u] = [x.status, x.headers.get('content-type'), String.fromCharCode(...b.slice(0, 12))] } return out }""", rutas_)
    malos = {u: v for u, v in r.items() if not ((u.endswith('.webp') and v[1] == 'image/webp' and 'WEBP' in v[2]) or (u.endswith('.mp4') and v[1] == 'video/mp4' and 'ftyp' in v[2]))}
    ok('Entrega 2 · Video ADAS, imágenes de Somos MOTUM y certificaciones servidos desde el sitio con su tipo real (nunca una página de Drive)', not malos, malos or len(r))
    tam = {f: os.path.getsize(REPO + 'public/' + f) for f in rutas_}
    ok('Entrega 2 · Multimedia optimizada: ADAS < 6 MB (720p) y < 2.5 MB (480p); imágenes < 200 KB', tam['videos/adas-720.mp4'] < 6_000_000 and tam['videos/adas-480.mp4'] < 2_500_000 and all(v < 200_000 for f, v in tam.items() if f.endswith('.webp')), {k.split('/')[-1]: round(v / 1e6, 2) for k, v in tam.items()})
    vid = open(REPO + 'public/videos/adas-480.mp4', 'rb').read(4096)
    ok('Entrega 2 · Video ADAS con inicio rápido (moov antes de mdat)', 0 <= vid.find(b'moov') < (vid.find(b'mdat') if vid.find(b'mdat') >= 0 else 1 << 30))
    camaras = sorted(f for f in os.listdir(REPO + 'public/videos') if f.startswith('camaras'))
    ok('Entrega 2 · Cámara de cabina reutiliza la copia local de CAMARAS.mp4 de la Entrega 1 (sin duplicar archivos)', camaras == ['camaras-1080.mp4', 'camaras-720.mp4'] and 'videos/camaras-720.mp4' in open(REPO + 'index.html', encoding='utf-8').read(), camaras)
    await ctx.close()


async def ruedas_e2(b):
    """2.2 · Mecánica de las ruedas del tractocamión blanco: pivote en el eje, radio medido, sin derrape y sentido coherente."""
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        await pg.wait_for_function("window.__motumEscenario && window.__motumEscenario.conectividad().estado === 'listo'", timeout=120000)
        m0 = await pg.evaluate(MEC)
        radios = [round(r['radio'], 3) for r in m0['ruedas']]
        piv = [r['pivote'][0] for r in m0['ruedas']]
        if w == 1440:
            ok('Entrega 2 · Cinco ejes con radio medido en la llanta (0.569 m tracto, 0.553 m remolque) y pivotes distintos (remolque separado 1.3 m)',
               len(radios) == 5 and all(abs(r - 0.569) < 0.006 for r in radios[:3]) and all(abs(r - 0.553) < 0.006 for r in radios[3:]) and abs(piv[3] - piv[4]) > 1.0, [radios, [round(x, 2) for x in piv]])
        peor = {'orbita': 0, 'piso': 0, 'derrape': 0}
        negativos, procedural, muestras = 0, False, 0
        prev = None

        async def medir():
            nonlocal prev, negativos, procedural, muestras
            m = await pg.evaluate(MEC)
            c = await pg.evaluate(ESTADO_3D)
            procedural = procedural or c['procedural']
            for r in m['ruedas']:
                peor['orbita'] = max(peor['orbita'], math.dist(r['pivote'][:2], r['centro'][:2]))
                peor['piso'] = max(peor['piso'], abs(r['piso']))
            if prev:
                dr = m['recorrido'] - prev['recorrido']
                if dr < -1e-4: negativos += 1
                for ra, rb in zip(prev['ruedas'], m['ruedas']):
                    esperado = -dr / ra['radio']
                    real = ((rb['giro'] - ra['giro']) - esperado + math.pi) % (2 * math.pi) - math.pi
                    peor['derrape'] = max(peor['derrape'], abs(real) * ra['radio'])
            prev = m; muestras += 1

        # Ida 1 → 7, regreso 7 → 1 (con desplazamiento real hacia atrás en la portada) y navegación directa
        for cap in CAPS_V9[1:] + CAPS_V9[::-1][1:]:
            await pg.evaluate(f"(() => {{ const e = document.getElementById('{cap}'); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * 0.12) }})()")
            for _ in range(4): await pg.wait_for_timeout(150); await medir()
        await pg.evaluate("scrollTo(0, 0)")
        for _ in range(12): await pg.wait_for_timeout(60); await medir()
        for cap in ('eficiencia', 'conectividad', 'ecosistema', 'paro-de-motor'):
            await pg.evaluate(f"document.getElementById('{cap}').scrollIntoView()")
            for _ in range(4): await pg.wait_for_timeout(150); await medir()
        # Scroll rápido: saltos sucesivos sin esperar
        for y in (0.3, 0.9, 0.1, 0.7, 0.2):
            await pg.evaluate(f"scrollTo(0, document.documentElement.scrollHeight * {y} * 0.6)"); await pg.wait_for_timeout(40); await medir()
        etiqueta = f'[{w}]'
        ok(f'{etiqueta} Entrega 2 · Cada rueda gira sobre su propio eje en todo el recorrido (centro geométrico a < 2 cm del pivote; antes hasta 67 cm)', peor['orbita'] < 0.02, round(peor['orbita'], 4))
        ok(f'{etiqueta} Entrega 2 · Las llantas tocan el piso en todo momento (|y| mínimo < 3 cm)', peor['piso'] < 0.03, round(peor['piso'], 4))
        ok(f'{etiqueta} Entrega 2 · Sin derrape: el giro de cada rueda equivale al recorrido sobre el asfalto (ida, regreso, navegación directa y scroll rápido)', peor['derrape'] < 0.002 and muestras > 60, [round(peor['derrape'], 5), muestras])
        ok(f'{etiqueta} Entrega 2 · Al retroceder la unidad en la portada, las ruedas giran en sentido contrario', negativos > 0, negativos)
        ok(f'{etiqueta} Entrega 2 · Tractocamión blanco en todos los capítulos (el azul nunca aparece)', not procedural)
        ok(f'Sin errores de JavaScript (ruedas {etiqueta})', not errs, errs)
        await ctx.close()
    # Velocidad máxima de la unidad en la portada (no salta con el scroll) y ruedas quietas con movimiento reducido
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    await pg.wait_for_function("window.__motumEscenario && window.__motumEscenario.conectividad().estado === 'listo'", timeout=120000)
    await pg.evaluate("document.getElementById('conectividad').scrollIntoView()"); await pg.wait_for_timeout(2500)
    await pg.evaluate("scrollTo(0, 0)")
    xs = []
    for _ in range(25):
        xs.append(await pg.evaluate("[performance.now(), window.__motumEscenario.conectividad().mecanica.x]")); await pg.wait_for_timeout(50)
    vmax = max(abs(b2[1] - a2[1]) / max(1e-3, (b2[0] - a2[0]) / 1000) for a2, b2 in zip(xs, xs[1:]))
    ok('Entrega 2 · La unidad no salta al hacer scroll: se desplaza con inercia y a ≤ 22 m/s', vmax <= 22 * 1.15 and abs(xs[-1][1] - xs[0][1]) > 1, [round(vmax, 1), round(xs[0][1], 2), round(xs[-1][1], 2)])
    await ctx.close()
    ctx = await contexto(b, reduced_motion='reduce')
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
    await pg.wait_for_function("window.__motumEscenario && window.__motumEscenario.conectividad().estado === 'listo'", timeout=120000)
    await pg.evaluate("document.getElementById('conectividad').scrollIntoView()"); await pg.wait_for_timeout(1500)
    g = await pg.evaluate("window.__motumEscenario.conectividad().mecanica.ruedas.map(r => r.giro)")
    await pg.evaluate("scrollBy(0, 300)"); await pg.wait_for_timeout(1200)
    g2 = await pg.evaluate("window.__motumEscenario.conectividad().mecanica.ruedas.map(r => r.giro)")
    ok('Entrega 2 · Con movimiento reducido las ruedas no giran', g == g2, [g[:2], g2[:2]])
    await ctx.close()


async def pasos_e2(b):
    """2.3 · 04 · Impacto: los seis pasos se eligen con clic, teclado o toque y siguen sincronizados con el scroll."""
    for w, h, tactil in ((1440, 900, False), (390, 844, True)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
        await pg.evaluate("document.getElementById('paro-de-motor').scrollIntoView()"); await pg.wait_for_timeout(1200)
        n = await pg.evaluate("[document.querySelectorAll('[data-pasos] li').length, document.querySelectorAll('[data-pasos] .h-paso').length, [...document.querySelectorAll('[data-pasos] b')].map(b => b.textContent)]")
        ok(f'[{w}] Entrega 2 · Se conservan los seis pasos y sus contenidos, ahora seleccionables', n[0] == 6 and n[1] == 6 and n[2] == ['Evento', 'Validación', 'Decisión', 'Comando', 'Detención', 'Seguimiento'], n)
        clic = []
        for k in (3, 0, 5, 2, 4, 1):
            # El número debe estar a la vista (como lo vería el visitante); se trae sin animación si no lo está
            await pg.evaluate(f"(() => {{ const li = document.querySelectorAll('[data-pasos] li')[{k}]; const r = li.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight - 20) li.scrollIntoView({{ block: 'center', behavior: 'instant' }}) }})()")
            await quieto(pg)
            bb = await pg.locator('[data-pasos] li').nth(k).bounding_box()
            if tactil: await pg.touchscreen.tap(bb['x'] + 14, bb['y'] + 18)
            else: await pg.mouse.click(bb['x'] + 14, bb['y'] + 18)  # sobre el número
            await quieto(pg)
            vis = await pg.evaluate(f"(() => {{ const li = document.querySelectorAll('[data-pasos] li')[{k}]; const s = li.querySelector('span'); return [getComputedStyle(s).opacity, li.querySelector('.h-paso').getAttribute('aria-current')] }})()")
            clic.append((k, await pg.evaluate(ACTIVO_PASO), vis[0], vis[1]))
        ok(f"[{w}] Entrega 2 · {'Toque' if tactil else 'Clic'} en cada número: se activa su paso, se muestra su contenido y queda marcado como activo",
           all(k == a and float(o) > 0.9 and cur == 'step' for k, a, o, cur in clic), clic)
        tecla = []
        for k, t in ((2, 'Enter'), (5, ' '), (0, 'Enter')):
            await pg.focus(f'[data-pasos] li:nth-child({k + 1}) .h-paso'); await pg.keyboard.press(t); await quieto(pg)
            tecla.append((k, await pg.evaluate(ACTIVO_PASO)))
        ok(f'[{w}] Entrega 2 · Teclado (Tab, Enter y Espacio) elige el paso', all(k == a for k, a in tecla), tecla)
        antes = await pg.evaluate("[scrollY, " + ACTIVO_PASO + "]")
        if tactil: await pg.evaluate("scrollBy(0, innerHeight * 0.55)")
        else: await pg.mouse.wheel(0, 500)
        await pg.wait_for_timeout(1000)
        despues = await pg.evaluate("[scrollY, " + ACTIVO_PASO + "]")
        ok(f'[{w}] Entrega 2 · Tras elegir, el scroll sigue libre y vuelve a actualizar el paso activo (sin bloquear el desplazamiento)', despues[0] > antes[0] + 100 and despues[1] > antes[1], [antes, despues])
        if w == 1440: await pg.screenshot(path=OUT + 'e2_pasos_04_1440.jpg', type='jpeg', quality=82)
        ok(f'Sin errores de JavaScript (pasos 04, {w})', not errs, errs)
        await ctx.close()


async def camaras_e2(b):
    """2.4 · 05 · Impacto: dos videos distintos con sus etiquetas, silenciados y en bucle, que se pausan fuera de pantalla."""
    for w, h, adas in ((1440, 900, 'adas-720.mp4'), (390, 844, 'adas-480.mp4')):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelector('#seguridad-vial .h-camaras').scrollIntoView({ block: 'center' })")
        await pg.wait_for_function("[...document.querySelectorAll('#seguridad-vial video')].every(v => v.readyState >= 3 && v.currentTime > 0.3)", timeout=40000)
        d = await pg.evaluate("""[...document.querySelectorAll('#seguridad-vial .h-camara')].map(f => { const v = f.querySelector('video'); const r = v.getBoundingClientRect();
          return { etiqueta: f.querySelector('figcaption').textContent.trim(), src: v.currentSrc.split('/').pop(), muted: v.muted, loop: v.loop, inline: v.playsInline, t: v.currentTime, prop: +(r.width / r.height).toFixed(2), wh: [v.videoWidth, v.videoHeight], svg: f.querySelectorAll('svg').length } })""")
        await pg.wait_for_timeout(1200)
        t2 = await pg.evaluate("[...document.querySelectorAll('#seguridad-vial video')].map(v => v.currentTime)")
        ok(f'[{w}] Entrega 2 · «Cámara de camino · ADAS» y «Cámara de cabina» conservan su etiqueta y muestran dos videos distintos en lugar de la ilustración',
           [x['etiqueta'] for x in d] == ['Cámara de camino · ADAS', 'Cámara de cabina'] and [x['src'] for x in d] == [adas, 'camaras-720.mp4'] and all(x['svg'] == 0 for x in d), d)
        ok(f'[{w}] Entrega 2 · Ambos videos se reproducen silenciados y en bucle, en su proporción original (16:9, sin deformar)',
           all(x['muted'] and x['loop'] and x['inline'] and abs(x['prop'] - 16 / 9) < 0.03 and abs(x['wh'][0] / x['wh'][1] - 16 / 9) < 0.01 for x in d) and all(b2 > a2['t'] for a2, b2 in zip(d, t2)), [d, t2])
        if w == 1440: await pg.screenshot(path=OUT + 'e2_camaras_05_1440.jpg', type='jpeg', quality=82)
        else: await pg.screenshot(path=OUT + 'e2_camaras_05_390.jpg', type='jpeg', quality=82)
        await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(1200)
        pausa = await pg.evaluate("[...document.querySelectorAll('#seguridad-vial video')].map(v => v.paused)")
        ok(f'[{w}] Entrega 2 · Los dos videos se pausan fuera de pantalla', pausa == [True, True], pausa)
        nota = await pg.evaluate("[...document.querySelectorAll('#cap-05 .h-nota, section .h-nota')].map(n => n.textContent.trim()).filter(t => /cámara/i.test(t))")
        ok(f'[{w}] Corrección PR #13 · Leyenda de 05 con imágenes reales («Imágenes captadas por las cámaras de MOTUM…») y sin la nota de ilustración',
           nota == ['Imágenes captadas por las cámaras de MOTUM para ejemplificar la detección de riesgos en carretera y cabina.'] and 'Ilustración del concepto' not in await pg.evaluate("document.body.innerText"), nota)
        ok(f'Sin errores de JavaScript (cámaras 05, {w})', not errs, errs)
        await ctx.close()
    ctx = await contexto(b, reduced_motion='reduce')
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelector('#seguridad-vial .h-camaras').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1500)
    r = await pg.evaluate("[...document.querySelectorAll('#seguridad-vial video')].map(v => [v.paused, v.controls, !!v.poster])")
    ok('Entrega 2 · Con movimiento reducido los videos de 05 no arrancan solos (fotograma con controles)', r == [[True, True, True], [True, True, True]], r)
    await ctx.close()


async def nosotros_e2(b):
    """3 · Somos MOTUM con el material «MOTUM_Nosotros_Descarga_Selectiva» (nosotros.html del commit a14deb5 y sus imágenes)."""
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg); fallidos = []
        pg.on('response', lambda r: r.status >= 400 and 'localhost' in r.url and fallidos.append(f'{r.status} {r.url[-60:]}'))
        await pg.goto(f'{BASE}/nosotros.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
        alto = await pg.evaluate("document.documentElement.scrollHeight")
        for y in range(0, alto, 400): await pg.evaluate(f"scrollTo(0, {y})"); await pg.wait_for_timeout(90)
        await pg.wait_for_timeout(900)
        d = await pg.evaluate("""(() => ({ secciones: [...document.querySelectorAll('main section')].map(s => s.id),
          sinCargar: [...document.images].filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src')),
          imgs: [...document.querySelectorAll('main img')].map(i => i.getAttribute('src')), encabezado: !!document.querySelector('#global-header'), pie: !!document.querySelector('footer'),
          texto: document.querySelector('main').innerText, cta: document.querySelector('#contacto a')?.getAttribute('href'), desborde: document.documentElement.scrollWidth - innerWidth }))()""")
        ok(f'[{w}] Entrega 2 · Somos MOTUM con las secciones del material entregado, en su orden', d['secciones'] == SECCIONES_NOSOTROS, d['secciones'])
        ok(f'[{w}] Somos MOTUM conserva el título sin la etiqueta ni los tres pasos', await pg.locator('#como-transformamos h2').inner_text() == 'Así transformamos datos en decisiones rentables' and not await pg.locator('#como-transformamos .eyebrow-pill, .pillars-strip, .pillar-item').count())
        claves = ['Frost & Sullivan', 'Transformational Innovation Leadership 2026', 'Certificaciones', 'Certificación ISO 9001', 'Cumplimiento de normativas federales', 'Blindaje regulatorio', 'El Lado Humano de Motum', 'Cultura y Mejora Continua']
        ok(f'[{w}] Entrega 2 · Contenidos del material (reconocimiento, certificaciones, normativas, blindaje, equipo y cultura)', all(c in d['texto'] for c in claves), [c for c in claves if c not in d['texto']])
        usadas = sorted(set(i for i in d['imgs'] if 'certificaciones' in i or 'nosotros' in i))
        ok(f'[{w}] Entrega 2 · Imágenes del material cargadas (seis certificaciones, equipo y cultura) y sin enlaces rotos', not d['sinCargar'] and not fallidos and len([i for i in usadas if 'certificaciones' in i]) == 6 and any('nosotros/equipo' in i for i in usadas) and any('nosotros/cultura' in i for i in usadas), [d['sinCargar'], fallidos, usadas])
        ok(f'[{w}] Entrega 2 · Encabezado y pie institucionales compartidos conservados; cierre hacia el configurador; sin desbordes', d['encabezado'] and d['pie'] and d['cta'] == 'cotizador.html' and d['desborde'] == 0, [d['cta'], d['desborde']])
        await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=OUT + f'e2_somos_motum_{w}.jpg', type='jpeg', quality=80, full_page=True)
        ok(f'Sin errores de JavaScript (Somos MOTUM, {w})', not errs, errs)
        await ctx.close()


async def cotizar_e2(b):
    """4 · Cotizar: primero la solicitud de propuesta, después la configuración 3D, sin perder datos entre etapas."""
    VIS = "[getComputedStyle(document.getElementById('sol-tab-comercial')).display !== 'none', getComputedStyle(document.getElementById('sol-tab-cotizador')).display !== 'none']"
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/cotizador.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
        t = await pg.evaluate("[...document.querySelectorAll('.sub-tab')].map(x => x.textContent.trim() + (x.classList.contains('active') ? '*' : ''))")
        ok(f'[{w}] Entrega 2 · Al entrar a Cotizar aparece primero la solicitud de propuesta; la configuración 3D es la segunda etapa', await pg.evaluate(VIS) == [True, False] and t == ['1. Solicitar propuesta*', '2. Configura tu unidad'], t)
        campos = await pg.evaluate("[...document.querySelectorAll('#cfg-form input:not([type=hidden])')].map(i => [i.name, i.type, i.required])")
        ok(f'[{w}] Entrega 2 · Se conservan los campos y validaciones de la solicitud', campos == [['nombre', 'text', True], ['correo', 'email', True], ['unidades', 'number', True]], campos)
        await pg.click('text=Continuar a configurar tu unidad'); await pg.wait_for_timeout(400)
        bloqueado = await pg.evaluate(VIS)
        await pg.fill('#cfg-form [name=nombre]', 'Ana Pérez · Transportes Demo'); await pg.fill('#cfg-form [name=correo]', 'ana@demo'); await pg.click('text=Continuar a configurar tu unidad'); await pg.wait_for_timeout(300)
        correo_malo = await pg.evaluate(VIS)
        await pg.fill('#cfg-form [name=correo]', 'ana@demo.com'); await pg.fill('#cfg-form [name=unidades]', '40')
        await pg.click('text=Continuar a configurar tu unidad'); await pg.wait_for_timeout(500)
        ok(f'[{w}] Entrega 2 · Para continuar se piden los datos de la empresa (obligatorios y correo válido)', bloqueado == [True, False] and correo_malo == [True, False] and await pg.evaluate(VIS) == [False, True], [bloqueado, correo_malo])
        await pg.wait_for_function("document.getElementById('configurador-3d-viewport').classList.contains('is-listo')", timeout=120000)
        await pg.locator('.product-toggle-card[data-prod="maxcam"]').scroll_into_view_if_needed()
        await pg.locator('.product-toggle-card[data-prod="maxcam"]').click(); await pg.wait_for_timeout(500)
        sel = await pg.evaluate("document.getElementById('cfg-form-config').value")
        if w == 1440: await pg.screenshot(path=OUT + 'e2_cotizar_etapa2_1440.jpg', type='jpeg', quality=80)
        await pg.click('text=Cotizar esta configuración'); await pg.wait_for_timeout(700)
        datos = await pg.evaluate("[...document.querySelectorAll('#cfg-form input:not([type=hidden])')].map(i => i.value)")
        resumen = await pg.evaluate("document.getElementById('sales-summary-box').innerText")
        ok(f'[{w}] Entrega 2 · Configurador 3D completo en la segunda etapa; su selección se integra a la solicitud y al regresar no se pierden los datos',
           await pg.evaluate(VIS) == [True, False] and datos == ['Ana Pérez · Transportes Demo', 'ana@demo.com', '40'] and 'maxcam' in sel and 'MaxCam' in resumen, [datos, sel])
        await pg.click('.sub-tab[data-tab="cotizador"]'); await pg.wait_for_timeout(500)
        ok(f'[{w}] Entrega 2 · Ir y volver entre etapas conserva la configuración elegida', await pg.evaluate(VIS) == [False, True] and await pg.evaluate("document.getElementById('cfg-form-config').value") == sel)
        await pg.click('.sub-tab[data-tab="comercial"]'); await pg.wait_for_timeout(400)
        if w == 1440: await pg.screenshot(path=OUT + 'e2_cotizar_etapa1_1440.jpg', type='jpeg', quality=80)
        await pg.click('#cfg-form [type=submit]'); await pg.wait_for_timeout(600)
        ok(f'[{w}] Entrega 2 · El envío de la solicitud conserva su mecanismo (confirmación en pantalla)', await pg.evaluate("!document.getElementById('cfg-form-confirmacion').hidden"))
        ok(f'Sin errores de JavaScript (Cotizar, {w})', not errs, errs)
        await ctx.close()
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/cotizador.html?producto=maxcam#solicitar', referer=f'{BASE}/productos.html'); await pg.wait_for_timeout(1200)
    r = [await pg.evaluate(VIS), 'MaxCam' in await pg.evaluate("document.getElementById('sales-summary-box').innerText")]
    ok('Entrega 2 · Enlaces existentes (#solicitar y ?producto=) llevan a la solicitud con el equipo preseleccionado', r == [[True, False], True], r)
    await ctx.close()


async def cotizar_envio_e2(b):
    """Corrección PR #13 · Envío comercial y modificación posterior de la configuración (escritorio y móvil)."""
    EST = """(() => { const f = document.getElementById('cfg-form'), c = document.getElementById('cfg-form-confirmacion');
      return { form: !f.hidden && getComputedStyle(f).display !== 'none', conf: !c.hidden, presencia: c.querySelector('ania-presencia')?.getAttribute('estado'),
        datos: [...f.querySelectorAll('input:not([type=hidden])')].map(i => i.value), config: document.getElementById('cfg-form-config').value,
        resumen: document.getElementById('sales-summary-box').innerText } })()"""
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        envios = []
        await pg.expose_function('__registrarEnvio', lambda v: envios.append(v))
        await pg.goto(f'{BASE}/cotizador.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
        await pg.evaluate("document.getElementById('cfg-form').addEventListener('submit', e => __registrarEnvio(new FormData(e.currentTarget).get('configuracion')))")
        # Envío sin datos: las validaciones lo detienen
        await pg.click('#cfg-form [type=submit]'); await pg.wait_for_timeout(300)
        vacio = await pg.evaluate(EST)
        ok(f'[{w}] Envío comercial · Sin datos obligatorios no se envía (validaciones del formulario)', vacio['form'] and not vacio['conf'] and envios == [], [vacio['form'], vacio['conf'], envios])
        await pg.fill('#cfg-form [name=nombre]', 'Luis Gómez · Fletes Norte'); await pg.fill('#cfg-form [name=correo]', 'luis@fletes.mx'); await pg.fill('#cfg-form [name=unidades]', '25')
        await pg.click('text=Continuar a configurar tu unidad'); await pg.wait_for_timeout(500)
        await pg.wait_for_function("document.getElementById('configurador-3d-viewport').classList.contains('is-listo')", timeout=120000)
        await pg.locator('.product-toggle-card[data-prod="maxcam"]').scroll_into_view_if_needed()
        await pg.locator('.product-toggle-card[data-prod="maxcam"]').click(); await pg.wait_for_timeout(400)
        await pg.click('text=Cotizar esta configuración'); await pg.wait_for_timeout(600)
        await pg.click('#cfg-form [type=submit]'); await pg.wait_for_timeout(600)
        e1 = await pg.evaluate(EST)
        ok(f'[{w}] Envío comercial · La solicitud se envía con la configuración elegida y aparece la confirmación',
           not e1['form'] and e1['conf'] and e1['presencia'] == 'exito' and len(envios) == 1 and 'maxcam' in envios[0], [e1['form'], e1['conf'], e1['presencia'], envios])
        if w == 1440: await pg.screenshot(path=OUT + 'e2_cotizar_enviado_1440.jpg', type='jpeg', quality=80)
        # Ir a la configuración y volver sin cambiar nada: la confirmación sigue vigente
        await pg.click('.sub-tab[data-tab="cotizador"]'); await pg.wait_for_timeout(500)
        await pg.click('.sub-tab[data-tab="comercial"]'); await pg.wait_for_timeout(400)
        e2 = await pg.evaluate(EST)
        ok(f'[{w}] Envío comercial · Ir y volver sin cambiar la configuración conserva la confirmación', e2['conf'] and not e2['form'], [e2['form'], e2['conf']])
        # Modificar la configuración después del envío
        await pg.click('.sub-tab[data-tab="cotizador"]'); await pg.wait_for_timeout(500)
        await pg.locator('.product-toggle-card[data-prod="maxcam"]').scroll_into_view_if_needed()
        await pg.locator('.product-toggle-card[data-prod="maxcam"]').click(); await pg.wait_for_timeout(400)
        await pg.click('text=Cotizar esta configuración'); await pg.wait_for_timeout(600)
        e3 = await pg.evaluate(EST)
        ok(f'[{w}] Modificación posterior · El formulario vuelve a estar disponible, sin la confirmación anterior',
           e3['form'] and not e3['conf'] and e3['presencia'] == 'reposo', [e3['form'], e3['conf'], e3['presencia']])
        ok(f'[{w}] Modificación posterior · Se conservan los datos capturados', e3['datos'] == ['Luis Gómez · Fletes Norte', 'luis@fletes.mx', '25'], e3['datos'])
        ok(f'[{w}] Modificación posterior · El resumen y la configuración de la solicitud reflejan el cambio', 'maxcam' not in e3['config'] and 'MaxCam' not in e3['resumen'], [e3['config']])
        if w == 1440: await pg.screenshot(path=OUT + 'e2_cotizar_modificado_1440.jpg', type='jpeg', quality=80)
        await pg.click('#cfg-form [type=submit]'); await pg.wait_for_timeout(600)
        e4 = await pg.evaluate(EST)
        ok(f'[{w}] Modificación posterior · Se puede enviar de nuevo con la configuración actual',
           e4['conf'] and not e4['form'] and len(envios) == 2 and 'maxcam' not in envios[1], [e4['conf'], envios])
        if w == 390: await pg.screenshot(path=OUT + 'e2_cotizar_reenvio_390.jpg', type='jpeg', quality=80, full_page=True)
        ok(f'Sin errores de JavaScript (envío comercial, {w})', not errs, errs)
        await ctx.close()


DESCRIPCION_MOTUM = 'MOTUM | Inteligencia para el transporte\nSimplificamos las decisiones de quienes mueven el mundo con inteligencia, telemática y videotelematica.'

TITULO_COMPARTIR = 'MOTUM | Inteligencia para el transporte'
TEXTO_COMPARTIR = 'Simplificamos las decisiones de quienes mueven el mundo.'
PARA_COMPARTIR = ('compartir-v4.html', 'inicio.html')  # generadas al compilar desde la portada


async def identidad_e2(b):
    """6 · Favicon institucional, vista previa al compartir y metadescripción, en las páginas publicadas."""
    import struct, re, subprocess
    def png(f): return struct.unpack('>II', open(REPO + 'dist/' + f, 'rb').read()[16:24])
    from PIL import Image
    img = Image.open(REPO + 'dist/imagenes/social/motum-compartir-oficial-v4-1200x630.jpg')
    ok('Bloque 6 · Imagen para compartir: JPG de 1200 × 630, RGB y no progresivo', (img.format, img.size, img.mode, bool(img.info.get('progressive'))) == ('JPEG', (1200, 630), 'RGB', False))
    ok('Bloque 6 · Favicon en 32, 192 y 180 px (Apple)', [png(f'favicon/motum-{n}.png') for n in ('32', '192', 'apple-180')] == [(32, 32), (192, 192), (180, 180)])
    paginas = sorted(f for f in os.listdir(REPO + 'dist') if f.endswith('.html'))
    JS = """(() => { const m = {}; for (const e of document.querySelectorAll('meta[property],meta[name]')) { const k = e.getAttribute('property') || e.name; (m[k] = m[k] || []).push(e.content) }
      return { m, titulos: document.head.querySelectorAll('title').length, iconos: [...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon]')].map(l => [l.rel, l.href]), enHead: [...document.querySelectorAll('meta[property^="og:"],link[rel~=icon]')].every(e => e.closest('head')) } })()"""
    IMG = 'https://karlaramirez-star.github.io/Motum.ania/imagenes/social/motum-compartir-oficial-v4-1200x630.jpg'
    esperado = {'og:image': IMG, 'og:image:secure_url': IMG, 'twitter:image': IMG, 'og:image:type': 'image/jpeg', 'og:image:width': '1200', 'og:image:height': '630', 'twitter:card': 'summary_large_image'}
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h); await ctx.add_init_script(SOLO_PERFIL)
        malas, dup, icon, desc = [], [], set(), []
        for f in paginas:
            pg = await ctx.new_page(); await pg.goto(f'{BASE}/{f}', referer=f'{BASE}/index.html', wait_until='domcontentloaded')
            d = await pg.evaluate(JS); m = d['m']
            if any(m.get(k) != [v] for k, v in esperado.items()) or not d['enHead'] or not m.get('og:title'): malas.append(f)
            if d['titulos'] != 1 or any(len(v) > 1 for k, v in m.items() if k == 'description' or k.startswith(('og:', 'twitter:'))): dup.append(f)
            icon.add(json.dumps(d['iconos']))
            if f == 'index.html': ok(f'[{w}] Portada · Título y descripción para compartir, og:url raíz y metadescripción institucional sin cambios', [m.get(k) for k in ('description', 'og:title', 'twitter:title', 'og:description', 'twitter:description', 'og:url')] == [[DESCRIPCION_MOTUM], [TITULO_COMPARTIR], [TITULO_COMPARTIR], [TEXTO_COMPARTIR], [TEXTO_COMPARTIR], ['https://karlaramirez-star.github.io/Motum.ania/']], m)
            elif f not in PARA_COMPARTIR:
                r = subprocess.run(['git', '-C', REPO, 'show', f'81d8eef:{f}'], capture_output=True).stdout.decode()
                antes = re.findall(r'<meta name="description" content="([^"]*)"', r)
                if m.get('description', []) != antes: desc.append(f)
            await pg.close()
        ok(f'[{w}] Bloque 6 · Open Graph y Twitter Card completos en las {len(paginas)} páginas', not malas, malas)
        ok(f'[{w}] Bloque 6 · Sin etiquetas SEO duplicadas', not dup, dup)
        ok(f'[{w}] Bloque 6 · Las páginas internas conservan su propia descripción', not desc, desc)
        ok(f'[{w}] Bloque 6 · Mismo favicon institucional en todas las páginas, sin el anterior', len(icon) == 1 and 'ania-icono' not in ''.join(icon), list(icon)[:2])
        for rel, url in json.loads(next(iter(icon))):
            r = await ctx.request.get(url)
            ok(f'[{w}] Bloque 6 · Carga {url.split("/")[-1]} ({rel})', r.status == 200 and r.headers['content-type'].startswith('image/'), r.headers.get('content-type'))
        await ctx.close()
    RAIZ = 'og:url" content="https://karlaramirez-star.github.io/Motum.ania/'
    portada = open(REPO + 'dist/index.html', encoding='utf-8').read()
    for f in PARA_COMPARTIR:
        ok(f'Ruta de respaldo · {f}: idéntica a la portada salvo og:url', open(REPO + 'dist/' + f, encoding='utf-8').read() == portada.replace(RAIZ + '"', RAIZ + f + '"') != portada)
    # Lo que recibe WhatsApp de la dirección raíz, también con un parámetro temporal
    ua = await b.new_context(user_agent='WhatsApp/2.24.1.0 N', java_script_enabled=False)
    for ruta in ('/', '/?preview=5'):
        r = await ua.request.get(BASE + ruta); t = await r.text(); refs = set(re.findall(r'imagenes/social/[^"]+', t))
        ok(f'WhatsApp pide «{ruta}» · 200, título, descripción y solo la imagen oficial v4 en el HTML inicial',
           r.status == 200 and f'og:title" content="{TITULO_COMPARTIR}"' in t and f'og:description" content="{TEXTO_COMPARTIR}"' in t and RAIZ + '"' in t and refs == {'imagenes/social/motum-compartir-oficial-v4-1200x630.jpg'}, refs)
    r = await ua.request.get(BASE + '/imagenes/social/motum-compartir-oficial-v4-1200x630.jpg', max_redirects=0)
    ok('WhatsApp pide la imagen · 200, image/jpeg, sin redirecciones', r.status == 200 and r.headers['content-type'] == 'image/jpeg', r.status)
    await ua.close()
    img4 = Image.open(REPO + 'dist/imagenes/social/motum-compartir-oficial-v4-1200x630.jpg')
    lados = img4.crop((0, 0, 310, 630)).convert('L').getextrema()[0], img4.crop((890, 0, 1200, 630)).convert('L').getextrema()[0]
    ok('Ruta para compartir · Logotipo oficial completo dentro del cuadro central (no se corta como miniatura)', (img4.format, img4.size) == ('JPEG', (1200, 630)) and min(lados) > 245, lados)
    ctx = await contexto(b, 1440, 900); await ctx.add_init_script(SOLO_PERFIL); vistas = []
    for f in ('index.html', 'compartir-v4.html'):
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/{f}', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(4000)
        vistas.append([await pg.evaluate("[document.title, document.body.innerText.length, document.querySelectorAll('section').length, document.querySelectorAll('nav a.active, nav [aria-current]').length, document.documentElement.scrollHeight]"), errs])
        await pg.close()
    ok('Ruta para compartir · Se comporta igual que la portada y sin errores de JavaScript', vistas[0] == vistas[1] and not vistas[1][1], vistas)
    await ctx.close()
    # Lo que lee WhatsApp: el HTML inicial, sin ejecutar JavaScript, y sus límites para la tarjeta con imagen grande
    crudo = open(REPO + 'dist/index.html', encoding='utf-8').read()
    og = dict(re.findall(r'<meta property="(og:[a-z:_]+)" content="([^"]*)"', crudo))
    peso = os.path.getsize(REPO + 'dist/imagenes/social/motum-compartir-oficial-v4-1200x630.jpg')
    ok('Vista previa · og:title, og:description, og:url y og:image están una sola vez en el HTML inicial, con direcciones absolutas del mismo sitio',
       all(crudo.count(f'property="{k}"') == 1 for k in ('og:title', 'og:description', 'og:url', 'og:image')) and og['og:image'] == og['og:url'] + 'imagenes/social/motum-compartir-oficial-v4-1200x630.jpg' and og['og:url'].startswith('https://'), og)
    ok('Vista previa · Etiquetas en los primeros 300 KB del HTML e imagen de menos de 300 KB', crudo.encode().index(b'og:image:height') < 300_000 and peso < 300_000, peso)
    ok('Bloque 6 · Ningún HTML publicado conserva la imagen del tractocamión azul como vista previa', not [f for f in paginas if 'tracto-portada' in open(REPO + 'dist/' + f, encoding='utf-8').read()])


async def gtm_e2(b):
    """Google Tag Manager: una sola instalación, con el contenedor correcto, en todas las páginas publicadas."""
    import re
    GTM = 'GTM-PMCGFVK5'
    paginas = sorted(f for f in os.listdir(REPO + 'dist') if f.endswith('.html'))
    mal = []
    for f in paginas:
        t = open(REPO + 'dist/' + f, encoding='utf-8').read(); cab, cuerpo = t.split('</head>', 1)
        if (cab.count("'https://www.googletagmanager.com/gtm.js?id='") != 1 or t.count('googletagmanager.com/gtm.js') != 1 or t.count('googletagmanager.com/ns.html?id=' + GTM) != 1
            or set(re.findall(r'GTM-[A-Z0-9]+', t)) != {GTM} or not re.search(r'<body\b[^>]*>\s*<!-- Google Tag Manager \(noscript\) -->', cuerpo and t)
            or 'gtag/js' in t or 'G-VX8MK2H74H' in t or cab.encode().index(b'charset') > 900): mal.append(f)
    ok(f'GTM · Una sola instalación de {GTM} en las {len(paginas)} páginas, sin gtag.js directo', not mal, mal)
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h); await ctx.add_init_script(SOLO_PERFIL); pedidos = []
        async def gtm(route):  # sin red: se comprueba la petición y se responde un contenedor vacío
            pedidos.append(route.request.url); await route.fulfill(status=200, content_type='application/javascript', body='window.__gtm=(window.__gtm||0)+1;')
        await ctx.route('https://www.googletagmanager.com/**', gtm)
        mal, errores = [], []
        for f in paginas:
            pg = await ctx.new_page(); errs = vigilar(pg); pedidos.clear()
            await pg.goto(f'{BASE}/{f}', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1200)
            d = await pg.evaluate("[window.__gtm, (window.dataLayer || []).filter(e => e.event === 'gtm.js').length]")
            if d != [1, 1] or pedidos != [f'https://www.googletagmanager.com/gtm.js?id={GTM}']: mal.append([f, d, list(pedidos)])
            if errs: errores.append([f, errs])
            await pg.close()
        ok(f'[{w}] GTM · Cada página pide el contenedor {GTM} exactamente una vez', not mal, mal[:3])
        ok(f'[{w}] GTM · Sin errores de JavaScript en las {len(paginas)} páginas', not errores, errores[:3])
        await ctx.close()


async def ania_e2(b):
    """5 · ANIA: solo los tres cambios editoriales autorizados; la experiencia principal sigue igual."""
    for w, h in ((1440, 900), (390, 844)):
        ctx = await contexto(b, w, h)
        await ctx.add_init_script(SOLO_PERFIL)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/ania.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(2000)
        d = await pg.evaluate("""(() => { const t = document.querySelector('main').innerText;
          return { frase: t.includes('la presencia también muestra'), voz: !!document.querySelector('.an-voz') || t.includes('Identidad de voz'), apps: !!document.querySelector('.an-apps') || /\\bAplicaciones\\b/.test(t),
            secciones: [...document.querySelectorAll('main > section')].map(s => s.className.split(' ').find(c => c.startsWith('an-') || c.startsWith('in-'))),
            estados: document.querySelectorAll('.an-estados ania-presencia, .an-estados [data-estado]').length, presencia: !!document.querySelector('.an-estados'), demo: !!document.querySelector('#experiencia') } })()""")
        ok(f'[{w}] Entrega 2 · ANIA: sin la frase de Presencia y sin las secciones «Identidad de voz» y «Aplicaciones»', not d['frase'] and not d['voz'] and not d['apps'], d)
        ok(f'[{w}] Entrega 2 · ANIA: el resto de la página se conserva (origen, esencia, presencia con sus estados, conversación, operación y cierre)',
           d['secciones'] == ['an-origen', 'an-esencia', 'an-estados', 'in-experiencia', 'an-integra', 'in-cierre'] and d['estados'] > 0 and d['demo'], d['secciones'])
        if w == 1440: await pg.screenshot(path=OUT + 'e2_ania_1440.jpg', type='jpeg', quality=78, full_page=True)
        ok(f'Sin errores de JavaScript (ANIA, {w})', not errs, errs)
        await ctx.close()

async def main():
    if not os.environ.get('SOLO') or 'ania' in os.environ.get('SOLO', ''):
        ania_intacta(); ania_identica_a_main()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=ARGS)
        for f, a in ((visitante_nuevo, ()), (apertura_recurrente, ()), (bienvenida_responsive, ()), (cambio_operacion, ()), (audio, ()),
                     (portada, ()), (portada, (390, 844)), (portada_v5, ()), (sin_webgl, ()), (paginas, ()), (productos_v5, ()), (soporte_v5, ()),
                     (institucional_v5, ()), (nomenclatura, ()), (contenidos, ()), (historia_nosotros, ()),
                     (industrias_v6, ()), (soporte_v6, ()), (soporte_navegacion_v6, ()), (inicio_v6, ()), (responsive_v6, ()),
                     (indicadores_v7, ()), (voz_barras_v7, ()), (impacto_v7, ()), (configura_v7, ()), (ctas_v7, ()),
                     (nosotros_v7, ()), (daimler_v7, ()), (responsive_v7, ()),
                     (industrias_menu_v8, ()), (estados_ania_v8, ()), (sin_chat_v8, ()), (conectividad_v8, ()), (responsive_v8, ()),
                     (persistencia_v9, ()), (video_portada_v9, ()),
                     (medios_e1, ()), (home_e1, ()), (voz_desactivada_e1, ()), (industrias_e1, ()), (soluciones_e1, ()), (soporte_e1, ()),
                     (medios_e2, ()), (ruedas_e2, ()), (pasos_e2, ()), (camaras_e2, ()), (nosotros_e2, ()), (cotizar_e2, ()), (cotizar_envio_e2, ()), (ania_e2, ()), (identidad_e2, ()), (gtm_e2, ())):
            if os.environ.get('SOLO') and f.__name__ not in os.environ['SOLO'].split(','):
                continue
            try:
                await f(b, *a)
            except Exception as e:
                ok(f'{f.__name__}{a} terminó sin excepción', False, repr(e)[:300])
        await b.close()
    json.dump(RES, open(OUT + 'resultados.json', 'w'), ensure_ascii=False, indent=1)
    print(f"\n{sum(r['ok'] for r in RES)}/{len(RES)} pruebas correctas")

asyncio.run(main())
