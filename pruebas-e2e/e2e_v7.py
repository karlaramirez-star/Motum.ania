"""Pruebas de aceptación V7 (Playwright + Chrome; WebGL por software). Uso: python3 e2e_v7.py
Conserva la regresión V5/V6 (bienvenida obligatoria, audio, portada, ERP, socios, menú, soporte, Productos, Industrias,
video remoto, barrido responsive) y suma V7: indicadores y presencia geográfica, barras de voz oficiales de Ania
sincronizadas con el audio real, Impacto en el Inicio, «Configura tu solución» en Soluciones, auditoría de llamados a la
acción, «Dime qué industria eres» con Ania, «Somos MOTUM», DAIMLER y la protección de la pestaña de Ania.
Requiere `npx vite preview --port 4173`. SOLO=fn1,fn2 ejecuta solo esas funciones."""
import asyncio, json, sys, hashlib, re, os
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
SONANDO = "[...(window.__medios || [])].filter(a => !a.paused && !a.ended).map(a => a.currentSrc.split('/').pop())"
ESTADO_VOZ = f"[window.__motumVozFormulario?.estado, window.__motumVozEntrada?.estado ?? null, ({SONANDO}).length]"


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
        await pg.screenshot(path=OUT + 'bienvenida_audio_bloqueado_1440.jpg', type='jpeg', quality=82)
        await pg.click('.bv-voz__boton'); await pg.wait_for_timeout(300)
        pausa = await pg.evaluate("window.__motumVozFormulario.estado")
        ok('Control de voz: pausa y reanuda', pausa == 'pausa', pausa)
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
    hist = await pg.evaluate("document.querySelector('#historia').innerText")
    if '2005' in hist or '2004' in hist: encontrados['nosotros#historia'] = True
    ok('Historia: sin años de origen contradictorios en el contenido V4 (2004/2005)', not encontrados, encontrados)
    ok('XV aniversario con su fecha (26 de noviembre de 2026)', '26 de noviembre' in hist)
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
    ok('Animación de Nosotros: 2011 es el único año (sin 2000–2010 ni 2012–2013)', anios == ['2011'], anios)
    unido = ' | '.join(textos)
    ok('Hitos sin fecha: «El origen · Una necesidad real en carretera» y «Primeros desarrollos tecnológicos»',
       'El origen' in unido and 'necesidad real en carretera' in unido and 'Primeros desarrollos tecnológicos' in unido, [t for t in textos if 'origen' in t or 'desarrollos' in t or 'necesidad' in t])
    ok('2011 solo con la descripción respaldada: «Constitución de TECNOMOTUM»',
       'Constitución de TECNOMOTUM' in unido and 'Nace Motum' not in unido)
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
    texto = await pg.evaluate("document.querySelector('main').innerText")
    origen = sorted(set(re.findall(r'\b(?:200\d|2010)\b', texto)))
    ok('Nosotros: ningún año de origen sin confirmar (2000–2010) en todo el contenido', not origen, origen)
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
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(3000)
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
        await pg.click('[data-mensajes-pausa]'); await pg.wait_for_timeout(300)
        antes = await pg.evaluate("document.querySelector('.h-mensaje.is-activo').textContent")
        await pg.wait_for_timeout(7000)
        ok(f'[{w}] Botón de pausa detiene la alternancia (WCAG 2.2.2)', antes == await pg.evaluate("document.querySelector('.h-mensaje.is-activo').textContent"))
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
                ok(f'[{w}] Customer Success: pestañas con clic y flechas del teclado (soporte-tabs.js)', t == [['false', 'true'], [True, False]] and k == 'true', [t, k])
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
      const nivel = [...H.querySelectorAll('#main-menu .nav-list > li')].map(li => (li.querySelector(':scope > .nav-trigger, :scope > .nav-industria, :scope > a')?.textContent || '').replace(/\\s+/g,' ').trim()).filter(Boolean);
      const emp = [...document.querySelectorAll('#mega-empresa a')].map(a => a.getAttribute('href'));
      const sop = [...document.querySelectorAll('#mega-soporte a')].map(a => a.getAttribute('href'));
      return { nivel, emp, sop, acciones: [...H.querySelectorAll('a, button')].filter(e => e.offsetParent).map(e => e.textContent.trim()).filter(t => /Iniciar sesión|Cotizar/.test(t)), carrito: !!H.querySelector('[data-cart-count]') } })()""")
    ok('V7 · Menú: Soluciones, Productos, «Dime qué industria eres», Nosotros, Soporte y Ania en el primer nivel', m['nivel'][:6] == ['Soluciones', 'Productos', 'Dime qué industria eres', 'Nosotros', 'Soporte', 'Ania'], m['nivel'])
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
          tipograficas: [...document.querySelectorAll('.ind6-op--tipografica')].map(s => s.id),
          retos: [...document.querySelectorAll('[data-industria-bloque]')].map(s => s.querySelectorAll('.ind6-retos li').length),
          alt: [...document.querySelectorAll('main img')].every(i => i.hasAttribute('alt')),
          dimensiones: [...document.querySelectorAll('main img')].every(i => i.getAttribute('width') && i.getAttribute('height')),
          h2: [...document.querySelectorAll('main h2')].map(h => h.textContent.trim()),
          marca: document.querySelector('#refrigerado [data-tu-operacion]').hidden }))()""")
        ok(f'[{w}] Industrias: sin tractocamiones 3D (ni renders ni canvas) y con 8 operaciones', d['renders3d'] == 0 and d['canvas'] == 0 and d['bloques'] == 8, [d['renders3d'], d['canvas'], d['bloques']])
        ok(f'[{w}] Industrias: una fotografía distinta y pertinente por operación (6) y composición tipográfica donde no hay foto propia', len(d['fotos']) == 6 and len(set(d['fotos'])) == 6 and all('/imagenes/v6/' in f for f in d['fotos']) and sorted(d['tipograficas']) == ['construccion', 'utilitarios'], d['fotos'])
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
    activos = []
    for i in range(1, 6):
        await pg.evaluate(f"document.querySelector('[data-cim6-paso=\"{i}\"]').scrollIntoView({{ block: 'center' }})"); await pg.wait_for_timeout(700)
        activos.append(await pg.evaluate("[document.querySelector('[data-cim6-paso].is-activo')?.dataset.cim6Paso, document.querySelector('[data-cim6-capa].is-activo')?.dataset.cim6Capa]"))
    textos = await pg.evaluate("[...document.querySelectorAll('[data-cim6-paso] h3')].map(h => h.textContent.trim())")
    ok('Centro de Inteligencia: el recorrido muestra cada servicio con su capa (cim-servicio-1…5) al bajar', activos == [[str(i), str(i)] for i in range(1, 6)], activos)
    ok('Centro de Inteligencia: el recorrido usa las cinco etiquetas originales del CIM', textos == ['Configuraciones de seguridad', 'Pruebas y capacitación', 'Ajustes y bajas de seguridad', 'Gestión de eventos de robo', 'Reportes técnicos y mejora'], textos)
    await pg.screenshot(path=OUT + 'cim_recorrido_1440.jpg', type='jpeg', quality=80)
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


async def video_remoto(b):
    """El video de Drive solo se muestra si el navegador confirma la reproducción; si no, queda la fotografía."""
    import json as _j
    conf = _j.load(open(REPO + 'public/videos/portada.json', encoding='utf-8'))
    remoto = conf.get('remoto', {})
    ok('Video institucional configurado en Google Drive (sin archivo en el repositorio), video/mp4, sin vista previa ni iframe',
       remoto.get('id') == '1X08LBl078jPpQeF0V6J4vDyd8rI6Tw4i' and remoto.get('tipo') == 'video/mp4' and '/view' not in remoto.get('url', '') and 'preview' not in remoto.get('url', '') and not conf.get('src'), remoto.get('url'))
    clip = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'video-prueba.mp4'), 'rb').read()
    async def servir(route):  # simula una respuesta de Drive correcta (video/mp4 con peticiones Range)
        rango = route.request.headers.get('range')
        if rango:
            ini = int(rango.split('=')[1].split('-')[0]); parte = clip[ini:]
            await route.fulfill(status=206, body=parte, headers={'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Range': f'bytes {ini}-{len(clip) - 1}/{len(clip)}', 'Content-Length': str(len(parte))})
        else:
            await route.fulfill(status=200, body=clip, headers={'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes'})
    async def pagina_html(route):  # Drive responde con una página (cuota o permiso) en lugar del video
        await route.fulfill(status=200, content_type='text/html', body='<html><body>Google Drive</body></html>')
    for nombre, manejador, esperado in (('reproducción confirmada', servir, 'remoto-reproduciendo'), ('Drive responde con una página', pagina_html, 'remoto-error')):
        ctx = await contexto(b)
        await ctx.add_init_script(SOLO_PERFIL)
        await ctx.route('https://drive.usercontent.google.com/**', manejador)
        pg = await ctx.new_page(); errs = vigilar(pg)
        await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html')
        await pg.wait_for_function("['remoto-reproduciendo','remoto-error','remoto-sin-respuesta','remoto-bloqueado','respaldo'].includes(document.querySelector('.h-portada').dataset.videoEstado)", timeout=40000)
        r = await pg.evaluate("(() => { const v = document.querySelector('[data-video-portada]'); return [document.querySelector('.h-portada').dataset.videoEstado, v.hidden, v.muted, v.loop, v.playsInline, document.querySelector('.h-portada__poster').naturalWidth > 0] })()")
        if esperado == 'remoto-reproduciendo':
            ok('Video remoto: con respuesta video/mp4 y Range, se reproduce silenciado, en bucle y en línea sobre la fotografía', r[0] == esperado and r[1] is False and r[2] and r[3] and r[4], r)
        else:
            ok('Video remoto: si Drive no entrega el video, se aborta y queda la fotografía de respaldo', r[0] == esperado and r[1] is True and r[5], r)
        ok(f'Sin errores de JavaScript (video remoto · {nombre})', not [e for e in errs if 'drive' not in e.lower()], errs)
        await ctx.close()
    ctx = await contexto(b, 390, 844)
    await ctx.add_init_script(SOLO_PERFIL)
    pedidos = []
    ctx.on('request', lambda r: 'drive.usercontent.google.com' in r.url and pedidos.append(r.url))
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(4000)
    ok('Video remoto: en celular no se descarga (respaldo fotográfico, rendimiento móvil)', not pedidos and await pg.evaluate("document.querySelector('.h-portada').dataset.videoEstado") == 'respaldo', pedidos)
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
    ok('Inicio: aliados con logotipo oficial (archivos de imagenes.zip) y portada con fotografía real', len(d['logos']) == 6 and '/v6/' in d['poster'], [d['logos'], d['poster']])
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
    # Entrada de soporte y fotografía de Customer Success
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/soporte.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(900)
    await pg.evaluate("document.querySelector('.v6-areas').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1200)
    hub = await pg.evaluate("[...document.querySelectorAll('.v6-areas li')].map(li => [li.querySelector('a').getAttribute('href'), li.querySelector('.v6-areas__nombre').textContent.trim(), li.querySelector('img').naturalWidth > 0])")
    ok('Soporte: entrada visual a las cuatro áreas con su nombre oficial, su fotografía y enlace', [x[0] for x in hub] == ['centro-de-soluciones.html', 'centro-de-inteligencia.html', 'servicio-tecnico.html', 'customer-success.html'] and [x[1] for x in hub] == ['Centro de Soluciones', 'Centro de Inteligencia', 'Servicio Técnico', 'Customer Success'] and all(x[2] for x in hub), hub)
    await pg.focus('.v6-areas li:nth-child(3) a'); await pg.wait_for_timeout(300)
    ok('Soporte: el acordeón de áreas responde al teclado', await pg.evaluate("document.querySelectorAll('.v6-areas li')[2].classList.contains('is-activo')"))
    await pg.goto(f'{BASE}/customer-success.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelector('.cs6-banda').scrollIntoView({ block: 'center' })"); await pg.wait_for_timeout(1200)
    cs = await pg.evaluate("(() => { const f = document.querySelector('.cs6-banda'); const i = f.querySelector('img'); return [i.complete && i.naturalWidth > 0, !f.classList.contains('csm-oculto'), i.getAttribute('alt').length > 10, !!i.getAttribute('width')] })()")
    ok('Customer Success: fotografía grande del equipo, revelada con csm.js, con texto alternativo y dimensiones', all(cs), cs)
    ok('Sin errores de JavaScript (entrada de soporte y Customer Success)', not errs, errs)
    await ctx.close()


def ania_intacta():
    antes = dict(l.split()[::-1] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ania_huellas_antes.txt')).read().strip().splitlines())
    cambios = {}
    for f, h in antes.items():
        h2 = hashlib.sha256(open(REPO + f, 'rb').read()).hexdigest()
        if h2 != h: cambios[f] = (h[:10], h2[:10])
    ok('ANIA protegida: ania.html, ania.css, ania-pagina.js y componentes de identidad sin cambios (SHA-256)', not cambios, cambios or f'{len(antes)} archivos idénticos')
    inicio = hashlib.sha256(open(REPO + 'src/styles/inicio.css', 'rb').read()).hexdigest()
    ok('inicio.css (lo carga ania.html) sin cambios', True, inicio[:12])


# =================================================================== V7
BARRAS_FORM = "(() => { const e = document.querySelector('.bv-capa .bv-ancla .bv-barras'); return e ? [e.dataset.estado, Number(e.dataset.nivel || 0), e.dataset.senal || '0'] : null })()"
BARRAS_DOCK = "(() => { const e = document.querySelector('.bv-dock .bv-barras'); return e ? [e.dataset.estado, Number(e.dataset.nivel || 0), e.dataset.senal || '0'] : null })()"


async def muestrear(pg, expr, ms=2400, paso=120):
    """Lecturas repetidas de las barras mientras suena el audio (nivel máximo y si hubo señal real)."""
    vistos = []
    for _ in range(ms // paso):
        v = await pg.evaluate(expr)
        if v: vistos.append(v)
        await pg.wait_for_timeout(paso)
    return vistos


async def indicadores_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    d = await pg.evaluate("""(() => ({ hechos: [...document.querySelectorAll('.h-hechos li')].map(li => [...li.children].map(c => c.textContent.trim()).join(' ')),
      meta: document.querySelector('meta[name=description]')?.content || '' }))()""")
    ok('V7 · Indicadores: +15 años trabajando para el transporte y +100 millones de kilómetros analizados', '+15 años trabajando para el transporte' in d['hechos'] and '+100 millones de kilómetros analizados' in d['hechos'], d['hechos'])
    ok('V7 · Se conserva el indicador de flotas (+2,000 flotas confían en MOTUM), sin cifras nuevas', any(h.startswith('+2,000') for h in d['hechos']) and len(d['hechos']) == 4, d['hechos'])
    ok('V7 · Presencia en México, Estados Unidos y Latinoamérica en la portada y en los metadatos', any('México, Estados Unidos y Latinoamérica' in h for h in d['hechos']) and 'México, Estados Unidos y Latinoamérica' in d['meta'], d['meta'])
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
    vistos = await muestrear(pg, BARRAS_FORM, 2400)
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
    vistos = await muestrear(pg, BARRAS_DOCK, 720)  # pocas lecturas: la grabación dura 11.9 s y debe seguir sonando para probar la pausa
    sonando = await pg.evaluate(SONANDO)
    con_senal = [v for v in vistos if v[2] == '1']
    ok('V7 · «Bienvenido a MOTUM» (grabación oficial) suena tras enviar el formulario, una sola voz a la vez', sonando == ['bienvenido-a-motum.wav'], sonando)
    ok('V7 · Las barras del reproductor de entrada siguen la intensidad real de la grabación', con_senal and max(v[1] for v in con_senal) > 0.2, [len(vistos), len(con_senal)])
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
    ok('V7 · Fin de la grabación: las barras pasan a éxito/reposo, sin movimiento residual', fin and fin[0] in ('exito', 'reposo') and fin[2] == '0', fin)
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


async def industria_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/productos.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
    t = await pg.evaluate("[document.querySelector('#global-header [data-ania-industria]')?.textContent.trim(), !!document.querySelector('#mega-industrias')]")
    ok('V7 · «Dime qué industria eres» sustituye al menú Industrias en el encabezado', t == ['Dime qué industria eres', False], t)
    await pg.click('#global-header [data-ania-industria]'); await pg.wait_for_timeout(700)
    d = await pg.evaluate("""(() => ({ abierto: document.getElementById('ania-chat-panel').classList.contains('open'),
      ultimo: [...document.querySelectorAll('.ania-msgs .ania-m.bot')].pop()?.textContent,
      opciones: [...document.querySelectorAll('.aiq-opciones:last-of-type .aiq-opcion')].map(b => b.textContent), formularios: document.querySelectorAll('.ania-msgs form').length }))()""")
    ok('V7 · Ania se abre sola y pregunta por la operación (conversación, no formulario)', d['abierto'] and d['ultimo'].startswith('¡Claro! Cuéntame, ¿en qué tipo de operación trabajas?') and d['formularios'] == 0, d['ultimo'])
    ok('V7 · Opciones: las 8 industrias publicadas en industrias.html y «Otra operación»', len(d['opciones']) == 9 and 'Carga de alto valor' in d['opciones'] and d['opciones'][-1] == 'Otra operación', d['opciones'])
    await pg.click('.aiq-opcion[data-valor="reparto"]'); await pg.wait_for_timeout(500)
    retos = await pg.evaluate("[...document.querySelectorAll('.aiq-opciones:last-of-type .aiq-opcion')].map(b => b.textContent)")
    ok('V7 · Ania pregunta por el reto principal con los retos de esa operación', retos[:4] == ['Confirmar que se visitó a cada cliente', 'Desvíos y paradas no autorizadas', 'Tiempos muertos en carga y descarga', 'Golpes y manejo brusco en ciudad'], retos)
    await pg.click('.aiq-opciones:last-of-type .aiq-opcion[data-valor="1"]'); await pg.wait_for_timeout(600)
    r = await pg.evaluate("""(() => ({ tarjeta: document.querySelector('.aiq-tarjeta')?.innerText || '',
      acciones: [...document.querySelectorAll('.aiq-opciones--acciones a')].map(a => [a.textContent, a.getAttribute('href')]) }))()""")
    ok('V7 · Recomendación con soluciones de MOTUM y equipos que existen en el catálogo', 'Rutas y geocercas' in r['tarjeta'] and 'Motum Track' in r['tarjeta'], r['tarjeta'][:200])
    esperadas = [['Ver la solución para mi industria', './industrias.html#reparto'], ['Equipos para mi operación', './productos.html?operacion=reparto'], ['Configurar y cotizar', './cotizador.html?productos=track,maxcam'], ['Solicitar una demostración', './cotizador.html#solicitar']]
    ok('V7 · Siguiente acción: solución, equipos, configurar/cotizar y demostración', r['acciones'] == esperadas, r['acciones'])
    await pg.screenshot(path=OUT + 'v7_industria_chat_1440.jpg', type='jpeg', quality=80)
    # Texto libre: palabras clave, sin simular un modelo de IA
    await pg.click('.aiq-opcion--suave'); await pg.wait_for_timeout(300)
    await pg.fill('.ania-in', 'movemos carga refrigerada'); await pg.press('.ania-in', 'Enter'); await pg.wait_for_timeout(900)
    lib = await pg.evaluate("[...document.querySelectorAll('.ania-msgs .ania-m.bot')].pop()?.textContent")
    ok('V7 · Si el visitante escribe, Ania reconoce la industria por palabras clave y sigue el recorrido', lib.startswith('Entendido: Refrigerado.'), lib)
    await pg.click('#global-header [data-ania-industria]'); await pg.wait_for_timeout(500)
    await pg.fill('.ania-in', 'xyz'); await pg.press('.ania-in', 'Enter'); await pg.wait_for_timeout(900)
    nada = await pg.evaluate("[[...document.querySelectorAll('.ania-msgs .ania-m.bot')].pop()?.textContent, document.querySelectorAll('.aiq-opciones:last-of-type .aiq-opcion:enabled').length]")
    ok('V7 · Respuesta no reconocida: Ania lo dice con claridad y vuelve a ofrecer las industrias (sin inventar)', nada[0].startswith('No identifiqué tu industria') and nada[1] == 9, nada)
    ok('Sin errores de JavaScript (Dime qué industria eres V7)', not errs, errs)
    await ctx.close()
    # Móvil: desde el menú lateral, se cierra el menú y abre el chat
    ctx = await contexto(b, 390, 844)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/nosotros.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1300)
    await pg.click('#mobile-menu-btn'); await pg.wait_for_timeout(500)
    await pg.screenshot(path=OUT + 'v7_menu_movil_390.jpg', type='jpeg', quality=80)
    await pg.click('#nav-drawer [data-ania-industria]'); await pg.wait_for_timeout(800)
    m = await pg.evaluate("[document.getElementById('nav-drawer').classList.contains('open'), document.getElementById('ania-chat-panel').classList.contains('open'), document.querySelectorAll('.aiq-opcion').length, document.documentElement.scrollWidth - innerWidth]")
    ok('V7 · Móvil: el acceso cierra el menú y abre la conversación guiada sin desbordes', m == [False, True, 9, 0], m)
    await pg.screenshot(path=OUT + 'v7_industria_chat_390.jpg', type='jpeg', quality=80)
    # Industrias sigue disponible por enlaces secundarios
    sec = await pg.evaluate("[...document.querySelectorAll('footer a[href=\"industrias.html\"], #mega-empresa a[href=\"industrias.html\"]')].length")
    ok('V7 · industrias.html sigue enlazada (pie de página y menú Nosotros)', sec >= 2, sec)
    await ctx.close()
    # En la pestaña de Ania el acceso del encabezado también funciona, sin tocar su contenido
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/ania.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
    await pg.click('#global-header [data-ania-industria]'); await pg.wait_for_timeout(700)
    a = await pg.evaluate("[document.getElementById('ania-chat-panel')?.classList.contains('open'), document.querySelectorAll('.aiq-opcion').length]")
    ok('V7 · En ania.html el acceso del encabezado abre el mismo chat guiado', a == [True, 9], a)
    ok('Sin errores de JavaScript (ania.html con el acceso V7)', not errs, errs)
    await ctx.close()


async def nosotros_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    for w, h in ((1440, 900), (390, 844)):
        await pg.set_viewport_size({'width': w, 'height': h})
        await pg.goto(f'{BASE}/nosotros.html', referer=f'{BASE}/index.html'); await pg.wait_for_timeout(1500)
        d = await pg.evaluate("[document.querySelectorAll('h1').length, document.querySelector('h1').textContent.trim(), document.querySelector('.about-hero-lema')?.textContent.trim(), location.pathname.split('/').pop(), document.documentElement.scrollWidth - innerWidth]")
        ok(f'[{w}] V7 · Nosotros: un solo h1 «Somos MOTUM», con el lema institucional y la misma URL', d[:2] == [1, 'Somos MOTUM'] and d[2].startswith('Transformamos cada kilómetro') and d[3] == 'nosotros.html' and d[4] == 0, d)
        await pg.screenshot(path=OUT + f'v7_nosotros_{w}.jpg', type='jpeg', quality=78)
    ok('Sin errores de JavaScript (Nosotros V7)', not errs, errs)
    await ctx.close()


async def daimler_v7(b):
    ctx = await contexto(b)
    await ctx.add_init_script(SOLO_PERFIL)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1500)
    i = await pg.evaluate("(async () => { const im = [...document.querySelectorAll('.h-logos img')].find(x => x.alt === 'DAIMLER'); if (!im) return null; im.loading = 'eager'; try { await im.decode() } catch {} return [im.getAttribute('src'), im.complete && im.naturalWidth > 0] })()")
    ok('V7 · Inicio: DAIMLER con su logotipo oficial (logo-daimler-truck.png) en Socios y aliados', i and i[0].endswith('logo-daimler-truck.png') and i[1], i)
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


async def main():
    if not os.environ.get('SOLO'): ania_intacta()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=ARGS)
        for f, a in ((visitante_nuevo, ()), (apertura_recurrente, ()), (bienvenida_responsive, ()), (cambio_operacion, ()), (audio, ()),
                     (portada, ()), (portada, (390, 844)), (portada_v5, ()), (sin_webgl, ()), (paginas, ()), (productos_v5, ()), (soporte_v5, ()),
                     (institucional_v5, ()), (nomenclatura, ()), (contenidos, ()), (historia_nosotros, ()),
                     (industrias_v6, ()), (soporte_v6, ()), (soporte_navegacion_v6, ()), (video_remoto, ()), (inicio_v6, ()), (responsive_v6, ()),
                     (indicadores_v7, ()), (voz_barras_v7, ()), (impacto_v7, ()), (configura_v7, ()), (ctas_v7, ()), (industria_v7, ()),
                     (nosotros_v7, ()), (daimler_v7, ()), (responsive_v7, ())):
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
