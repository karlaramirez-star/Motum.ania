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
python3 pruebas-e2e/e2e_v6.py              # V6: regresión V5 + productos por familias, industrias fotográfica, soporte V6, video remoto, inicio y responsive
SOLO=industrias_v6,soporte_v6 python3 pruebas-e2e/e2e_v6.py   # ejecutar solo algunas pruebas
python3 pruebas-e2e/e2e.py http://localhost:4173   # regresión del cotizador y configurador 3D
```

- Las capturas se guardan en `pruebas-e2e/evidencia/`, o en la carpeta que indique `MOTUM_EVIDENCIA`.
- `ania_huellas_antes.txt` guarda el SHA-256 de los archivos protegidos de ANIA antes de la V4. La suite comprueba que no cambien.
- Las pruebas usan WebGL por software (SwiftShader), así que la portada 3D es lenta. La suite completa tarda unos 20 minutos.
- `e2e_v6.py` sustituye a `e2e_v5.py` (y este a `e2e_v4.py`; renombrados con su historial).
- `video-prueba.mp4` es un clip H.264 de 4 s generado para probar el video remoto interceptando la URL de Drive; no forma parte del sitio. La bienvenida V5 se abre en cualquier entrada externa, así que las pruebas que no la evalúan navegan con un `referer` del propio sitio.
- `resultado-e2e_v4.txt` se conserva como registro de la entrega V4.

## Últimos resultados

Entrega V6 (rama `feat/motum-experience-refinement-v6`):

- [`resultado-e2e_v6.txt`](resultado-e2e_v6.txt): **199/199** (incluye la regresión V5, la navegación de soporte en 5 resoluciones y el barrido de 18 páginas × 8 resoluciones).
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
- [`resultado-e2e_v5.txt`](resultado-e2e_v5.txt) y [`resultado-e2e_v4.txt`](resultado-e2e_v4.txt): registros de entregas anteriores.
