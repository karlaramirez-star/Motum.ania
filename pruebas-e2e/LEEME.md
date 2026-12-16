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
python3 pruebas-e2e/e2e_v4.py              # bienvenida, apertura recurrente, responsive, personalización, portada, páginas, ANIA
python3 pruebas-e2e/e2e.py http://localhost:4173   # regresión del cotizador y configurador 3D
```

- Las capturas se guardan en `pruebas-e2e/evidencia/`, o en la carpeta que indique `MOTUM_EVIDENCIA`.
- `ania_huellas_antes.txt` guarda el SHA-256 de los archivos protegidos de ANIA antes de la V4. La suite comprueba que no cambien.
- Las pruebas usan WebGL por software (SwiftShader), así que la portada 3D es lenta. La suite completa tarda unos 15 minutos.

## Últimos resultados

Segunda revisión del PR #6, que incluye la cronología de Nosotros:

- [`resultado-e2e_v4.txt`](resultado-e2e_v4.txt): **81/81**.
- [`resultado-e2e-cotizador.txt`](resultado-e2e-cotizador.txt): **31/31**.
