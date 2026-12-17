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
python3 pruebas-e2e/e2e_v5.py              # V5: bienvenida obligatoria, audio, portada y video, productos, soporte, socios, ERP, menú, ANIA
SOLO=audio,soporte_v5 python3 pruebas-e2e/e2e_v5.py   # ejecutar solo algunas pruebas
python3 pruebas-e2e/e2e.py http://localhost:4173   # regresión del cotizador y configurador 3D
```

- Las capturas se guardan en `pruebas-e2e/evidencia/`, o en la carpeta que indique `MOTUM_EVIDENCIA`.
- `ania_huellas_antes.txt` guarda el SHA-256 de los archivos protegidos de ANIA antes de la V4. La suite comprueba que no cambien.
- Las pruebas usan WebGL por software (SwiftShader), así que la portada 3D es lenta. La suite completa tarda unos 20 minutos.
- `e2e_v5.py` sustituye a `e2e_v4.py` (renombrado con su historial). La bienvenida V5 se abre en cualquier entrada externa, así que las pruebas que no la evalúan navegan con un `referer` del propio sitio.
- `resultado-e2e_v4.txt` se conserva como registro de la entrega V4.

## Últimos resultados

Entrega V5 (rama `feat/motum-institutional-experience-v5`):

- [`resultado-e2e_v5.txt`](resultado-e2e_v5.txt): **144/144**.
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
- [`resultado-e2e_v4.txt`](resultado-e2e_v4.txt): registro de la entrega V4 (81/81).
