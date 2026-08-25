// Built-in Sample SCORM Packages Generator and Loader
import { VirtualFS } from '../core/virtual-fs';
import { ManifestParser } from '../core/manifest-parser';
import type { ScormPackageMetadata } from '../types/scorm';

export class SampleLoader {
  static async loadSample12(): Promise<ScormPackageMetadata> {
    const packageId = 'sample_scorm_12_security';
    const filesMap = new Map<string, Uint8Array>();
    const encoder = new TextEncoder();

    // 1. imsmanifest.xml for SCORM 1.2
    const manifestXml = `<?xml version="1.0" standalone="no" ?>
<manifest identifier="MANIFEST_SCORM12_SAMPLE" version="1.0"
          xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_rootv1p2"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>1.2</schemaversion>
  </metadata>
  <organizations default="ORG_DEFAULT">
    <organization identifier="ORG_DEFAULT">
      <title>Ciberseguridad y Buenas Prácticas (SCORM 1.2 Demo)</title>
      <item identifier="ITEM_MAIN" identifierref="RES_MAIN">
        <title>Módulo Principal de Aprendizaje y Evaluación</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_MAIN" type="webcontent" adlcp:scormtype="sco" href="index.html">
      <file href="index.html"/>
      <file href="style.css"/>
      <file href="course.js"/>
    </resource>
  </resources>
</manifest>`;

    // 2. index.html
    const indexHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ciberseguridad y Buenas Prácticas</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="course-container">
    <header class="course-header">
      <div class="badge">SCORM 1.2 Interactive Course</div>
      <h1>🛡️ Ciberseguridad y Buenas Prácticas Digitales</h1>
      <p id="welcome-msg">Bienvenido al curso.</p>
    </header>

    <main class="course-card" id="slide-container">
      <!-- Dynamic slide content -->
    </main>

    <footer class="course-footer">
      <div class="progress-info">
        <span>Progreso: <strong id="progress-txt">0%</strong></span>
        <div class="progress-bar"><div class="progress-fill" id="progress-fill"></div></div>
      </div>
      <div class="nav-buttons">
        <button id="prev-btn" class="btn btn-secondary">Anterior</button>
        <button id="next-btn" class="btn btn-primary">Siguiente</button>
      </div>
    </footer>
  </div>
  <script src="course.js"></script>
</body>
</html>`;

    // 3. style.css
    const styleCss = `
* { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
body { background: #0f172a; color: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 1.5rem; }
.course-container { background: #1e293b; border-radius: 1rem; border: 1px solid #334155; max-width: 760px; width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); overflow: hidden; display: flex; flex-direction: column; }
.course-header { padding: 1.5rem 2rem; background: #0f172a; border-bottom: 1px solid #334155; }
.course-header .badge { display: inline-block; background: #2563eb; color: white; font-size: 0.75rem; font-weight: 700; padding: 0.25rem 0.75rem; border-radius: 9999px; margin-bottom: 0.5rem; }
.course-header h1 { font-size: 1.5rem; font-weight: 700; color: #ffffff; }
.course-header p { font-size: 0.9rem; color: #94a3b8; margin-top: 0.25rem; }
.course-card { padding: 2.5rem 2rem; min-height: 320px; flex: 1; }
.slide-title { font-size: 1.35rem; font-weight: 600; color: #38bdf8; margin-bottom: 1rem; }
.slide-content p { color: #cbd5e1; line-height: 1.6; margin-bottom: 1rem; font-size: 1rem; }
.slide-content ul { list-style: none; margin-top: 1rem; }
.slide-content li { padding: 0.6rem 0.8rem; background: #334155; border-radius: 0.5rem; margin-bottom: 0.5rem; color: #e2e8f0; font-size: 0.95rem; }
.quiz-options { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.25rem; }
.quiz-option { padding: 0.85rem 1rem; background: #334155; border: 2px solid transparent; border-radius: 0.5rem; color: #f8fafc; cursor: pointer; text-align: left; font-size: 0.95rem; transition: all 0.2s; }
.quiz-option:hover { background: #475569; border-color: #38bdf8; }
.quiz-option.selected { border-color: #38bdf8; background: #1e3a8a; }
.quiz-option.correct { border-color: #22c55e; background: #064e3b; }
.quiz-option.wrong { border-color: #ef4444; background: #7f1d1d; }
.course-footer { padding: 1.25rem 2rem; background: #0f172a; border-top: 1px solid #334155; display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
.progress-info { flex: 1; max-width: 250px; font-size: 0.85rem; color: #94a3b8; }
.progress-bar { width: 100%; height: 6px; background: #334155; border-radius: 9999px; overflow: hidden; margin-top: 0.35rem; }
.progress-fill { height: 100%; background: #38bdf8; width: 0%; transition: width 0.3s ease; }
.nav-buttons { display: flex; gap: 0.75rem; }
.btn { padding: 0.6rem 1.25rem; border-radius: 0.5rem; font-size: 0.9rem; font-weight: 600; cursor: pointer; border: none; transition: all 0.2s; }
.btn-primary { background: #2563eb; color: white; }
.btn-primary:hover { background: #1d4ed8; }
.btn-secondary { background: #334155; color: #cbd5e1; }
.btn-secondary:hover { background: #475569; }
.btn:disabled { opacity: 0.4; cursor: not-allowed; }
.result-box { text-align: center; padding: 1.5rem; background: #0f172a; border-radius: 0.75rem; border: 1px solid #334155; }
.score-circle { width: 90px; height: 90px; border-radius: 50%; background: #2563eb; display: flex; align-items: center; justify-content: center; font-size: 1.75rem; font-weight: 800; margin: 0 auto 1rem; color: white; }
`;

    // 4. course.js
    const courseJs = `
(function() {
  // Find SCORM API
  function findAPI(win) {
    let findAPITries = 0;
    while ((win.API == null) && (win.parent != null) && (win.parent != win)) {
      findAPITries++;
      if (findAPITries > 7) return null;
      win = win.parent;
    }
    return win.API;
  }

  const API = findAPI(window) || (window.opener ? findAPI(window.opener) : null);
  let isScormAvailable = false;

  if (API) {
    const res = API.LMSInitialize("");
    isScormAvailable = (res === "true" || res === true);
    console.log("SCORM 1.2 LMSInitialize result:", res);
  }

  // Learner info
  let studentName = isScormAvailable ? API.LMSGetValue("cmi.core.student_name") : "Estudiante";
  if (studentName) {
    document.getElementById("welcome-msg").textContent = "Estudiante: " + studentName;
  }

  // Slides definition
  const slides = [
    {
      title: "1. Introducción al Phishing",
      html: \`<div class="slide-content">
        <p>El <strong>phishing</strong> es un método de ingeniería social en el que ciberdelincuentes se hacen pasar por entidades legítimas para robar credenciales bancarias o contraseñas.</p>
        <ul>
          <li>✉️ Remitentes sospechosos o con faltas de ortografía.</li>
          <li>⚠️ Sentido de urgencia ("¡Su cuenta será suspendida en 24h!").</li>
          <li>🔗 Enlaces ocultos que no coinciden con el dominio real.</li>
        </ul>
      </div>\`
    },
    {
      title: "2. Gestión de Contraseñas Seguras",
      html: \`<div class="slide-content">
        <p>Las contraseñas débiles son la causa del 80% de los incidentes de seguridad corporativa.</p>
        <ul>
          <li>🔑 Longitud mínima de 12 a 16 caracteres.</li>
          <li>🔀 Mezcla de mayúsculas, minúsculas, números y símbolos.</li>
          <li>🛡️ <strong>Autenticación en Dos Pasos (2FA)</strong> siempre activa.</li>
          <li>🚫 Nunca reutilizar la misma clave en múltiples servicios.</li>
        </ul>
      </div>\`
    },
    {
      title: "3. Evaluación de Conocimientos",
      quiz: true,
      question: "¿Cuál de las siguientes acciones es la más segura ante un correo urgente que solicita cambiar su contraseña inmediatamente?",
      options: [
        "A) Hacer clic en el enlace del correo y cambiarla rápidamente.",
        "B) Responder al correo preguntando si es real.",
        "C) No pulsar enlaces y acceder directamente escribiendo la web oficial en el navegador.",
        "D) Reenviar el correo a todos los compañeros."
      ],
      correctIndex: 2
    },
    {
      title: "4. Resultado y Finalización",
      isFinish: true
    }
  ];

  let currentSlide = 0;
  let quizAnswer = null;
  let score = 0;

  // Restore suspend_data or location
  if (isScormAvailable) {
    const suspendData = API.LMSGetValue("cmi.suspend_data");
    const lastLoc = API.LMSGetValue("cmi.core.lesson_location");
    if (lastLoc && !isNaN(parseInt(lastLoc))) {
      currentSlide = parseInt(lastLoc);
    }
    if (suspendData) {
      try {
        const parsed = JSON.parse(suspendData);
        if (parsed.quizAnswer !== undefined) quizAnswer = parsed.quizAnswer;
        if (parsed.score !== undefined) score = parsed.score;
      } catch(e){}
    }
  }

  function renderSlide() {
    const slide = slides[currentSlide];
    const container = document.getElementById("slide-container");
    const prevBtn = document.getElementById("prev-btn");
    const nextBtn = document.getElementById("next-btn");
    const progressTxt = document.getElementById("progress-txt");
    const progressFill = document.getElementById("progress-fill");

    const pct = Math.round(((currentSlide + 1) / slides.length) * 100);
    progressTxt.textContent = pct + "%";
    progressFill.style.width = pct + "%";

    prevBtn.disabled = currentSlide === 0;

    if (slide.isFinish) {
      nextBtn.textContent = "Finalizar Curso";
      const isPassed = score >= 80;
      container.innerHTML = \`
        <h2 class="slide-title">\${slide.title}</h2>
        <div class="result-box">
          <div class="score-circle">\${score}%</div>
          <h3>\${isPassed ? "🎉 ¡Felicitaciones! Has aprobado el curso." : "⚠️ No has alcanzado el puntaje mínimo."}</h3>
          <p style="color: #94a3b8; margin-top: 0.75rem;">Tu estado ha sido enviado al LMS (SCORM 1.2).</p>
        </div>
      \`;
      return;
    }

    nextBtn.textContent = currentSlide === slides.length - 1 ? "Finalizar" : "Siguiente";

    if (slide.quiz) {
      let optionsHtml = slide.options.map((opt, i) => {
        let cls = "quiz-option";
        if (quizAnswer === i) cls += " selected";
        return \`<button class="\${cls}" data-index="\${i}">\${opt}</button>\`;
      }).join("");

      container.innerHTML = \`
        <h2 class="slide-title">\${slide.title}</h2>
        <p style="color: #cbd5e1; font-size: 1.05rem;">\${slide.question}</p>
        <div class="quiz-options">\${optionsHtml}</div>
      \`;

      container.querySelectorAll(".quiz-option").forEach(btn => {
        btn.addEventListener("click", () => {
          quizAnswer = parseInt(btn.dataset.index);
          score = (quizAnswer === slide.correctIndex) ? 100 : 0;
          renderSlide();
          saveProgress();
        });
      });
    } else {
      container.innerHTML = \`
        <h2 class="slide-title">\${slide.title}</h2>
        \${slide.html}
      \`;
    }
  }

  function saveProgress() {
    if (!isScormAvailable) return;

    API.LMSSetValue("cmi.core.lesson_location", String(currentSlide));
    API.LMSSetValue("cmi.suspend_data", JSON.stringify({ currentSlide, quizAnswer, score }));
    
    if (slides[currentSlide].isFinish) {
      API.LMSSetValue("cmi.core.score.raw", String(score));
      API.LMSSetValue("cmi.core.score.min", "0");
      API.LMSSetValue("cmi.core.score.max", "100");
      const status = score >= 80 ? "passed" : "failed";
      API.LMSSetValue("cmi.core.lesson_status", status);
    } else {
      API.LMSSetValue("cmi.core.lesson_status", "incomplete");
    }

    API.LMSCommit("");
  }

  document.getElementById("prev-btn").addEventListener("click", () => {
    if (currentSlide > 0) {
      currentSlide--;
      renderSlide();
      saveProgress();
    }
  });

  document.getElementById("next-btn").addEventListener("click", () => {
    if (currentSlide < slides.length - 1) {
      currentSlide++;
      renderSlide();
      saveProgress();
    } else {
      if (isScormAvailable) {
        saveProgress();
        API.LMSFinish("");
        alert("Curso finalizado y registrado en SCORM 1.2.");
      }
    }
  });

  renderSlide();
  saveProgress();
})();
`;

    filesMap.set('imsmanifest.xml', encoder.encode(manifestXml));
    filesMap.set('index.html', encoder.encode(indexHtml));
    filesMap.set('style.css', encoder.encode(styleCss));
    filesMap.set('course.js', encoder.encode(courseJs));

    // Save to VirtualFS
    await VirtualFS.savePackageFiles(packageId, filesMap);

    const manifest = ManifestParser.parse(manifestXml);
    const metadata: ScormPackageMetadata = {
      id: packageId,
      name: '🛡️ Ciberseguridad y Buenas Prácticas (SCORM 1.2)',
      size: 15400,
      fileCount: filesMap.size,
      uploadedAt: Date.now(),
      manifest,
      launchPath: manifest.defaultLaunchUrl || 'index.html'
    };

    await VirtualFS.savePackageMetadata(metadata);
    return metadata;
  }

  static async loadSample2004(): Promise<ScormPackageMetadata> {
    const packageId = 'sample_scorm_2004_ai';
    const filesMap = new Map<string, Uint8Array>();
    const encoder = new TextEncoder();

    // 1. imsmanifest.xml for SCORM 2004 3rd Edition
    const manifestXml = `<?xml version="1.0" standalone="no" ?>
<manifest identifier="MANIFEST_SCORM2004_SAMPLE" version="1.0"
          xmlns="http://www.imsglobal.org/xsd/imscp_v1p1"
          xmlns:adlcp="http://www.adlnet.org/xsd/adlcp_v1p3"
          xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <metadata>
    <schema>ADL SCORM</schema>
    <schemaversion>2004 3rd Edition</schemaversion>
  </metadata>
  <organizations default="ORG_AI_COURSE">
    <organization identifier="ORG_AI_COURSE">
      <title>Fundamentos de Inteligencia Artificial Moderna (SCORM 2004 Demo)</title>
      <item identifier="ITEM_MOD1" identifierref="RES_MOD1">
        <title>Módulo 1: Introducción a Modelos de Lenguaje (LLMs)</title>
      </item>
      <item identifier="ITEM_MOD2" identifierref="RES_MOD2">
        <title>Módulo 2: Prompt Engineering y Arquitectura Transformer</title>
      </item>
    </organization>
  </organizations>
  <resources>
    <resource identifier="RES_MOD1" type="webcontent" adlcp:scormtype="sco" href="module1.html">
      <file href="module1.html"/>
      <file href="common.css"/>
    </resource>
    <resource identifier="RES_MOD2" type="webcontent" adlcp:scormtype="sco" href="module2.html">
      <file href="module2.html"/>
      <file href="common.css"/>
    </resource>
  </resources>
</manifest>`;

    // 2. common.css
    const commonCss = `
* { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, sans-serif; }
body { background: #090d16; color: #f8fafc; display: flex; justify-content: center; align-items: center; min-height: 100vh; padding: 1.5rem; }
.card { background: #131d2e; border: 1px solid #1e293b; border-radius: 1rem; max-width: 780px; width: 100%; padding: 2rem; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.6); }
.badge { display: inline-block; background: #8b5cf6; color: white; font-size: 0.75rem; font-weight: 700; padding: 0.25rem 0.75rem; border-radius: 9999px; margin-bottom: 0.75rem; }
h1 { font-size: 1.6rem; color: #f1f5f9; margin-bottom: 0.5rem; }
p { color: #94a3b8; line-height: 1.6; margin-bottom: 1rem; }
.highlight { background: #1e293b; padding: 1.25rem; border-left: 4px solid #8b5cf6; border-radius: 0.5rem; margin: 1.25rem 0; color: #e2e8f0; }
.btn-group { display: flex; gap: 1rem; margin-top: 2rem; }
.btn { padding: 0.75rem 1.5rem; border-radius: 0.5rem; font-weight: 600; cursor: pointer; border: none; font-size: 0.95rem; }
.btn-primary { background: #8b5cf6; color: white; }
.btn-primary:hover { background: #7c3aed; }
.btn-success { background: #10b981; color: white; }
.btn-success:hover { background: #059669; }
.status-indicator { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: #38bdf8; margin-top: 1rem; }
`;

    // 3. module1.html
    const module1Html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Módulo 1 - Fundamentos IA</title>
  <link rel="stylesheet" href="common.css">
</head>
<body>
  <div class="card">
    <div class="badge">SCORM 2004 (3rd Edition) - SCO 1</div>
    <h1>🤖 Módulo 1: Introducción a Modelos de Lenguaje</h1>
    <p>Bienvenido al módulo fundamental sobre cómo operan los grandes modelos generativos.</p>
    
    <div class="highlight">
      <strong>Concepto Clave:</strong> Un Large Language Model (LLM) es un modelo probabilístico entrenado sobre miles de millones de parámetros para predecir el siguiente token más probable según el contexto.
    </div>

    <p>Al completar este tema, el objeto SCO emitirá las variables SCORM 2004 correspondientes: <code>cmi.completion_status = 'completed'</code> y <code>cmi.progress_measure = '1.0'</code>.</p>

    <div class="status-indicator">
      <span>● Estado SCORM 2004 activo</span>
    </div>

    <div class="btn-group">
      <button id="complete-btn" class="btn btn-primary">Marcar Módulo 1 Completado</button>
    </div>
  </div>

  <script>
    function findAPI(win) {
      let tries = 0;
      while ((win.API_1484_11 == null) && (win.parent != null) && (win.parent != win)) {
        tries++;
        if (tries > 7) return null;
        win = win.parent;
      }
      return win.API_1484_11;
    }

    const API = findAPI(window) || (window.opener ? findAPI(window.opener) : null);
    if (API) {
      API.Initialize("");
      API.SetValue("cmi.completion_status", "incomplete");
      API.SetValue("cmi.progress_measure", "0.5");
      API.Commit("");
    }

    document.getElementById("complete-btn").addEventListener("click", () => {
      if (API) {
        API.SetValue("cmi.completion_status", "completed");
        API.SetValue("cmi.progress_measure", "1.0");
        API.Commit("");
        alert("✅ Módulo 1 completado exitosamente con SCORM 2004.");
      }
    });
  </script>
</body>
</html>`;

    // 4. module2.html
    const module2Html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Módulo 2 - Prompt Engineering</title>
  <link rel="stylesheet" href="common.css">
</head>
<body>
  <div class="card">
    <div class="badge">SCORM 2004 (3rd Edition) - SCO 2</div>
    <h1>⚡ Módulo 2: Prompt Engineering & Evaluación</h1>
    <p>Aprende las técnicas más efectivas para interactuar con agentes y modelos de IA.</p>
    
    <div class="highlight">
      <strong>Regla de Oro:</strong> Claridad, ejemplos (few-shot), delimitadores de contexto y restricción de formato aseguran respuestas deterministas y de alta calidad.
    </div>

    <p>Haz clic abajo para aprobar este módulo y registrar una calificación escalada del 100% (<code>cmi.score.scaled = '1.0'</code> y <code>cmi.success_status = 'passed'</code>).</p>

    <div class="btn-group">
      <button id="pass-btn" class="btn btn-success">Aprobar Evaluación (Puntaje: 100%)</button>
    </div>
  </div>

  <script>
    function findAPI(win) {
      let tries = 0;
      while ((win.API_1484_11 == null) && (win.parent != null) && (win.parent != win)) {
        tries++;
        if (tries > 7) return null;
        win = win.parent;
      }
      return win.API_1484_11;
    }

    const API = findAPI(window) || (window.opener ? findAPI(window.opener) : null);
    if (API) {
      API.Initialize("");
    }

    document.getElementById("pass-btn").addEventListener("click", () => {
      if (API) {
        API.SetValue("cmi.completion_status", "completed");
        API.SetValue("cmi.success_status", "passed");
        API.SetValue("cmi.score.scaled", "1.0");
        API.SetValue("cmi.score.raw", "100");
        API.Commit("");
        alert("🎉 Curso completado y aprobado en SCORM 2004!");
      }
    });
  </script>
</body>
</html>`;

    filesMap.set('imsmanifest.xml', encoder.encode(manifestXml));
    filesMap.set('common.css', encoder.encode(commonCss));
    filesMap.set('module1.html', encoder.encode(module1Html));
    filesMap.set('module2.html', encoder.encode(module2Html));

    await VirtualFS.savePackageFiles(packageId, filesMap);

    const manifest = ManifestParser.parse(manifestXml);
    const metadata: ScormPackageMetadata = {
      id: packageId,
      name: '🤖 Fundamentos de IA Moderna (SCORM 2004 Multi-SCO)',
      size: 12800,
      fileCount: filesMap.size,
      uploadedAt: Date.now(),
      manifest,
      launchPath: manifest.defaultLaunchUrl || 'module1.html'
    };

    await VirtualFS.savePackageMetadata(metadata);
    return metadata;
  }
}
