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
python3 pruebas-e2e/e2e_v9.py              # V9: regresión V5–V8 + tractocamión blanco en los puntos 2–7 y video institucional del capítulo 01
SOLO=persistencia_v9,video_portada_v9 python3 pruebas-e2e/e2e_v9.py   # ejecutar solo algunas pruebas
python3 pruebas-e2e/e2e.py http://localhost:4173   # regresión del cotizador y configurador 3D
```

- Las capturas se guardan en `pruebas-e2e/evidencia/`, o en la carpeta que indique `MOTUM_EVIDENCIA`.
- `ania_huellas_antes.txt` guarda el SHA-256 de los archivos protegidos de ANIA antes de la V4. La suite comprueba que no cambien.
- Las pruebas usan WebGL por software (SwiftShader), así que la portada 3D es lenta. La suite completa tarda alrededor de una hora.
- `e2e_v9.py` sustituye a `e2e_v8.py` (y este a `e2e_v7.py` … `e2e_v4.py`; renombrados con su historial).
- La prueba V6 `video_remoto` simulaba con `video-prueba.mp4` la respuesta de Drive. Se sustituyó por `video_portada_v9`, que reproduce el video real del sitio y comprueba contra Google Drive el bloqueo de peticiones entre sitios (necesita red hacia `drive.usercontent.google.com`).
- `video-prueba.mp4` es un clip H.264 de 4 s generado para probar el video remoto interceptando la URL de Drive; no forma parte del sitio. La bienvenida V5 se abre en cualquier entrada externa, así que las pruebas que no la evalúan navegan con un `referer` del propio sitio.
- `resultado-e2e_v4.txt` se conserva como registro de la entrega V4.

## Últimos resultados

Entrega V9 (rama `feat/motum-home-video-tracto-continuo-v9`):

- [`resultado-e2e_v9.txt`](resultado-e2e_v9.txt): **333/333**. Incluye la regresión V5–V8 y las pruebas V9: persistencia del tractocamión blanco punto por punto (ida, regreso, navegación directa, recorrido continuo, encuadre, anclas, efectos, ruedas, móvil y movimiento reducido) y el video del capítulo 01 (ID, reproducción real, resolución, bucle, pausa, respaldos y legibilidad).
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
- Registros anteriores: [`v8`](resultado-e2e_v8.txt), [`v7`](resultado-e2e_v7.txt), [`v6`](resultado-e2e_v6.txt), [`v5`](resultado-e2e_v5.txt), [`v4`](resultado-e2e_v4.txt).
