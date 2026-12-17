# Política de Seguridad y Cumplimiento OWASP ASVS

Este proyecto sigue las directrices de **OWASP ASVS (Application Security Verification Standard)** para proteger tanto el frontend como los endpoints PHP del servidor.

## Medidas de Seguridad Implementadas

### 1. Cabeceras de Seguridad HTTP
Configuradas tanto a nivel de servidor en [`.htaccess`](.htaccess) como en los endpoints PHP ([`proxy.php`](proxy.php), [`bulbapedia_proxy.php`](bulbapedia_proxy.php), [`battle_api.php`](battle_api.php)):
- **`X-Content-Type-Options: nosniff`**: Evita el *MIME-type sniffing* por parte del navegador.
- **`X-Frame-Options: SAMEORIGIN`**: Protege frente a ataques de *Clickjacking* impidiendo que la web sea incrustada en iframes de terceros.
- **`Referrer-Policy: strict-origin-when-cross-origin`**: Limita la información de origen enviada en peticiones externas.
- **`Permissions-Policy`**: Deshabilita por defecto el acceso a `geolocation`, `microphone` y `camera`.

### 2. Control de CORS (Cross-Origin Resource Sharing)
Los endpoints PHP ([`proxy.php`](proxy.php), [`bulbapedia_proxy.php`](bulbapedia_proxy.php), [`battle_api.php`](battle_api.php)) restringen `Access-Control-Allow-Origin` exclusivamente al mismo dominio (`HTTP_HOST`) o entornos locales de desarrollo (`localhost` / `127.0.0.1`), evitando el uso de comodines (`*`).

### 3. Gestión Segura de Sesiones y Errores
- En [`battle_api.php`](battle_api.php), las cookies de sesión se configuran con `httponly: true`, `samesite: 'Lax'` y `secure` automático bajo HTTPS.
- `display_errors` está desactivado (`0`) en producción para evitar la exposición de rutas internas o trazas de error.
- Validación por lista blanca de idiomas permitidos (`$allowedLangs`) en [`proxy.php`](proxy.php).

### 4. Protección en el Cliente
- Subresource Integrity (`integrity` + `crossorigin="anonymous"`) en recursos críticos externos (Bootstrap 5).
- Módulo [`assets/js/security.js`](assets/js/security.js) para protección de recursos gráficos en la interfaz.
