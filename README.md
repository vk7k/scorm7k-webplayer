# SCORM7K Web Player 🎓🚀

![SCORM7K Web Player Preview](https://victormellado.cl/wp-content/uploads/2026/08/755c4a65-d221-456a-8fe6-c3a8ac1a6bc2.png)

Un reproductor y suite de pruebas para paquetes **SCORM 1.2** y **SCORM 2004** diseñado para ser **100% web y ejecutarse completamente en el navegador del cliente**.

No requiere PHP, Python, Node.js ni bases de datos en el servidor. Puede alojarse en cualquier servidor estático: **Vercel**, **Nginx**, **Apache**, **GitHub Pages**, **Cloudflare Pages**, **AWS S3**, etc.

---

## 🌐 Demo en Vivo

Puedes probar la aplicación en vivo sin instalar nada:

👉 **[https://scorm7k-webplayer.vercel.app](https://scorm7k-webplayer.vercel.app)** 

---

## ✨ Características Principales

- ⚡ **100% Client-Side**: Extracción de ZIPs (`fflate`), almacenamiento en `IndexedDB` y ejecución nativa en el navegador.
- 🌐 **Servidor Virtual con Service Worker**: Intercepta de forma transparente todas las peticiones relativas (`./assets/video.mp4`, scripts, AJAX/Fetch) para que los cursos funcionen sin modificar una sola línea de código.
- 🎯 **Compatibilidad Completa**:
  - **SCORM 1.2**: `window.API` (`LMSInitialize`, `LMSGetValue`, `LMSSetValue`, `LMSCommit`, `LMSFinish`, manejo de errores y modelo CMI estándar).
  - **SCORM 2004 (3rd & 4th Edition)**: `window.API_1484_11` (`Initialize`, `GetValue`, `SetValue`, `Commit`, `Terminate`).
- 📊 **Consola de Depuración en Vivo**:
  - Registro en tiempo real de todas las llamadas con timestamp, parámetros, duración en ms, valores de retorno y errores.
  - Filtros rápidos (`Get`, `Set`, `Commit`, `Init/End`, `Errores`) y buscador en texto libre.
  - Modal de inspección profunda de llamadas con formato JSON para `suspend_data`.
  - Exportación de logs a formato JSON.
- 🌳 **Inspector de Variables CMI en Tiempo Real**:
  - Vista completa de todas las variables CMI.
  - **Edición en vivo**: cambia valores en caliente (ej: `cmi.core.lesson_status`, puntajes o `suspend_data`).
  - Botones de acción rápida: *Aprobar*, *Reprobar*, *Reiniciar*.
- 📂 **Parser de Manifiesto XML (`imsmanifest.xml`)**:
  - Detección automática de versión y árbol de organizaciones.
  - Soporte para cursos **Multi-SCO** con tabla de contenidos (TOC) interactiva por defecto.
  - **Diagnóstico de peso y memoria**: Informa el tamaño total del paquete y su impacto en equipos de bajos recursos.
- 📱 **Simulador de Resoluciones**:
  - Ajuste al 100%, modo Tablet (1024x768), modo Móvil (390x844) y Pantalla Completa.
- 👤 **Simulador de Perfiles de Estudiante**:
  - Personaliza nombre, ID, modo (`normal`, `browse`, `review`) y crédito.
- 📦 **Muestras Integradas (1-Click)**:
  - Demo interactiva SCORM 1.2 (Evaluación de Ciberseguridad con cuestionario y puntaje).
  - Demo Multi-SCO SCORM 2004 (Curso de Inteligencia Artificial modular).

---

## 🚀 Despliegue en Servidores Web

### 1. Vercel
Despliega en 1 clic importando el repositorio de GitHub en Vercel. El archivo `vercel.json` incluido optimiza automáticamente las cabeceras del Service Worker.

### 2. Compilación Estática
```bash
npm install
npm run build
```
Esto generará la carpeta `dist/` con:
- `dist/index.html`
- `dist/sw.js`
- `dist/assets/`

### 3. Nginx
Copia el contenido de `dist/` a tu directorio web (ej. `/var/www/scorm7k/`):
```nginx
server {
    listen 80;
    server_name tu-dominio.com;
    root /var/www/scorm7k;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 4. Apache
Copia el contenido de `dist/` a `htdocs/` o `/var/www/html/`.

---

## 💻 Desarrollo Local

```bash
# Iniciar servidor de desarrollo
npm run dev

# Previsualizar la versión de producción
npm run preview
```

---

## 🔒 Privacidad y Seguridad
Los paquetes y datos del estudiante se procesan exclusivamente en la memoria e `IndexedDB` local del navegador. Ningún dato ni contenido de los cursos se envía a servidores externos.
