"""Pruebas de extremo a extremo del Configurador 3D (Playwright + Chrome con WebGL por software).
Entrega 2: cada prueba entra por la solicitud de propuesta (etapa 1) y continúa a la configuración (etapa 2)."""
import os, asyncio, json, math, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
OUT = os.environ.get('MOTUM_EVIDENCIA', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'evidencia')) + '/'
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
RES = []


def ok(nombre, cond, detalle=''):
    RES.append({'prueba': nombre, 'ok': bool(cond), 'detalle': detalle})
    print(('✔' if cond else '✘'), nombre, detalle)


async def estado(pg):
    return await pg.evaluate("""(()=>{const V=window.__visorMotum; if(!V) return null;
      const c=V.camera.position, t=V.controls.target;
      const g={}; V.grupos.forEach((v,k)=>g[k]={disp:v.dispositivos.visible, capa:v.capa.visible, cable:v.cableado.visible});
      return {cam:[c.x,c.y,c.z], tgt:[t.x,t.y,t.z], modo:V.modo, comparar:V.comparar, activos:[...V.activos], grupos:g,
        fantasma: V.mallasCamion.filter(m=>m.material===V.fantasma).length, auto: V.controls.autoRotate};})()""")


# V5: misma sesión y llegada interna (referer del propio sitio) para que la bienvenida obligatoria
# no cubra el cotizador; la apertura de la bienvenida se prueba en e2e_v5.py.
async def nuevo_contexto(b, **kw):
    ctx = await b.new_context(**kw)
    await ctx.add_init_script("sessionStorage.setItem('motum-bienvenida-vista','1')")
    return ctx


async def a_configurar(pg):
    """Entrega 2: el cotizador empieza por la solicitud de propuesta. Completa los datos de la empresa y continúa a
    «Configura tu unidad» (etapa 2), como lo haría el visitante."""
    await pg.wait_for_selector('#cfg-form')
    for nombre, valor in (('nombre', 'Prueba · Transportes Demo'), ('correo', 'prueba@demo.com'), ('unidades', '12')):
        campo = pg.locator(f'#cfg-form [name="{nombre}"]')
        if not await campo.input_value(): await campo.fill(valor)
    await pg.click('text=Continuar a configurar tu unidad')
    await pg.wait_for_selector('#sol-tab-cotizador', state='visible')


async def esperar_listo(pg):
    await pg.wait_for_selector('#configurador-3d-viewport.is-listo', timeout=120000)
    await pg.wait_for_timeout(1200)


async def escritorio(b):
    ctx = await nuevo_contexto(b, viewport={'width': 1440, 'height': 900})
    pg = await ctx.new_page()
    errores, fallidos = [], []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.on('response', lambda r: r.status >= 400 and fallidos.append(f'{r.status} {r.url}'))
    t0 = asyncio.get_event_loop().time()
    await pg.goto(f'{BASE}/cotizador.html?debug3d', referer=f'{BASE}/productos.html')
    await a_configurar(pg)
    await esperar_listo(pg)
    ok('Modelo GLB cargado y escena lista', True, f'{asyncio.get_event_loop().time() - t0:.1f} s (WebGL por software)')
    info = await pg.evaluate("(()=>{const V=window.__visorMotum; let tri=0; V.modelo.traverse(o=>{if(o.isMesh){const n=o.geometry.index?o.geometry.index.count/3:o.geometry.attributes.position.count/3; tri+= n*(o.isInstancedMesh?o.count:1);}}); const s=V.tamano; return {mallas:V.mallasCamion.length, tri:Math.round(tri), largo:s.x.toFixed(2), alto:s.y.toFixed(2), ancho:s.z.toFixed(2), provisional:V.manifiesto.provisional};})()")
    ok('Geometría real (no primitivas)', info['tri'] > 200000, json.dumps(info))
    ok('Aviso de modelo provisional visible', await pg.is_visible('#cfg-badge-provisional'))
    await pg.screenshot(path=OUT + '01_escritorio_inicio.png')

    s0 = await estado(pg)
    canvas = pg.locator('canvas.cfg-canvas')
    box = await canvas.bounding_box()
    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    # Rotación
    await pg.mouse.move(cx, cy); await pg.mouse.down(); await pg.mouse.move(cx + 260, cy + 30, steps=12); await pg.mouse.up()
    await pg.wait_for_timeout(700)
    s1 = await estado(pg)
    ang0 = math.atan2(s0['cam'][2] - s0['tgt'][2], s0['cam'][0] - s0['tgt'][0]); ang1 = math.atan2(s1['cam'][2] - s1['tgt'][2], s1['cam'][0] - s1['tgt'][0])
    ok('Rotación 360° con arrastre del mouse', abs(ang1 - ang0) > 0.3, f'giro {math.degrees(ang1 - ang0):.0f}°')
    # Zoom
    d1 = math.dist(s1['cam'], s1['tgt'])
    await pg.mouse.move(cx, cy); await pg.mouse.wheel(0, -900); await pg.wait_for_timeout(900)
    s2 = await estado(pg); d2 = math.dist(s2['cam'], s2['tgt'])
    ok('Zoom con rueda del mouse', d2 < d1 * 0.9, f'distancia {d1:.1f} → {d2:.1f} m')
    # Desplazamiento
    await pg.mouse.move(cx, cy); await pg.mouse.down(button='right'); await pg.mouse.move(cx - 150, cy + 60, steps=10); await pg.mouse.up(button='right')
    await pg.wait_for_timeout(700)
    s3 = await estado(pg)
    ok('Desplazamiento (pan) con clic derecho', math.dist(s3['tgt'], s2['tgt']) > 0.2, f'objetivo movido {math.dist(s3["tgt"], s2["tgt"]):.2f} m')
    # Vistas y regreso
    for v in ['frontal', 'lateral', 'trasera', 'tres-cuartos']:
        await pg.click(f'.cfg-views button[data-vista="{v}"]'); await pg.wait_for_timeout(1400)
        await canvas.screenshot(path=OUT + f'02_vista_{v}.png')
    await pg.click('.cfg-views button[data-vista="inicio"]'); await pg.wait_for_timeout(1400)
    s4 = await estado(pg)
    ok('Botón de vista original restaura la cámara', math.dist(s4['cam'], s0['cam']) < 0.5, f'diferencia {math.dist(s4["cam"], s0["cam"]):.2f} m')

    # Cinco soluciones
    for pid in ['track', 'telematics', 'hibrido', 'maxcam', 'backup']:
        card = pg.locator(f'.product-toggle-card[data-prod="{pid}"]')
        if 'selected' not in (await card.get_attribute('class')):
            await card.click(); await pg.wait_for_timeout(900)
        else:
            await card.locator('.cfg-more').click(); await pg.wait_for_timeout(500)
        st = await estado(pg)
        hs = await pg.evaluate(f"[...document.querySelectorAll('.cfg-hotspot')].filter(h=>!h.hidden).map(h=>h.dataset.dispositivo)")
        titulo = await pg.text_content('#cfg-ficha-titulo')
        ok(f'Activar {pid}: dispositivo visible, punto interactivo y ficha', st['grupos'][pid]['disp'] and pid in st['activos'] and any(h.startswith(pid) for h in hs) and await pg.is_visible('#cfg-ficha'), f'ficha: {titulo}')
    await pg.click('.cfg-views button[data-vista="tres-cuartos"]'); await pg.wait_for_timeout(1400)
    await pg.screenshot(path=OUT + '03_cinco_soluciones_exterior.png')
    # Ver en la unidad
    await pg.click('#cfg-ficha-ver'); await pg.wait_for_timeout(1500)
    await canvas.screenshot(path=OUT + '04_enfoque_dispositivo.png')
    # Desactivar y reactivar uno
    await pg.locator('.product-toggle-card[data-prod="hibrido"]').click(); await pg.wait_for_timeout(600)
    st = await estado(pg)
    hid = await pg.evaluate("document.querySelector('.cfg-hotspot[data-dispositivo=\"hibrido_antena\"]').hidden")
    ok('Desactivar Híbrido oculta antena y punto', not st['grupos']['hibrido']['disp'] and hid)
    await pg.locator('.product-toggle-card[data-prod="hibrido"]').click(); await pg.wait_for_timeout(800)
    # Click en hotspot
    await pg.click('.cfg-views button[data-vista="tres-cuartos"]'); await pg.wait_for_timeout(1400)
    await pg.locator('.cfg-hotspot[data-dispositivo="maxcam_camara"]').click(force=True); await pg.wait_for_timeout(300)
    ok('Clic en punto interactivo abre su ficha', 'Cámara' in (await pg.text_content('#cfg-ficha-titulo')))

    # Modos
    await pg.click('#cfg-modos button[data-modo="tecnico"]'); await pg.wait_for_timeout(1800)
    st = await estado(pg)
    ok('Modo técnico: carrocería translúcida y cableado', st['modo'] == 'tecnico' and st['fantasma'] > 20 and st['grupos']['telematics']['cable'], f"{st['fantasma']} mallas en fantasma")
    await pg.screenshot(path=OUT + '05_modo_tecnico.png')
    await pg.click('#cfg-modos button[data-modo="proteccion"]'); await pg.wait_for_timeout(1500)
    st = await estado(pg)
    capas = [k for k, v in st['grupos'].items() if v['capa']]
    ley = await pg.evaluate("[...document.querySelectorAll('#cfg-legend-list li')].map(l=>l.textContent)")
    ok('Modo protección: capas y leyenda', st['modo'] == 'proteccion' and len(capas) == 5 and len(ley) == 5 and st['fantasma'] == 0, f'capas {capas}')
    await pg.click('.cfg-views button[data-vista="tres-cuartos"]'); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=OUT + '06_modo_proteccion.png')
    await pg.click('#cfg-modos button[data-modo="exterior"]'); await pg.wait_for_timeout(800)

    # Comparación
    await pg.click('#cfg-compare-btn'); await pg.wait_for_timeout(600)
    div = await pg.locator('#cfg-compare-divider').bounding_box()
    await pg.mouse.move(div['x'] + div['width'] / 2, div['y'] + div['height'] / 2); await pg.mouse.down(); await pg.mouse.move(box['x'] + box['width'] * 0.62, div['y'] + div['height'] / 2, steps=8); await pg.mouse.up()
    await pg.wait_for_timeout(500)
    st = await estado(pg)
    divv = await pg.evaluate('window.__visorMotum.division')
    ok('Comparación sin / con equipo (división deslizable)', st['comparar'] and 0.55 < divv < 0.7, f'división {divv:.2f}')
    await pg.click('.cfg-views button[data-vista="frontal"]'); await pg.wait_for_timeout(1400)
    await pg.screenshot(path=OUT + '07_comparacion.png')
    await pg.click('#cfg-compare-btn'); await pg.wait_for_timeout(300)

    # Resumen comercial y conservación
    await pg.locator('.product-toggle-card[data-prod="telematics"]').click(); await pg.wait_for_timeout(300)
    chips = await pg.evaluate("[...document.querySelectorAll('#truck-3d-layers .cfg-chip')].map(c=>c.textContent)")
    await pg.click('text=Cotizar esta configuración'); await pg.wait_for_timeout(500)
    resumen = await pg.text_content('#sales-summary-box')
    valor = await pg.input_value('#cfg-form-config')
    ok('Resumen comercial conserva la selección', await pg.is_visible('#sol-tab-comercial') and 'Telematics' not in resumen and 'MaxCam' in resumen and valor == 'track,hibrido,maxcam,backup', f'chips {chips}; formulario={valor}')
    await pg.screenshot(path=OUT + '08_resumen_comercial.png', full_page=False)
    url = pg.url
    # Recarga de la misma URL con referer interno: sin él, la bienvenida obligatoria se abre encima (comportamiento previo)
    await pg.goto(url, referer=f'{BASE}/productos.html'); await a_configurar(pg); await esperar_listo(pg)
    sel = await pg.evaluate("[...document.querySelectorAll('.product-toggle-card.selected')].map(c=>c.dataset.prod)")
    ok('Selección conservada al recargar (URL + sesión)', sel == ['track', 'hibrido', 'maxcam', 'backup'], f'{url.split("?")[1]} → {sel}')
    ok('Sin errores de JavaScript', not errores, '; '.join(errores[:3]))
    ok('Sin recursos fallidos del sitio', not [f for f in fallidos if 'localhost' in f], '; '.join(fallidos[:4]))

    # Liberación de recursos
    lib = await pg.evaluate("(()=>{const V=window.__visorMotum; window.dispatchEvent(new PageTransitionEvent('pagehide')); return {destruido:V.destruido, canvas:!!document.querySelector('canvas.cfg-canvas'), info:V.renderer.info.memory};})()")
    ok('Liberación de memoria al salir de la página', lib['destruido'] and not lib['canvas'], json.dumps(lib['info']))
    await ctx.close()


async def enlace_legado(b):
    ctx = await nuevo_contexto(b, viewport={'width': 1280, 'height': 800})
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/cotizador.html?producto=maxcam&volver=productos.html&desde=Productos', referer=f'{BASE}/productos.html')
    await a_configurar(pg)
    await pg.wait_for_selector('.product-toggle-card[data-prod="maxcam"].selected')
    destacada = await pg.locator('.product-toggle-card[data-prod="maxcam"]').get_attribute('class')
    ok('Enlaces existentes ?producto= siguen funcionando', 'is-destacada' in destacada and 'volver=' in pg.url)
    await ctx.close()


async def movil(b):
    ctx = await nuevo_contexto(b, viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/cotizador.html?debug3d&productos=track,maxcam,hibrido', referer=f'{BASE}/productos.html')
    await a_configurar(pg)
    await esperar_listo(pg)
    await pg.screenshot(path=OUT + '09_movil_inicio.png')
    stage = await pg.locator('#configurador-3d-viewport').bounding_box()
    ok('Móvil: escenario amplio', stage['height'] >= 430 and stage['width'] >= 360, f"{stage['width']:.0f}×{stage['height']:.0f}px")
    s0 = await estado(pg)
    # gesto táctil de arrastre mediante eventos de puntero
    cx, cy = stage['x'] + stage['width'] / 2, stage['y'] + stage['height'] / 2
    cdp = await ctx.new_cdp_session(pg)
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx, 'y': cy}]})
    for i in range(1, 11):
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx + i * 18, 'y': cy}]})
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await pg.wait_for_timeout(800)
    s1 = await estado(pg)
    ok('Móvil: rotación táctil', math.dist(s0['cam'], s1['cam']) > 0.5, f'cámara movida {math.dist(s0["cam"], s1["cam"]):.1f} m')
    # pellizco
    d0 = math.dist(s1['cam'], s1['tgt'])
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': cx - 40, 'y': cy, 'id': 1}, {'x': cx + 40, 'y': cy, 'id': 2}]})
    for i in range(1, 11):
        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': cx - 40 - i * 10, 'y': cy, 'id': 1}, {'x': cx + 40 + i * 10, 'y': cy, 'id': 2}]})
    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    await pg.wait_for_timeout(800)
    s2 = await estado(pg)
    ok('Móvil: zoom con pellizco', math.dist(s2['cam'], s2['tgt']) < d0 * 0.95, f'{d0:.1f} → {math.dist(s2["cam"], s2["tgt"]):.1f} m')
    await pg.locator('.product-toggle-card[data-prod="backup"]').tap(); await pg.wait_for_timeout(600)
    ok('Móvil: activar desde la lista no abre ficha fuera de pantalla', not await pg.is_visible('#cfg-ficha'))
    await pg.locator('.product-toggle-card[data-prod="backup"] .cfg-more').tap(); await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelector('#configurador-3d-viewport').scrollIntoView()")
    await pg.wait_for_timeout(500)
    await pg.screenshot(path=OUT + '10_movil_ficha.png')
    ok('Móvil: ficha como panel inferior', await pg.is_visible('#cfg-ficha'))
    await pg.tap('#cfg-modos button[data-modo="proteccion"]'); await pg.wait_for_timeout(1500)
    await pg.screenshot(path=OUT + '11_movil_proteccion.png')
    await ctx.close()


async def movimiento_reducido(b):
    ctx = await nuevo_contexto(b, viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/cotizador.html?debug3d', referer=f'{BASE}/productos.html')
    await a_configurar(pg)
    await esperar_listo(pg)
    await pg.wait_for_timeout(8000)
    st = await estado(pg)
    s0 = st['cam']
    await pg.click('.cfg-views button[data-vista="lateral"]'); await pg.wait_for_timeout(120)
    st2 = await estado(pg)
    ok('Movimiento reducido: sin autorrotación y cambios de vista instantáneos', (not st['auto']) and math.dist(s0, st2['cam']) > 3)
    await ctx.close()
    ctx = await nuevo_contexto(b, viewport={'width': 1280, 'height': 800})
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/cotizador.html?debug3d', referer=f'{BASE}/productos.html')
    await a_configurar(pg)
    await esperar_listo(pg)
    await pg.wait_for_timeout(8500)
    st = await estado(pg)
    ok('Rotación automática suave en reposo', st['auto'])
    await ctx.close()


async def error_carga(b):
    ctx = await nuevo_contexto(b, viewport={'width': 1280, 'height': 800})
    pg = await ctx.new_page()
    await pg.route('**/modelos/*.glb', lambda r: r.fulfill(status=404, body='no'))
    await pg.goto(f'{BASE}/cotizador.html', referer=f'{BASE}/productos.html')
    await a_configurar(pg)
    await pg.wait_for_selector('#cfg-error:not([hidden])', timeout=60000)
    await pg.screenshot(path=OUT + '12_error_carga.png')
    await pg.locator('.product-toggle-card[data-prod="maxcam"]').click()
    sel = await pg.evaluate("[...document.querySelectorAll('.product-toggle-card.selected')].map(c=>c.dataset.prod)")
    ok('Mensaje de error si el modelo no carga (la página sigue operando)', 'maxcam' in sel and await pg.is_visible('#cfg-error-retry'))
    await ctx.close()


async def main():
    import os
    import os as _os
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=ARGS)
        import os as _os
        sel = _os.environ.get('SOLO')
        for f in (escritorio, enlace_legado, movil, movimiento_reducido, error_carga):
            if sel and f.__name__ != sel:
                continue
            try:
                await f(b)
            except Exception as e:
                ok(f'{f.__name__} (excepción)', False, repr(e)[:300])
        await b.close()
    nombre = 'resultados.json' if not _os.environ.get('SOLO') else f"resultados_{_os.environ['SOLO']}.json"
    json.dump(RES, open(OUT + nombre, 'w'), ensure_ascii=False, indent=1)
    print(f"\n{sum(r['ok'] for r in RES)}/{len(RES)} pruebas aprobadas")

asyncio.run(main())
