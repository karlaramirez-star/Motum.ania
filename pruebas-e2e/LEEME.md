# Pruebas E2E (Playwright + Chrome)

Las pruebas no forman parte del sitio publicado: esta carpeta no está en `vite.config.js`.

## Requisitos

- Python 3.11 o posterior.
- Playwright: `pip install playwright`.
- Google Chrome. Si no está en `/usr/bin/google-chrome`, indique su ruta con la variable `CHROME`.

## Ejecución

```bash
npm run build
npx vite preview --port 4173 &
python3 pruebas-e2e/e2e_e2.py              # Entrega 2: regresión V5–Entrega 1 + segunda entrega por secciones
SOLO=ruedas_e2,pasos_e2 python3 pruebas-e2e/e2e_e2.py   # ejecutar solo algunas pruebas
python3 pruebas-e2e/e2e.py http://localhost:4173   # regresión del cotizador y configurador 3D
```

- Las capturas se guardan en `pruebas-e2e/evidencia/`, o en la carpeta que indique `MOTUM_EVIDENCIA`.
- `ania_huellas_antes.txt` guarda el SHA-256 de los archivos protegidos de ANIA antes de la V4. La suite comprueba que no cambien.
- Las pruebas usan WebGL por software (SwiftShader), así que la portada 3D es lenta. La suite completa tarda alrededor de una hora.
- `e2e_e2.py` sustituye a `e2e_e1.py`, que sustituyó a `e2e_v9.py` (y este a `e2e_v8.py` … `e2e_v4.py`; renombrados con su historial).
- La Entrega 1 compara los archivos de ANIA y de su bienvenida con `origin/main` byte a byte (variable `MOTUM_BASE` para otra referencia). Si `main` se sirve en el puerto 4174, también compara el fondo de «Garantías» de Servicio Técnico.
- La prueba V6 `video_remoto` simulaba con `video-prueba.mp4` la respuesta de Drive. Se sustituyó por `video_portada_v9`, que reproduce el video real del sitio y comprueba contra Google Drive el bloqueo de peticiones entre sitios (necesita red hacia `drive.usercontent.google.com`).
- `video-prueba.mp4` es un clip H.264 de 4 s generado para probar el video remoto interceptando la URL de Drive; no forma parte del sitio. La bienvenida V5 se abre en cualquier entrada externa, así que las pruebas que no la evalúan navegan con un `referer` del propio sitio.
- `resultado-e2e_v4.txt` se conserva como registro de la entrega V4.

## Últimos resultados

Entrega 2 · segunda entrega por secciones (rama `feat/motum-segunda-entrega`):

- [`resultado-e2e_e2.txt`](resultado-e2e_e2.txt): **513/514** en la corrida completa; la restante (salto a «Seguridad vial») esperaba 1.8 s fijos a un desplazamiento que tarda 2–4 s con render por software: corregida la espera, pasa en la repetición (incluye `cotizar_envio_e2`: envío comercial y modificación posterior de la configuración, escritorio y móvil). Pruebas nuevas:
  - `ruedas_e2`: pivote = centro real de cada rueda, radio medido, sin derrape en ida, regreso, salto directo y scroll rápido, giro inverso al retroceder y quietas con movimiento reducido.
  - `pasos_e2`: selección directa de los 6 pasos con clic, toque y teclado, sincronizada con el scroll.
  - `camaras_e2`: dos videos distintos en 05.
  - `nosotros_e2`: contenido y recursos del material de Somos MOTUM.
  - `cotizar_e2`: primero la propuesta y después el 3D, sin perder datos al ir y volver.
  - `ania_e2`: solo los tres cambios editoriales autorizados.
  - `medios_e2`.
  - `identidad_e2`: favicon, vista previa al compartir, metadescripción y etiquetas sin duplicar en las 19 páginas.
- Pruebas existentes ajustadas por cambios pedidos:
  - Somos MOTUM pasa al contenido del material.
  - ANIA se compara contra `main` admitiendo solo los tres recortes autorizados.
  - El giro de ruedas se mide con el recorrido.
  - Desborde de Somos MOTUM en 390 px: se mide el desplazamiento horizontal real.
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): entra por la solicitud y continúa a la configuración, por el nuevo orden de Cotizar. **31/31**.
- Registro anterior: [`e1`](resultado-e2e_e1.txt) (405/405).


Entrega 1 · ajustes por pantallas y secciones (rama `feat/motum-ajustes-pantallas-entrega-1`):

- [`resultado-e2e_e1.txt`](resultado-e2e_e1.txt): **405/405** en la corrida completa, con 81 pruebas nuevas de la Entrega 1 (portada, tractocamión blanco único, voz desactivada, Industrias, Soluciones, Customer Success, Centro de Inteligencia, Servicio Técnico, multimedia e integridad de ANIA frente a `main`).
- Corrección de sincronización (revisión del PR #12), solo en las pruebas; ANIA no cambió:
  - «Control de voz: pausa y reanuda»: la grabación dura 5.66 s y la captura de pantalla iba entre «reproduciendo» y el clic, así que el clic podía llegar con la voz ya terminada y el botón la volvía a reproducir («cargando»). Además el evento `pause` tardó hasta 964 ms y la prueba leía el estado a los 300 ms. Ahora espera audio disponible de verdad (`readyState ≥ 3`, sonando, avanzando y con más de 2 s por delante), hace un clic real en el centro del botón, espera los estados «pausa» y «reproduciendo» (con el reloj avanzando) y toma la captura al final.
  - «Las barras del reproductor de entrada siguen la intensidad real de la grabación» (falló en una corrida de validación): en Chrome sin salida de audio real el analizador entrega datos a ráfagas y una ventana fija de 720 ms podía caer en un hueco. Ahora espera que el audio avance y muestrea hasta ver señal real (mínimo 720 ms, máximo 4 s). La barra de Formulario_ANIA usa la misma espera (mínimo 2.4 s, máximo 4.8 s). Las condiciones que se comprueban no cambiaron.
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
- Registro anterior: [`v9`](resultado-e2e_v9.txt) (333/333).

Entrega V9 (rama `feat/motum-home-video-tracto-continuo-v9`):

- [`resultado-e2e_v9.txt`](resultado-e2e_v9.txt): **333/333**. Incluye la regresión V5–V8 y las pruebas V9: persistencia del tractocamión blanco punto por punto (ida, regreso, navegación directa, recorrido continuo, encuadre, anclas, efectos, ruedas, móvil y movimiento reducido) y el video del capítulo 01 (ID, reproducción real, resolución, bucle, pausa, respaldos y legibilidad).
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
- Registros anteriores: [`v8`](resultado-e2e_v8.txt), [`v7`](resultado-e2e_v7.txt), [`v6`](resultado-e2e_v6.txt), [`v5`](resultado-e2e_v5.txt), [`v4`](resultado-e2e_v4.txt).
