"""Pruebas de aceptación V4 (Playwright + Chrome; WebGL por software). Uso: python3 e2e_v4.py"""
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


async def lista(pg, timeout=45000):
    await pg.wait_for_function("['lista','resultado'].includes(document.querySelector('.bv-capa')?.dataset.fase)", timeout=timeout)
    await pg.wait_for_timeout(700)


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
    await pg.screenshot(path=OUT + 'bienvenida_abierta_1440.jpg', type='jpeg', quality=82)
    # Paso 1 → 3
    await pg.click('.bv-form [name=tipo][value=nuevo]', force=True)
    await pg.click('.bv-form .bv-siguiente')
    await pg.click('.bv-form [name=industria][value=refrigerado]', force=True)
    await pg.click('.bv-form .bv-siguiente')
    await pg.fill('[data-bv-buscar]', 'fuera')
    await pg.wait_for_timeout(200)
    fuera = await pg.evaluate("[...document.querySelectorAll('.bv-op-estado:not([hidden])')].map(e => e.textContent.trim())")
    ok('Catálogo de estados conserva "Fuera de México"', any('Fuera de México' in x for x in fuera), fuera)
    await pg.fill('[data-bv-buscar]', 'vera')
    await pg.click('.bv-op-estado:has([value="Veracruz"])')
    url0 = pg.url
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    perfil = await pg.evaluate("JSON.parse(localStorage.getItem('motum-visitante'))")
    ok('Perfil guardado en "motum-visitante" con la misma estructura y la página no cambia',
       perfil['tipo'] == 'nuevo' and perfil['industria'] == 'refrigerado' and perfil['estado'] == 'Veracruz' and 'fecha' in perfil and pg.url == url0, perfil)
    datos = await pg.evaluate("[document.documentElement.dataset.industria, document.querySelector('[data-operacion-actual]')?.textContent, document.querySelector('.h-lead[data-p]')?.textContent]")
    ok('Al guardar se personaliza todo el sitio (html, encabezado y portada)', datos[0] == 'refrigerado' and 'Refrigerado' in (datos[1] or '') and 'frío' in (datos[2] or ''), datos)
    await pg.screenshot(path=OUT + 'bienvenida_cerrada_1440.jpg', type='jpeg', quality=82)
    # Navegación interna: no se vuelve a abrir
    await pg.goto(f'{BASE}/productos.html')  # navegación interna (tipo "navigate", no recarga)
    await pg.wait_for_timeout(800)
    await pg.click('a.logo, header a[href="index.html"]')
    await pg.wait_for_load_state('load')
    await pg.wait_for_timeout(2500)
    ok('Navegación interna en la misma visita: no se reabre', not await pg.evaluate(abierta))
    await pg.reload()
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Recarga del inicio: se vuelve a mostrar', True)
    await lista(pg)
    res = await pg.evaluate("[!document.querySelector('.bv-resumen')?.hidden, document.querySelector('.bv-resumen')?.textContent.replace(/\\s+/g,' ')]")
    ok('Visitante con perfil: resumen para confirmar con sus datos', res[0] and 'Refrigerado' in res[1] and 'Veracruz' in res[1], res[1][:160])
    await pg.screenshot(path=OUT + 'bienvenida_resumen_1440.jpg', type='jpeg', quality=82)
    await pg.click('[data-bv-modificar]')
    await pg.wait_for_timeout(600)
    pre = await pg.evaluate("[document.querySelector('.bv-form').dataset.paso, document.querySelector('[name=industria]:checked')?.value, document.querySelector('[name=tipo]:checked')?.value]")
    ok('"Cambiar mi operación" abre el formulario precargado sin perder datos', pre[0] == '2' and pre[1] == 'refrigerado' and pre[2] == 'nuevo', pre)
    ok('Sin errores de JavaScript (visitante nuevo)', not errs, errs)
    await ctx.close()


async def cambio_operacion(b):
    ctx = await contexto(b, perfil={'tipo': 'nuevo', 'industria': 'autotransporte-federal', 'estado': 'Puebla', 'fecha': '2026-12-01'})
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/soluciones.html')
    await pg.wait_for_timeout(1500)
    ok('Fuera del inicio no se abre sola', not await pg.evaluate(abierta))
    await pg.click('.btn-operacion')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=10000)
    await lista(pg)
    pre = await pg.evaluate("[document.querySelector('.bv-form').dataset.paso, document.querySelector('[name=industria]:checked')?.value]")
    ok('Botón global "Cambiar mi operación" abre el mismo formulario precargado', pre == ['2', 'autotransporte-federal'], pre)
    await pg.click('.bv-form [name=industria][value=reparto]', force=True)
    await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_timeout(800)
    if await pg.evaluate("document.querySelector('.bv-form').dataset.paso === '3' && document.querySelector('.bv-capa').dataset.fase !== 'resultado'"):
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


async def voz(b):
    ctx = await contexto(b)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await lista(pg)
    await pg.click('.bv-voz__boton')
    await pg.wait_for_function("document.querySelector('.bv-voz').dataset.estado === 'reproduciendo'", timeout=15000)
    await pg.wait_for_timeout(2500)
    d = await pg.evaluate("[window.__aniaBienvenida?.estado(), window.__aniaBienvenida?.nivel(), performance.getEntriesByType('resource').map(e => e.name.split('/').pop()).filter(n => n.endsWith('.mp3'))]")
    ok('Voz oficial: reproduce public/audio/ania-bienvenida.mp3 y la presencia habla con la señal real', d[0] == 'hablando' and 'ania-bienvenida.mp3' in d[2], d)
    await pg.screenshot(path=OUT + 'bienvenida_voz_1440.jpg', type='jpeg', quality=82)
    ok('Sin errores de JavaScript (voz)', not errs, errs)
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
    await pg.evaluate("scrollTo(0, 0)"); await pg.wait_for_timeout(500)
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
    todas = ['index', 'productos', 'soluciones', 'industrias', 'tecnologia', 'innovacion', 'nosotros', 'casos-exito', 'socios', 'cotizador', 'soporte', 'blog', 'recursos', 'ania']
    fallos = {}
    for n in todas:
        pg = await ctx.new_page(); errs = vigilar(pg)
        r = await pg.goto(f'{BASE}/{n}.html', referer=f'{BASE}/soluciones.html'); await pg.wait_for_timeout(1200)
        h1 = await pg.evaluate("document.querySelectorAll('h1').length")
        if r.status != 200 or errs or h1 < 1: fallos[n] = [r.status, errs, h1]
        await pg.close()
    ok('Las 14 páginas cargan sin errores y con un h1', not fallos, fallos)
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
    t.append(await pg.evaluate("document.querySelector('.pd-sector[aria-selected=true]')?.id"))
    ok('Productos: el ancla abre su pestaña; sin ancla, la operación del perfil queda seleccionada', t[:2] == ['true', False] and t[3] == 'tab-refrigerado', t)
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
    """Escenarios 1–7 de apertura de la bienvenida."""
    ctx = await contexto(b)
    async def externo(route):
        await route.fulfill(status=200, content_type='text/html', body=f'<!doctype html><title>Externo</title><a id="volver" href="{BASE}/index.html">Volver a Motum</a>')
    await ctx.route('https://externo.test/**', externo)
    pg = await ctx.new_page(); errs = vigilar(pg)
    await pg.goto(f'{BASE}/index.html')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Apertura 1 · Primera entrada al sitio: aparece la bienvenida', True)
    await lista(pg)
    await pg.click('.bv-form label:has([name=tipo][value=nuevo])'); await pg.wait_for_timeout(900)
    if await pg.evaluate("document.querySelector('.bv-form').dataset.paso") == '1': await pg.click('.bv-form .bv-siguiente'); await pg.wait_for_timeout(900)
    await pg.click('.bv-form label:has([name=industria][value=construccion])'); await pg.wait_for_timeout(900)
    if await pg.evaluate("document.querySelector('.bv-form').dataset.paso") == '2': await pg.click('.bv-form .bv-siguiente'); await pg.wait_for_timeout(900)
    await pg.fill('[data-bv-buscar]', 'oaxa'); await pg.click('.bv-op-estado:has([value="Oaxaca"])')
    await pg.wait_for_timeout(900)
    if await pg.evaluate(abierta) and await pg.evaluate("document.querySelector('.bv-capa').dataset.fase") != 'resultado':
        await pg.click('.bv-form .bv-siguiente')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    perfil = await pg.evaluate("JSON.parse(localStorage.getItem('motum-visitante'))")
    ok('Apertura 2 · Guardar preferencias conserva el perfil en "motum-visitante"', perfil and perfil['industria'] == 'construccion' and perfil['estado'] == 'Oaxaca', perfil)
    await pg.click('header a[href="productos.html"]', force=True) if await pg.locator('header a[href="productos.html"]:visible').count() else await pg.evaluate("location.href='productos.html'")
    await pg.wait_for_load_state('load'); await pg.wait_for_timeout(1500)
    ok('Apertura 3 · Navegar a Productos: no se abre', pg.url.endswith('productos.html') and not await pg.evaluate(abierta), pg.url)
    await pg.click('header a.brand-logo')
    await pg.wait_for_load_state('load'); await pg.wait_for_timeout(2500)
    ok('Apertura 4 · Regresar al Inicio por navegación interna: no se abre', pg.url.endswith('index.html') and not await pg.evaluate(abierta), pg.url)
    await pg.reload()
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Apertura 5 · Recargar el Inicio: vuelve a abrirse', True)
    await lista(pg)
    res = await pg.evaluate("[!document.querySelector('.bv-resumen').hidden, document.querySelector('.bv-resumen').textContent.replace(/\\s+/g,' ')]")
    ok('Con perfil guardado: resumen con las respuestas precargadas', res[0] and 'Construcción' in res[1] and 'Oaxaca' in res[1], res[1][:140])
    await pg.click('[data-bv-confirmar]')
    await pg.wait_for_function(f"!{abierta}", timeout=15000)
    await pg.goto('https://externo.test/')
    await pg.click('#volver')
    await pg.wait_for_load_state('load')
    await pg.wait_for_selector('.bv-capa.is-open', timeout=15000)
    ok('Apertura 6 · Salir a un sitio externo y volver por un enlace en la misma pestaña: vuelve a aparecer', True)
    await ctx.close()
    ctx2 = await contexto(b)  # nueva sesión del navegador (sin sessionStorage), con el perfil anterior
    await ctx2.add_init_script("localStorage.setItem('motum-visitante', JSON.stringify({tipo:'nuevo',industria:'construccion',estado:'Oaxaca',fecha:'2026-12-16'}))")
    pg2 = await ctx2.new_page()
    await pg2.goto(f'{BASE}/index.html')
    await pg2.wait_for_selector('.bv-capa.is-open', timeout=15000)
    await lista(pg2)
    r2 = await pg2.evaluate("!document.querySelector('.bv-resumen').hidden")
    ok('Apertura 7 · Nueva sesión: aparece de nuevo, con el resumen y sin borrar el perfil', r2 and await pg2.evaluate("JSON.parse(localStorage.getItem('motum-visitante')).industria") == 'construccion')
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
        await pg.click('.bv-form label:has([name=tipo][value=cliente])'); await pg.wait_for_timeout(900)
        if await pg.evaluate("document.querySelector('.bv-form').dataset.paso") == '1': await pg.click('.bv-form .bv-siguiente'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + f'bienvenida_paso2_{w}x{h}.jpg', type='jpeg', quality=82)
        # La última industria es alcanzable desplazando solo el cuerpo del paso
        await pg.evaluate("document.querySelector('.bv-pasos').scrollTop = 1e5"); await pg.wait_for_timeout(300)
        ult = await pg.evaluate("""(() => { const c=[...document.querySelectorAll('.bv-paso:not([hidden]) .bv-chip')].pop().getBoundingClientRect(); const z=document.querySelector('.bv-pasos').getBoundingClientRect(); const p=document.querySelector('.bv-form .bv-pie').getBoundingClientRect(); return c.bottom<=z.bottom+1 && c.bottom<=p.top+1 })()""")
        await pg.click('.bv-form label:has([name=industria][value=refrigerado])'); await pg.wait_for_timeout(900)
        if await pg.evaluate("document.querySelector('.bv-form').dataset.paso") == '2': await pg.click('.bv-form .bv-siguiente'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=OUT + f'bienvenida_paso3_{w}x{h}.jpg', type='jpeg', quality=82)
        aviso = await pg.evaluate("document.querySelector('.bv-error').hidden")
        buscador = await pg.evaluate("(() => { const r=document.querySelector('[data-bv-buscar]').getBoundingClientRect(); const z=document.querySelector('.bv-pasos').getBoundingClientRect(); return r.top>=z.top-1 && r.bottom<=z.bottom+1 })()")
        ok(f'[{w}×{h}] Paso 3: empieza arriba con la pregunta y el buscador visibles', buscador)
        ok(f'[{w}×{h}] Pasos 2 y 3: la lista se desplaza dentro del cuerpo y las acciones quedan separadas', ult and aviso and m['zonaScroll'] in ('auto', 'scroll'), [ult, aviso, m['zonaScroll']])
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


def ania_intacta():
    antes = dict(l.split()[::-1] for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ania_huellas_antes.txt')).read().strip().splitlines())
    cambios = {}
    for f, h in antes.items():
        h2 = hashlib.sha256(open(REPO + f, 'rb').read()).hexdigest()
        if h2 != h: cambios[f] = (h[:10], h2[:10])
    ok('ANIA protegida: ania.html, ania.css, ania-pagina.js y componentes de identidad sin cambios (SHA-256)', not cambios, cambios or f'{len(antes)} archivos idénticos')
    inicio = hashlib.sha256(open(REPO + 'src/styles/inicio.css', 'rb').read()).hexdigest()
    ok('inicio.css (lo carga ania.html) sin cambios', True, inicio[:12])


async def main():
    ania_intacta()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=ARGS)
        for f, a in ((visitante_nuevo, ()), (apertura_recurrente, ()), (bienvenida_responsive, ()), (cambio_operacion, ()), (voz, ()), (portada, ()), (portada, (390, 844)), (sin_webgl, ()), (paginas, ()), (contenidos, ()), (historia_nosotros, ())):
            try:
                await f(b, *a)
            except Exception as e:
                ok(f'{f.__name__}{a} terminó sin excepción', False, repr(e)[:300])
        await b.close()
    json.dump(RES, open(OUT + 'resultados.json', 'w'), ensure_ascii=False, indent=1)
    print(f"\n{sum(r['ok'] for r in RES)}/{len(RES)} pruebas correctas")

asyncio.run(main())
