# Accesibilidad Web (WCAG 2.2 y UNE-EN 301 549)

Este proyecto está diseñado y adaptado para cumplir con las pautas **WCAG 2.2 (Nivel AA)** y la normativa europea **UNE-EN 301 549**.

## Medidas de Accesibilidad Implementadas

### 1. Navegación por Teclado y Semántica
- **Enlace "Saltar al contenido principal" (`.skip-link`)**: Presente en todas las páginas HTML, visible al recibir el foco con teclado para omitir la cabecera y acceder directamente a `<main id="main-content">`.
- **Indicadores de foco (`:focus-visible`)**: Definidos en [`assets/css/a11y.css`](assets/css/a11y.css) con contorno de alto contraste (`3px solid #ffd600`) en todos los elementos interactivos.
- **Estructura semántica W3C**: Uso correcto de regiones `<header>`, `<nav>`, `<main>`, `<footer>` y listas `<ul>` dentro de `<nav class="dex-nav">`.
- **Atributos ARIA**: Uso de `aria-labelledby`, `aria-expanded`, `aria-hidden` y `role="button"` en menús y controles dinámicos.

### 2. Panel de Accesibilidad Integrado
Implementado mediante [`assets/js/a11y.js`](assets/js/a11y.js) y [`assets/css/a11y.css`](assets/css/a11y.css), accesible desde la cabecera en todas las páginas:
- Ajuste de tamaño de fuente.
- Modo alto contraste y escala de grises.
- Selector de tema (Claro, Oscuro, Sistema).
- Áreas táctiles mínimas de `44x44px` en botones de control (`.a11y-close`, `#a11yToggle`, `#themeDropdown`).

### 3. Preferencias del Sistema y Nuevas Funcionalidades
- **`prefers-reduced-motion: reduce`**: Desactiva automáticamente animaciones y transiciones CSS cuando el usuario tiene activada la reducción de movimiento en su sistema operativo, incluyendo las transiciones del Simulador de Sobres TCG.
- **Visor de Modelos 3D (WebGL / Three.js)**: Cuenta con alternativa directa a sprites 2D estáticos y animados si WebGL no está disponible o el usuario prefiere no utilizarlo.
- **Simulador de Sobres TCG**: Navegable por teclado y con efectos de sonido sintetizados (Tone.js) opcionales y silenciables en cualquier momento.

### 4. Declaración de Accesibilidad
Disponible públicamente en [`pages/accesibilidad.html`](pages/accesibilidad.html) y enlazada desde el pie de página ([`includes/footer_snippet.html`](includes/footer_snippet.html)).
