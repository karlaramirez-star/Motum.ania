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
python3 pruebas-e2e/e2e_v8.py              # V8: regresión V5/V6/V7 + menú Industrias, tractocamión real en Conectividad, estados de Ania y retiro del chat flotante
SOLO=industrias_menu_v8,conectividad_v8 python3 pruebas-e2e/e2e_v8.py   # ejecutar solo algunas pruebas
python3 pruebas-e2e/e2e.py http://localhost:4173   # regresión del cotizador y configurador 3D
```

- Las capturas se guardan en `pruebas-e2e/evidencia/`, o en la carpeta que indique `MOTUM_EVIDENCIA`.
- `ania_huellas_antes.txt` guarda el SHA-256 de los archivos protegidos de ANIA antes de la V4. La suite comprueba que no cambien.
- Las pruebas usan WebGL por software (SwiftShader), así que la portada 3D es lenta. La suite completa tarda alrededor de una hora.
- `e2e_v8.py` sustituye a `e2e_v7.py` (y este a `e2e_v6.py`, `e2e_v5.py` y `e2e_v4.py`; renombrados con su historial).
- `video-prueba.mp4` es un clip H.264 de 4 s generado para probar el video remoto interceptando la URL de Drive; no forma parte del sitio. La bienvenida V5 se abre en cualquier entrada externa, así que las pruebas que no la evalúan navegan con un `referer` del propio sitio.
- `resultado-e2e_v4.txt` se conserva como registro de la entrega V4.

## Últimos resultados

Entrega V8 (rama `feat/motum-navegacion-modelo-ania-v8`):

- [`resultado-e2e_v8.txt`](resultado-e2e_v8.txt): **300/300**. Incluye la regresión V5/V6/V7 completa y las pruebas V8: menú de Industrias y cambio de industria, tractocamión real en Conectividad, estados de Ania en la bienvenida, retiro del chat flotante y responsive.
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
- [`resultado-e2e_v7.txt`](resultado-e2e_v7.txt), [`resultado-e2e_v6.txt`](resultado-e2e_v6.txt), [`resultado-e2e_v5.txt`](resultado-e2e_v5.txt) y [`resultado-e2e_v4.txt`](resultado-e2e_v4.txt): registros de entregas anteriores.
