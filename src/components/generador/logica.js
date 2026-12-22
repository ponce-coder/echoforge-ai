/* eslint-disable */
// @ts-nocheck
// Lógica de Promptcraft v2.1, generada desde referencia/promptcraft-2.html y adaptada a EchoForge AI:
//  - sin vista de inicio ni modal (las páginas de Next.js los reemplazan);
//  - el modo Agentes queda visible pero desactivado (Próximamente);
//  - el historial se conserva en localStorage, la categoría se refleja en ?cat= y pdf.js (pdfjs-dist) se carga bajo demanda.
// Se monta una vez por visita a /generador y registra sus funciones en window.EF para los manejadores del marcado.

// pdf.js se sirve desde la propia app (paquete pdfjs-dist) y se carga solo al leer un PDF.
async function cargarPdfJs() {
  if (typeof window.pdfjsLib !== 'undefined') return;
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  window.pdfjsLib = pdfjs;
}

function escaparHTML(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function montarGenerador(opciones = {}) {
  // ── Estado global ──────────────────────────────
  let STATE = {
    categoria: null,
    ia: null,
    conPersona: null,
    conPersonaVideo: null,
    nivelTesis: null,
    historial: []
  };

  // ── Sistema genérico de opción "Otro..." en selects ──
  // Cuando un <select> tiene la opción value="__otro__" y el usuario la elige,
  // se inserta dinámicamente un input de texto debajo para que especifique su propia opción.
  // Al generar el prompt, getSelectValue() devuelve ese texto en vez de "__otro__".

  function initOtroSelects() {
    document.querySelectorAll('select').forEach(sel => {
      const tieneOtro = Array.from(sel.options).some(o => o.value === '__otro__');
      if (!tieneOtro) return;

      sel.addEventListener('change', () => handleOtroChange(sel));
    });
  }

  function handleOtroChange(sel) {
    const otroId = sel.id + '__otro_input';
    let otroInput = document.getElementById(otroId);

    if (sel.value === '__otro__') {
      if (!otroInput) {
        otroInput = document.createElement('input');
        otroInput.type = 'text';
        otroInput.id = otroId;
        otroInput.placeholder = 'Especifica tu opción aquí...';
        otroInput.style.marginTop = '8px';
        sel.insertAdjacentElement('afterend', otroInput);
      }
      otroInput.style.display = 'block';
      otroInput.focus();
    } else if (otroInput) {
      otroInput.style.display = 'none';
    }
  }

  // Devuelve el valor real de un select: si eligió "Otro", regresa lo que escribió;
  // si no, regresa el value normal del select.
  function getSelectValue(id) {
    const sel = document.getElementById(id);
    if (!sel) return '';
    if (sel.value === '__otro__') {
      const otroInput = document.getElementById(id + '__otro_input');
      return otroInput ? otroInput.value.trim() : '';
    }
    return sel.value;
  }

  // Inicializar listeners al cargar la página
  // Fallback inmediato por si el script corre después del DOM
  initOtroSelects();

  // ── Toggle personas en imagen ──────────────────
  function togglePersonas(modo) {
    // modo: 'sin' | 'random' | 'real'
    STATE.conPersona = modo;

    const opts = {
      'sin':    document.getElementById('opt-sin-persona'),
      'random': document.getElementById('opt-random-persona'),
      'real':   document.getElementById('opt-con-persona'),
    };

    // Reset todos
    Object.values(opts).forEach(el => {
      el.style.borderColor = 'var(--border2)';
      el.style.background  = 'var(--card2)';
      el.querySelector('div:nth-child(2)').style.color = 'var(--t2)';
    });

    // Activar el elegido
    const colores = { sin: 'var(--doc)', random: 'var(--general)', real: 'var(--img)' };
    const bgs     = { sin: '#34d39914', random: '#facc1514', real: '#c084fc14' };
    opts[modo].style.borderColor = colores[modo];
    opts[modo].style.background  = bgs[modo];
    opts[modo].querySelector('div:nth-child(2)').style.color = colores[modo];

    // Mostrar/ocultar secciones
    document.getElementById('sec-personas-random').style.display = modo === 'random' ? 'block' : 'none';
    document.getElementById('sec-personas').style.display        = modo === 'real'   ? 'block' : 'none';
  }

  // ── Toggle personas en video ───────────────────
  function toggleVidPersonas(modo) {
    // modo: 'sin' | 'random' | 'real'
    STATE.conPersonaVideo = modo;

    const opts = {
      'sin':    document.getElementById('vid-opt-sin'),
      'random': document.getElementById('vid-opt-random'),
      'real':   document.getElementById('vid-opt-real'),
    };

    Object.values(opts).forEach(el => {
      el.style.borderColor = 'var(--border2)';
      el.style.background  = 'var(--card2)';
      el.querySelector('div:nth-child(2)').style.color = 'var(--t2)';
    });

    const colores = { sin: 'var(--doc)', random: 'var(--general)', real: 'var(--video)' };
    const bgs     = { sin: '#34d39914', random: '#facc1514', real: '#fb923c14' };
    opts[modo].style.borderColor = colores[modo];
    opts[modo].style.background  = bgs[modo];
    opts[modo].querySelector('div:nth-child(2)').style.color = colores[modo];

    document.getElementById('vid-sec-random').style.display = modo === 'random' ? 'block' : 'none';
    document.getElementById('vid-sec-real').style.display   = modo === 'real'   ? 'block' : 'none';
  }

  // ── Toggle campos por tono de texto ──────────
  function toggleTextoTonoFields() {
    const tono = document.getElementById('txt-tono').value;
    const secciones = {
      formal:      'txt-sec-formal',
      casual:      'txt-sec-casual',
      profesional: 'txt-sec-profesional',
      creativo:    'txt-sec-creativo',
      persuasivo:  'txt-sec-persuasivo',
      tecnico:     'txt-sec-tecnico',
      empatico:    'txt-sec-empatico',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tono]) document.getElementById(secciones[tono]).style.display = 'block';
  }

  // ── Mostrar campos específicos de Tesis ────────
  // ── Selector de nivel académico en Tesis ──────
  function selectNivelTesis(nivel) {
    STATE.nivelTesis = nivel;
    const opts = {
      licenciatura: 'tesis-nivel-lic',
      maestria:     'tesis-nivel-mae',
      doctorado:    'tesis-nivel-doc',
    };
    const colores = { licenciatura: 'var(--doc)', maestria: 'var(--text-cat)', doctorado: 'var(--img)' };
    const bgs     = { licenciatura: '#34d39914', maestria: '#38bdf814', doctorado: '#c084fc14' };

    // Reset todos
    Object.values(opts).forEach(id => {
      const el = document.getElementById(id);
      el.style.borderColor = 'var(--border2)';
      el.style.background  = 'var(--card2)';
      el.querySelector('div:nth-child(2)').style.color = 'var(--t2)';
    });
    // Activar el elegido
    const el = document.getElementById(opts[nivel]);
    el.style.borderColor = colores[nivel];
    el.style.background  = bgs[nivel];
    el.querySelector('div:nth-child(2)').style.color = colores[nivel];

    // Mostrar campos extra
    ['licenciatura','maestria','doctorado'].forEach(n => {
      document.getElementById('tesis-extra-' + n).style.display = (n === nivel) ? 'block' : 'none';
    });
  }

  // ── Nivel académico genérico (reporte, resumen, etc.) ──
  // Solo actualiza STATE, no necesita UI extra porque usa un select simple
  function updateNivelAcademico(prefix) {
    // Nada más que hacer en el DOM, el valor se lee en generarPrompt()
  }

  // ── Toggle campos por tipo de documento ───────
  function toggleDocTipoFields() {
    const tipo = document.getElementById('doc-tipo').value;
    const secciones = {
      resumen:      'doc-sec-resumen',
      reporte:      'doc-sec-reporte',
      tesis:        'doc-sec-tesis',
      presentacion: 'doc-sec-presentacion',
      plan:         'doc-sec-plan',
      comparativo:  'doc-sec-comparativo',
      manual:       'doc-sec-manual',
      propuesta:    'doc-sec-propuesta',
      ficha:        'doc-sec-ficha',
      carta:        'doc-sec-carta',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tipo]) document.getElementById(secciones[tipo]).style.display = 'block';
  }

  // ── Mostrar campos condicionales según tipo de imagen ──
  function toggleImagenFields() {
    const tipo = document.getElementById('img-tipo').value;
    const secciones = {
      retrato:  'img-sec-retrato',
      producto: 'img-sec-producto',
      paisaje:  'img-sec-paisaje',
      logo:     'img-sec-logo',
      arte:     'img-sec-arte',
      escena:   'img-sec-escena',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tipo]) document.getElementById(secciones[tipo]).style.display = 'block';
  }

  // ── Mostrar campos condicionales según tipo de proyecto de código ──
  function toggleCodigoFields() {
    const tipo = document.getElementById('cod-tipo').value;
    const secciones = {
      script:      'cod-sec-script',
      funcion:     'cod-sec-funcion',
      'app-web':   'cod-sec-appweb',
      backend:     'cod-sec-backend',
      bd:          'cod-sec-bd',
      'app-movil': 'cod-sec-appmovil',
      bot:         'cod-sec-bot',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tipo]) document.getElementById(secciones[tipo]).style.display = 'block';
  }

  // ── Mostrar campos condicionales según tipo de análisis general ──
  function toggleGeneralFields() {
    const tipo = document.getElementById('gen-categoria-tarea').value;
    const secciones = {
      comparativo: 'gen-sec-comparativo',
      foda:        'gen-sec-foda',
      'causa-efecto': 'gen-sec-causa',
      resumen:     'gen-sec-resumen',
      ideas:       'gen-sec-ideas',
      opinion:     'gen-sec-opinion',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tipo]) document.getElementById(secciones[tipo]).style.display = 'block';
  }

  // ── Toggle campos Excel ────────────────────────
  function toggleExcelFields() {
    const tipo = document.getElementById('exc-tipo').value;
    const secciones = {
      presupuesto: 'exc-sec-presupuesto',
      inventario:  'exc-sec-inventario',
      dashboard:   'exc-sec-dashboard',
      financiero:  'exc-sec-financiero',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tipo]) document.getElementById(secciones[tipo]).style.display = 'block';
  }

  // ── Toggle campos Canva ────────────────────────
  function toggleCanvaFields() {
    const tipo = document.getElementById('can-tipo').value;
    const secciones = {
      post:         'can-sec-post',
      presentacion: 'can-sec-presentacion',
      infografia:   'can-sec-infografia',
    };
    Object.values(secciones).forEach(id => document.getElementById(id).style.display = 'none');
    if (secciones[tipo]) document.getElementById(secciones[tipo]).style.display = 'block';
  }

  // ── Mostrar/ocultar selector de nivel de humanización ──
  function toggleHumanizarNivel(prefix) {
    const checked = document.getElementById(prefix + '-humanizar').checked;
    document.getElementById(prefix + '-humanizar-nivel').style.display = checked ? 'block' : 'none';
  }

  // ── Banco de instrucciones de humanización por nivel ──
  // Se inyectan al final del prompt cuando el toggle está activo.
  const HUMANIZAR_INSTRUCCIONES = {
    poco: [
      'Evita frases típicas de IA como "es importante destacar", "en conclusión", "cabe mencionar" o "en resumen".',
      'Varía ligeramente la longitud de las oraciones, no todas del mismo tamaño.',
    ],
    medio: [
      'Evita frases típicas de IA como "es importante destacar", "en conclusión", "cabe mencionar", "en resumen" o "en el mundo actual".',
      'Varía la longitud de las oraciones: combina frases cortas y largas de forma natural.',
      'No uses una lista de bullets perfecta para todo; integra ideas en párrafos fluidos cuando tenga sentido.',
      'Usa un tono natural, como si lo escribiera una persona real pensando en voz alta, sin sonar a plantilla.',
      'Evita la simetría excesiva entre párrafos (que todos midan y se estructuren igual).',
    ],
    mucho: [
      'Evita por completo frases típicas de IA ("es importante destacar", "en conclusión", "cabe mencionar", "en resumen", "en el mundo actual", "a lo largo de", "por otro lado").',
      'Varía mucho la longitud y ritmo de las oraciones, incluye alguna oración corta y directa entre las largas.',
      'Escribe con voz personal, como si fuera una persona real con opinión propia, no un resumen neutral.',
      'No uses listas de bullets a menos que sea absolutamente necesario; prioriza párrafos con conexión natural de ideas.',
      'Permite pequeñas imperfecciones de estilo (repeticiones leves, alguna frase coloquial) para que no suene perfecto ni artificial.',
      'Evita la estructura predecible de "introducción-desarrollo-conclusión" calcada; que fluya como pensamiento natural.',
    ],
    antidetector: [
      'OBJETIVO PRINCIPAL: el texto debe pasar detectores de IA como GPTZero, Turnitin y Copyleaks sin ser marcado.',
      'Escribe con perplexidad alta: usa vocabulario variado, inesperado y no siempre el más "correcto" — como lo haría un humano real.',
      'Usa burstiness alta: alterna oraciones muy cortas con oraciones largas y complejas de forma impredecible. Ejemplo: "El resultado fue claro. Nadie lo esperaba, y eso cambió todo lo que creíamos saber sobre el proceso desde sus etapas más tempranas."',
      'Incluye alguna opinión personal subjetiva, duda o incertidumbre del autor ("creo que", "en mi opinión", "no estoy del todo seguro pero").',
      'Mete algún error menor intencional de estilo: una coma de más, una frase incompleta que se retoma, o una idea que se repite con otras palabras como lo haría un humano al escribir.',
      'Evita absolutamente: listas numeradas perfectas, párrafos todos del mismo largo, conectores lógicos predecibles ("además", "por otro lado", "en primer lugar", "finalmente").',
      'No uses palabras "banderas" de IA: "crucial", "fundamental", "es importante destacar", "en conclusión", "cabe señalar", "en el ámbito de", "en el contexto de", "a lo largo de la historia".',
      'Varía el inicio de cada párrafo — nunca dos párrafos seguidos que empiecen con el mismo tipo de oración.',
      'Incluye alguna referencia vaga o anécdota breve como lo haría un humano ("como me pasó una vez...", "algo similar ocurre cuando...", "recuerdo que se discutía mucho esto").',
      'El texto final debe sentirse escrito a mano, con las irregularidades naturales de un ser humano que piensa mientras escribe.',
    ]
  };

  function getHumanizarInstrucciones(prefix) {
    const checkbox = document.getElementById(prefix + '-humanizar');
    if (!checkbox || !checkbox.checked) return '';
    const nivel = document.getElementById(prefix + '-humanizar-select').value;
    const lista  = HUMANIZAR_INSTRUCCIONES[nivel] || [];
    const labels = {
      poco: 'Poco — evita frases robóticas',
      medio: 'Medio — tono natural',
      mucho: 'Mucho — voz personal',
      antidetector: '🛡️ Anti-detector — máxima humanización'
    };
    return `\n\nINSTRUCCIONES DE HUMANIZACIÓN (nivel: ${labels[nivel] || nivel}):\n${lista.map(i => '• ' + i).join('\n')}`;
  }

  // ── Datos de IAs por categoría ─────────────────
  const IAS = {
    imagen: [
      { emoji: '🎨', name: 'Midjourney' },
      { emoji: '🦁', name: 'Leonardo AI' },
      { emoji: '🟦', name: 'DALL·E 3' },
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '✨', name: 'GenSpark' },
      { emoji: '🔥', name: 'Adobe Firefly' },
      { emoji: '⚡', name: 'Stable Diffusion' },
      { emoji: '🌊', name: 'Flux' },
      { emoji: '🖌️', name: 'Ideogram' },
      { emoji: '🌟', name: 'Grok Aurora' },
      { emoji: '🎭', name: 'Kling Image' },
      { emoji: '🖼️', name: 'Adobe Express' },
    ],
    texto: [
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '🤖', name: 'Claude' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '🧠', name: 'Perplexity' },
      { emoji: '🌐', name: 'Copilot' },
      { emoji: '🦙', name: 'Llama' },
      { emoji: '✨', name: 'GenSpark' },
      { emoji: '🌟', name: 'Grok' },
      { emoji: '🔮', name: 'DeepSeek' },
      { emoji: '🧩', name: 'Mistral' },
    ],
    documento: [
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '🤖', name: 'Claude' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '📎', name: 'Copilot' },
      { emoji: '🧠', name: 'Perplexity' },
      { emoji: '📄', name: 'NotebookLM' },
      { emoji: '✨', name: 'GenSpark' },
      { emoji: '🔮', name: 'DeepSeek' },
      { emoji: '🌟', name: 'Grok' },
    ],
    video: [
      { emoji: '🎬', name: 'Kling AI' },
      { emoji: '🌊', name: 'Sora' },
      { emoji: '🎥', name: 'Runway' },
      { emoji: '🔮', name: 'Pika' },
      { emoji: '💫', name: 'Luma' },
      { emoji: '🎞️', name: 'Hailuo' },
      { emoji: '🎭', name: 'Vidu' },
      { emoji: '🌀', name: 'Wan AI' },
      { emoji: '🔆', name: 'Pixverse' },
      { emoji: '🎦', name: 'Invideo AI' },
    ],
    codigo: [
      { emoji: '🐙', name: 'GitHub Copilot' },
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '🤖', name: 'Claude' },
      { emoji: '🌐', name: 'Cursor' },
      { emoji: '⚡', name: 'Codeium' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '🔮', name: 'DeepSeek' },
      { emoji: '🧩', name: 'Windsurf' },
      { emoji: '🌟', name: 'Grok' },
      { emoji: '🦙', name: 'Llama Code' },
    ],
    general: [
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '🤖', name: 'Claude' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '🧠', name: 'Perplexity' },
      { emoji: '🌐', name: 'Copilot' },
      { emoji: '🦙', name: 'Llama' },
      { emoji: '✨', name: 'GenSpark' },
      { emoji: '🌟', name: 'Grok' },
      { emoji: '🔮', name: 'DeepSeek' },
      { emoji: '🧩', name: 'Mistral' },
    ],
    excel: [
      { emoji: '🤖', name: 'Claude' },
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '📎', name: 'Copilot' },
      { emoji: '✨', name: 'GenSpark' },
      { emoji: '🌟', name: 'Grok' },
    ],
    canva: [
      { emoji: '🎨', name: 'Canva AI' },
      { emoji: '💬', name: 'ChatGPT' },
      { emoji: '🤖', name: 'Claude' },
      { emoji: '💎', name: 'Gemini' },
      { emoji: '🔥', name: 'Adobe Firefly' },
      { emoji: '✨', name: 'GenSpark' },
    ],
  };

  // ── Ejemplos por categoría ─────────────────────
  const EJEMPLOS = {
    imagen: [
      'Foto realista de una persona en la playa al atardecer, sin modificar el rostro',
      'Arte concept de una ciudad futurista flotante con vegetación, paleta de colores cálidos',
      'Fotografía de moda en estudio, fondo neutro, iluminación dramática lateral',
      'Retrato cinematográfico en un mercado de flores colorido, bokeh natural',
    ],
    texto: [
      'Ensayo académico de 500 palabras sobre la cadena de suministro en México para una clase universitaria',
      'Correo profesional solicitando prórroga de entrega a un profesor, tono formal pero cercano',
      'Resumen ejecutivo de los beneficios del comercio internacional para una presentación de 5 minutos',
      'Explicación clara y sencilla del teorema de Bayes con un ejemplo de logística',
    ],
    documento: [
      'Analizar este PDF de logística y extraer los 5 puntos más importantes en formato tabla',
      'Crear un reporte ejecutivo con introducción, análisis y conclusiones sobre Incoterms 2020',
      'Estructurar un plan de negocio para una startup de última milla en CDMX',
      'Redactar una ficha técnica de producto para exportación de aceite de oliva a Europa',
    ],
    video: [
      'Clip de 5 segundos de un dron sobrevolando una ciudad al amanecer, estilo cinematográfico 4K',
      'Animación de un logo con efecto de partículas brillantes, fondo oscuro, 3 segundos',
      'Persona caminando por un bosque de bambú, cámara dolly, atmósfera serena y zen',
      'Time-lapse de un puerto marítimo lleno de contenedores, noche, luces de actividad',
    ],
    codigo: [
      'Función en Python que lee un CSV y calcula el costo total con descuentos aplicados',
      'Página HTML con formulario de cotización con IVA calculado automáticamente en tiempo real',
      'Script de JavaScript que filtra y ordena una lista de productos por precio y categoría',
      'Consulta SQL que obtiene los 10 productos más vendidos del último mes con su total',
    ],
    general: [
      'Analiza los pros y contras del nearshoring en México desde la perspectiva logística',
      'Explica la diferencia entre FOB, CIF y DDP con un ejemplo práctico de exportación',
      'Dame 10 ideas de negocio basadas en logística sostenible para emprendedores jóvenes',
      'Resume en 5 puntos clave la importancia de la innovación en la cadena de suministro',
    ],
    excel: [
      'Crear un presupuesto mensual personal con categorías de gastos y gráfica de distribución',
      'Tabla de control de inventario con alertas de stock mínimo y formato condicional',
      'Dashboard de ventas con KPIs, tendencia mensual y comparativa por producto',
      'Modelo de amortización de préstamo con desglose de capital e intereses por mes',
    ],
    canva: [
      'Post de Instagram para anunciar descuento del 30% en una tienda de ropa juvenil',
      'Presentación de 10 slides para proyecto escolar sobre logística sostenible',
      'Infografía de los 5 pasos del proceso de exportación de México a Europa',
      'Flyer para evento universitario de feria de empleo en logística e ingeniería',
    ]
  };

  // ── Colores de categoría ───────────────────────
  const CAT_COLORS = {
    imagen:    'var(--img)',
    texto:     'var(--text-cat)',
    documento: 'var(--doc)',
    video:     'var(--video)',
    codigo:    'var(--code)',
    general:   'var(--general)',
    excel:     'var(--excel)',
    canva:     'var(--canva)',
  };

  // ── SELECCIONAR CATEGORÍA ──────────────────────
  function selectCat(chip) {
    document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('selected'));
    chip.classList.add('selected');
    STATE.categoria = chip.dataset.cat;
    STATE.ia = null;
    opciones.alCambiarCategoria?.(STATE.categoria);

    // Mostrar sección IA
    const secIA = document.getElementById('sec-ia');
    secIA.style.display = 'block';
    renderIAs(STATE.categoria);

    // Mostrar ejemplos
    renderEjemplos(STATE.categoria);

    // Mostrar formulario correcto
    document.querySelectorAll('.dyn-form').forEach(f => f.classList.remove('active'));
    document.getElementById('form-' + STATE.categoria).classList.add('active');
    document.getElementById('sec-form').style.display = 'block';

    // Actualizar icono del form
    const iconos = { imagen:'🖼️', texto:'✍️', documento:'📄', video:'🎬', codigo:'💻', general:'🌐', excel:'📊', canva:'🎨' };
    const titulos = { imagen:'Describe la imagen', texto:'Describe el texto', documento:'Describe el documento', video:'Describe el video', codigo:'Describe el código', general:'Describe tu tarea', excel:'Describe lo que necesitas en Excel', canva:'Describe tu diseño en Canva' };
    document.getElementById('form-icon').textContent = iconos[STATE.categoria];
    document.getElementById('form-title').textContent = titulos[STATE.categoria];
    document.getElementById('form-icon').style.background = CAT_COLORS[STATE.categoria] + '22';

    // Botón generar y toggle de agentes
    document.getElementById('btn-gen').style.display = 'block';
    document.getElementById('agents-toggle-bar').style.display = 'flex';

    // Steps
    actualizarSteps(2);

    // Scroll suave
    setTimeout(() => secIA.scrollIntoView({ behavior:'smooth', block:'nearest' }), 100);
  }

  // ── RENDERIZAR IAs ─────────────────────────────
  function renderIAs(cat) {
    const grid = document.getElementById('ia-grid');
    grid.innerHTML = '';
    IAS[cat].forEach(ia => {
      const chip = document.createElement('div');
      chip.className = 'ia-chip';
      chip.innerHTML = `<span class="ia-emoji">${ia.emoji}</span><span class="ia-name">${ia.name}</span>`;
      chip.onclick = () => selectIA(chip, ia.name);
      grid.appendChild(chip);
    });
  }

  // ── SELECCIONAR IA ─────────────────────────────
  function selectIA(chip, nombre) {
    document.querySelectorAll('.ia-chip').forEach(c => c.classList.remove('selected'));
    chip.classList.add('selected');
    STATE.ia = nombre;
    actualizarSteps(3);
  }

  // ── RENDERIZAR EJEMPLOS ────────────────────────
  function renderEjemplos(cat) {
    const sec = document.getElementById('sec-examples');
    const list = document.getElementById('examples-list');
    sec.style.display = 'block';
    list.innerHTML = '';
    EJEMPLOS[cat].forEach(ej => {
      const pill = document.createElement('div');
      pill.className = 'example-pill';
      pill.textContent = ej;
      pill.onclick = () => aplicarEjemplo(cat, ej);
      list.appendChild(pill);
    });
  }

  // ── APLICAR EJEMPLO AL FORMULARIO ─────────────
  function aplicarEjemplo(cat, texto) {
    const mapId = {
      imagen: 'img-escena',
      texto: 'txt-tarea',
      documento: 'doc-tarea',
      video: 'vid-desc',
      codigo: 'cod-tarea',
      general: 'gen-tarea',
    };
    const el = document.getElementById(mapId[cat]);
    if (el) {
      el.value = texto;
      el.focus();
      el.style.borderColor = 'var(--img)';
      setTimeout(() => el.style.borderColor = '', 1500);
    }
  }

  // ── ACTUALIZAR STEPS ───────────────────────────
  function actualizarSteps(paso) {
    for (let i = 1; i <= 4; i++) {
      const el = document.getElementById('step' + i + '-indicator');
      el.classList.remove('active', 'done');
      if (i < paso) el.classList.add('done');
      else if (i === paso) el.classList.add('active');
    }
  }

  // ── GENERAR PROMPT ─────────────────────────────
  function generarPrompt() {
    const cat = STATE.categoria;
    const ia  = STATE.ia || 'cualquier IA';

    if (!cat) { alert('Selecciona una categoría primero 😊'); return; }

      // ── Modo normal: animación rápida
    const overlay = document.getElementById('generating-overlay');
    overlay.classList.add('visible');
    setTimeout(() => {
      _ejecutarGeneracion(cat, ia);
      overlay.classList.remove('visible');
    }, 900);
  }


  function _ejecutarGeneracion(cat, ia) {
    let prompt = '';

    // ---- IMAGEN ----
    if (cat === 'imagen') {
      const tipoImg    = getSelectValue('img-tipo');
      const escena     = document.getElementById('img-escena').value.trim();
      const estilo     = getSelectValue('img-estilo');
      const luz        = getSelectValue('img-luz');
      const lugar      = document.getElementById('img-lugar').value.trim();
      const ratio      = getSelectValue('img-ratio');
      const extra      = document.getElementById('img-extra').value.trim();
      const conPersona = STATE.conPersona;

      if (!escena) { alert('Describe la escena primero ✏️'); return; }
      if (conPersona === null) { alert('Indica si la imagen incluirá personas 👆'); return; }

      // Construir prompt profesional
      let mainParts = [];
      let negParts  = ['blurry, deformed, low quality, watermark, text overlay, oversaturated, ugly, artifacts, pixelated'];
      let preInstrucciones = ''; // info extra de producto/logo, se agrega antes del prompt final

      // Campos específicos según tipo de imagen
      if (tipoImg === 'retrato') {
        const encuadre = getSelectValue('img-ret-encuadre');
        const fondo    = getSelectValue('img-ret-fondo');
        const angulo   = getSelectValue('img-ret-angulo');
        const uso      = getSelectValue('img-ret-uso');
        mainParts.push('portrait photography');
        if (encuadre) mainParts.push(encuadre);
        if (fondo)    mainParts.push(fondo);
        if (angulo)   mainParts.push(angulo);
        if (uso)      mainParts.push(`intended use: ${uso}`);
      } else if (tipoImg === 'producto') {
        const nombre   = document.getElementById('img-prod-nombre').value.trim();
        const fondo    = getSelectValue('img-prod-fondo');
        const angulo   = getSelectValue('img-prod-angulo');
        const luz      = getSelectValue('img-prod-luz');
        const contexto = getSelectValue('img-prod-contexto');
        const uso      = getSelectValue('img-prod-uso');
        const marca    = document.getElementById('img-prod-marca').value.trim();
        mainParts.push('professional product photography');
        if (nombre)   mainParts.push(`product: ${nombre}`);
        if (fondo)    mainParts.push(fondo);
        if (angulo)   mainParts.push(angulo);
        if (luz)      mainParts.push(luz);
        if (contexto) mainParts.push(contexto);
        if (uso)      mainParts.push(`intended for ${uso}`);
        if (marca)    mainParts.push(marca);
      } else if (tipoImg === 'paisaje') {
        const tipo         = getSelectValue('img-pais-tipo');
        const clima        = getSelectValue('img-pais-clima');
        const perspectiva  = getSelectValue('img-pais-perspectiva');
        mainParts.push('landscape photography');
        if (tipo)        mainParts.push(tipo);
        if (clima)       mainParts.push(clima);
        if (perspectiva) mainParts.push(perspectiva);
      } else if (tipoImg === 'logo') {
        const nombre     = document.getElementById('img-logo-nombre').value.trim();
        const industria  = getSelectValue('img-logo-industria');
        const estiloLogo = getSelectValue('img-logo-estilo');
        const colores    = document.getElementById('img-logo-colores').value.trim();
        const version    = getSelectValue('img-logo-version');
        const uso        = getSelectValue('img-logo-uso');
        mainParts.push('logo design, vector style, clean and professional');
        if (nombre)    mainParts.push(`brand name: "${nombre}"`);
        if (industria) mainParts.push(`${industria} industry`);
        if (estiloLogo) mainParts.push(estiloLogo);
        if (colores)   mainParts.push(`brand colors: ${colores}`);
        if (version)   mainParts.push(version);
        if (uso)       mainParts.push(`will be used on ${uso}`);
      } else if (tipoImg === 'arte') {
        const tecnica    = getSelectValue('img-arte-tecnica');
        const paleta     = document.getElementById('img-arte-paleta').value.trim();
        const referencia = document.getElementById('img-arte-referencia').value.trim();
        mainParts.push('concept art, illustration');
        if (tecnica)    mainParts.push(tecnica);
        if (paleta)     mainParts.push(`color palette: ${paleta}`);
        if (referencia) mainParts.push(`inspired by: ${referencia}`);
      } else if (tipoImg === 'escena') {
        const elementos    = document.getElementById('img-esc-elementos').value.trim();
        const composicion  = getSelectValue('img-esc-composicion');
        if (elementos)   mainParts.push(`scene featuring: ${elementos}`);
        if (composicion) mainParts.push(composicion);
      }

      // Estilo primero (contexto base)
      if (estilo) mainParts.push(estilo);

      if (conPersona === 'real') {
        // --- PERSONA REAL (con protección de rostro) ---
        const npersonas  = getSelectValue('img-npersonas');
        const ropa       = document.getElementById('img-ropa').value.trim();
        const pose       = document.getElementById('img-pose').value.trim();
        const rostro     = document.getElementById('img-rostro').checked;
        const piel       = document.getElementById('img-piel').checked;
        const expresion  = document.getElementById('img-expresion').checked;

        mainParts.push(`photo of ${npersonas}`);
        mainParts.push(escena);
        if (ropa)  mainParts.push(`wearing ${ropa}`);
        if (pose)  mainParts.push(pose);
        if (lugar) mainParts.push(`in ${lugar}`);
        if (luz)   mainParts.push(luz);
        mainParts.push('sharp focus, professional photography, 8K resolution, ultra detailed');
        if (extra) mainParts.push(extra);

        let faceInstructions = [];
        if (rostro)    faceInstructions.push('CRITICAL: DO NOT alter, modify, or change facial features in any way — preserve the exact face as given in the reference image');
        if (piel)      faceInstructions.push('natural skin texture, realistic pores, no heavy retouching or AI smoothing');
        if (expresion) faceInstructions.push('natural authentic expression, not forced or artificial');

        prompt = mainParts.join(', ');
        if (faceInstructions.length) {
          prompt += `\n\n[FACE PRESERVATION — HIGH PRIORITY:\n${faceInstructions.map(f => '• ' + f).join('\n')}]`;
          negParts.push('distorted face, changed face, different person, wrong facial features, plastic skin, over-smoothed skin, unnatural expression');
        }

        const tipsIA = {
          'Leonardo AI':      '💡 Tip Leonardo: usa "Image to Image" con tu foto de referencia. Pon Image Strength en 0.4–0.6 para modificar el entorno sin alterar el rostro.',
          'Midjourney':       '💡 Tip Midjourney: usa --cref [URL de tu foto] para referencia de personaje. Añade --cw 100 para máxima consistencia de rostro.',
          'DALL·E 3':         '💡 Tip DALL·E 3: sube tu foto y pega el prompt. Indica explícitamente "mantén el rostro exactamente como en la foto".',
          'ChatGPT':          '💡 Tip ChatGPT: sube la foto de referencia junto al prompt. Escribe "usa esta foto como referencia visual, no cambies el rostro".',
          'Gemini':           '💡 Tip Gemini: adjunta tu imagen y el prompt. Especifica "mantén la identidad facial de la persona en la imagen".',
          'GenSpark':         '💡 Tip GenSpark: activa "Face Lock" o "Reference Face" si está disponible y sube tu foto de referencia.',
          'Adobe Firefly':    '💡 Tip Firefly: usa "Generative Fill" para modificar solo el fondo/ropa sin tocar el rostro.',
          'Stable Diffusion': '💡 Tip SD: usa ControlNet con modo "IP-Adapter Face ID" para preservar el rostro. Inpainting para cambios parciales.',
          'Grok Aurora':      '💡 Tip Grok: adjunta la foto de referencia al prompt y especifica qué elementos quieres modificar.',
        };
        if (tipsIA[ia]) prompt += `\n\n${tipsIA[ia]}`;

      } else if (conPersona === 'random') {
        // --- PERSONAS RANDOM (caras inventadas por la IA) ---
        const npersonas = getSelectValue('img-npersonas-r');
        const ropa      = document.getElementById('img-ropa-r').value.trim();
        const pose      = document.getElementById('img-pose-r').value.trim();

        mainParts.push(`${npersonas}`);
        mainParts.push(escena);
        if (ropa)  mainParts.push(`wearing ${ropa}`);
        if (pose)  mainParts.push(pose);
        if (lugar) mainParts.push(`in ${lugar}`);
        if (luz)   mainParts.push(luz);
        mainParts.push('diverse people, varied faces, candid and natural, sharp focus, professional photography, 8K, ultra detailed');
        if (extra) mainParts.push(extra);

        prompt = mainParts.join(', ');
        // Sin protección de rostro — la IA inventa las caras libremente

      } else {
        // --- SIN PERSONAS ---
        mainParts.push(escena);
        if (lugar) mainParts.push(`located in ${lugar}`);
        if (luz)   mainParts.push(luz);
        mainParts.push('no people, no humans, no figures, no faces');
        mainParts.push('highly detailed, professional photography, 8K, sharp focus, stunning composition');
        if (extra) mainParts.push(extra);

        prompt = mainParts.join(', ');
        negParts.push('people, humans, person, figure, man, woman, child, crowd');
      }

      prompt += `\n\nNegative prompt: ${negParts.join(', ')}`;
      if (ratio) prompt += `\n\n${ratio}`;
      if (ia === 'Midjourney' && !conPersona) prompt += ' --q 2 --s 750';
    }

    // ---- TEXTO ----
    else if (cat === 'texto') {
      const tarea     = document.getElementById('txt-tarea').value.trim();
      const tonoVal   = document.getElementById('txt-tono').value;
      const ext       = getSelectValue('txt-ext');
      const audiencia = document.getElementById('txt-audiencia').value.trim();
      const idioma    = getSelectValue('txt-idioma');
      const contexto  = document.getElementById('txt-contexto').value.trim();

      if (!tarea) { alert('Describe qué quieres que escriba la IA ✏️'); return; }

      // Labels de tono
      const tonoLabels = {
        formal: 'formal y académico', casual: 'casual y conversacional',
        profesional: 'profesional y directo', creativo: 'creativo y narrativo',
        persuasivo: 'persuasivo y argumentativo', tecnico: 'técnico y especializado',
        empatico: 'empático y motivacional'
      };

      prompt = `Actúa como un redactor experto y profesional.\n\n`;
      prompt += `TAREA: ${tarea}\n\n`;
      prompt += `INSTRUCCIONES OBLIGATORIAS:\n`;
      if (tonoVal) prompt += `• Tono: ${tonoLabels[tonoVal] || tonoVal}\n`;
      if (ext)       prompt += `• Extensión: ${ext}\n`;
      if (idioma)    prompt += `• Idioma de respuesta: ${idioma}\n`;
      if (audiencia) prompt += `• Audiencia objetivo: ${audiencia}\n`;

      // Campos específicos por tono
      if (tonoVal === 'formal') {
        const tipo   = getSelectValue('txt-formal-tipo');
        const cita   = getSelectValue('txt-formal-cita');
        const estruc = getSelectValue('txt-formal-estructura');
        if (tipo)   prompt += `• Tipo de texto: ${tipo}\n`;
        if (cita)   prompt += `• Citación: ${cita}\n`;
        if (estruc) prompt += `• Estructura: ${estruc}\n`;
      } else if (tonoVal === 'casual') {
        const plat   = getSelectValue('txt-casual-plataforma');
        const emoji  = getSelectValue('txt-casual-emojis');
        if (plat)  prompt += `• Plataforma de uso: ${plat}\n`;
        if (emoji) prompt += `• Emojis: ${emoji}\n`;
      } else if (tonoVal === 'profesional') {
        const tipo  = getSelectValue('txt-prof-tipo');
        const form  = getSelectValue('txt-prof-formalidad');
        if (tipo) prompt += `• Tipo de texto: ${tipo}\n`;
        if (form) prompt += `• Nivel de formalidad: ${form}\n`;
      } else if (tonoVal === 'creativo') {
        const tipo   = getSelectValue('txt-cre-tipo');
        const pov    = getSelectValue('txt-cre-pov');
        const genero = document.getElementById('txt-cre-genero').value.trim();
        if (tipo)   prompt += `• Tipo de texto creativo: ${tipo}\n`;
        if (pov)    prompt += `• Punto de vista: ${pov}\n`;
        if (genero) prompt += `• Género/atmósfera: ${genero}\n`;
      } else if (tonoVal === 'persuasivo') {
        const obj = getSelectValue('txt-pers-objetivo');
        const arg = getSelectValue('txt-pers-arg');
        if (obj) prompt += `• Objetivo: ${obj}\n`;
        if (arg) prompt += `• Tipo de argumentación: ${arg}\n`;
      } else if (tonoVal === 'tecnico') {
        const area    = document.getElementById('txt-tec-area').value.trim();
        const nivel   = getSelectValue('txt-tec-nivel');
        const glosario = getSelectValue('txt-tec-glosario');
        if (area)    prompt += `• Área técnica: ${area}\n`;
        if (nivel)   prompt += `• Nivel del lector: ${nivel}\n`;
        if (glosario) prompt += `• Glosario: ${glosario}\n`;
      } else if (tonoVal === 'empatico') {
        const sit = getSelectValue('txt-emp-situacion');
        const cta = getSelectValue('txt-emp-cta');
        if (sit) prompt += `• Situación: ${sit}\n`;
        if (cta) prompt += `• Llamada a la acción: ${cta}\n`;
      }

      prompt += `• Redacción fluida, concreta y sin frases de relleno\n`;
      prompt += `• Comienza directamente con el contenido desde la primera línea\n`;
      if (contexto)  prompt += `\nCONTEXTO ADICIONAL: ${contexto}\n`;
      prompt += getHumanizarInstrucciones('txt');
      prompt += `\n\nIMPORTANTE: No expliques lo que vas a hacer ni des preámbulos. Entrega el texto listo para usar, sin comentarios previos.`;
    }

    // ---- DOCUMENTO ----
    else if (cat === 'documento') {
      const tarea   = document.getElementById('doc-tarea').value.trim();
      const tipo    = document.getElementById('doc-tipo').value;
      const formato = getSelectValue('doc-formato');
      const dest    = document.getElementById('doc-dest').value.trim();
      const ext     = getSelectValue('doc-ext');
      const notas   = document.getElementById('doc-notas').value.trim();

      if (!tarea) { alert('Describe qué documento necesitas ✏️'); return; }
      if (!tipo)  { alert('Elige el tipo de documento 👆'); return; }

      // Campos comunes a todos los tipos
      const basePrompt = (rolExperto, etiqueta) => {
        let p = `${rolExperto}\n\nTAREA: ${tarea}\n\nESPECIFICACIONES:\n`;
        p += `• Tipo de documento: ${etiqueta}\n`;
        if (dest)    p += `• Dirigido a: ${dest}\n`;
        if (ext)     p += `• Extensión: ${ext}\n`;
        if (formato) p += `• Formato de salida: ${formato}\n`;
        if (notas)   p += `• Instrucciones especiales: ${notas}\n`;
        return p;
      };

      if (tipo === 'tesis') {
        const nivel       = STATE.nivelTesis;
        const capitulo    = getSelectValue('tesis-capitulo');
        const metodologia = getSelectValue('tesis-metodologia');
        const tema        = document.getElementById('tesis-tema').value.trim();
        const citacion    = getSelectValue('tesis-citacion');

        // Labels de nivel
        const nivelLabels = {
          licenciatura: 'Tesis de Licenciatura',
          maestria:     'Tesis de Maestría',
          doctorado:    'Disertación Doctoral',
        };
        const nivelRol = {
          licenciatura: 'Eres un asesor académico experto en redacción de tesis de licenciatura.',
          maestria:     'Eres un asesor de posgrado experto en investigación científica y redacción de tesis de maestría.',
          doctorado:    'Eres un asesor doctoral con experiencia en investigación de frontera y producción de conocimiento original.',
        };

        prompt = `${nivelRol[nivel] || 'Eres un asesor de tesis experto en redacción académica y metodología de la investigación.'}\n\n`;
        prompt += `TAREA: ${tarea}\n\n`;
        prompt += `ESPECIFICACIONES DE LA TESIS:\n`;
        if (nivel)       prompt += `• Nivel académico: ${nivelLabels[nivel] || nivel}\n`;
        if (tema)        prompt += `• Tema/título: ${tema}\n`;
        if (capitulo)    prompt += `• Sección a desarrollar: ${capitulo}\n`;
        if (metodologia) prompt += `• Metodología: ${metodologia}\n`;
        if (citacion)    prompt += `• Citación: ${citacion}\n`;
        if (dest)        prompt += `• Dirigido a: ${dest}\n`;
        if (ext)         prompt += `• Extensión: ${ext}\n`;
        if (formato)     prompt += `• Formato: ${formato}\n`;
        if (notas)       prompt += `• Notas especiales: ${notas}\n`;

        // Campos específicos por nivel
        if (nivel === 'licenciatura') {
          const tipoLic = getSelectValue('tesis-lic-tipo');
          if (tipoLic) prompt += `• Tipo de trabajo: ${tipoLic}\n`;
          prompt += `• Nivel de profundidad: introductoria-intermedia, comprensión sólida del tema y aplicación básica del método científico\n`;
          prompt += `• Lenguaje académico formal pero accesible para el nivel de licenciatura\n`;
        } else if (nivel === 'maestria') {
          const tipoMae = getSelectValue('tesis-mae-tipo');
          const arte    = getSelectValue('tesis-mae-arte');
          if (tipoMae) prompt += `• Tipo de maestría: ${tipoMae}\n`;
          if (arte)    prompt += `• Estado del arte: ${arte}\n`;
          prompt += `• Nivel de profundidad avanzado: marco teórico robusto, revisión exhaustiva de literatura, aportación aplicada al campo\n`;
          prompt += `• Lenguaje académico riguroso con posicionamiento teórico claro\n`;
        } else if (nivel === 'doctorado') {
          const contrib   = document.getElementById('tesis-doc-contribucion').value.trim();
          const revision  = getSelectValue('tesis-doc-revision');
          const paradigma = document.getElementById('tesis-doc-paradigma').value.trim();
          if (contrib)   prompt += `• Contribución original al conocimiento: ${contrib}\n`;
          if (revision)  prompt += `• Revisión de literatura: ${revision}\n`;
          if (paradigma) prompt += `• Paradigma/postura teórica: ${paradigma}\n`;
          prompt += `• Máximo rigor metodológico y epistemológico\n`;
          prompt += `• La contribución debe ser claramente original, verificable y posicionada en el debate académico actual\n`;
        }

        prompt += `• Coherencia con el método científico en todo momento\n`;
        prompt += `• Sé claro cuando cites ejemplos ilustrativos vs fuentes verificadas\n`;

      } else if (tipo === 'resumen') {
        const nivel    = getSelectValue('doc-res-nivel');
        const que      = document.getElementById('doc-res-que').value.trim();
        const objetivo = getSelectValue('doc-res-objetivo');
        const secc     = document.getElementById('doc-res-secciones').value.trim();
        prompt = basePrompt('Eres un experto en comunicación ejecutiva y síntesis de información.', 'Resumen ejecutivo');
        if (nivel)    prompt += `• Nivel académico: ${nivel}\n`;
        if (que)      prompt += `• ¿Resumen de qué?: ${que}\n`;
        if (objetivo) prompt += `• Objetivo: ${objetivo}\n`;
        if (secc)     prompt += `• Secciones: ${secc}\n`;
        prompt += `• Conciso, directo y orientado a la toma de decisiones\n• Máximo una página, lenguaje claro y sin tecnicismos innecesarios\n`;

      } else if (tipo === 'reporte') {
        const nivel   = getSelectValue('doc-rep-nivel');
        const materia = document.getElementById('doc-rep-materia').value.trim();
        const cita    = getSelectValue('doc-rep-cita');
        const secc    = document.getElementById('doc-rep-secciones').value.trim();
        prompt = basePrompt('Eres un experto en redacción académica y técnica.', 'Reporte académico');
        if (nivel)   prompt += `• Nivel académico: ${nivel}\n`;
        if (materia) prompt += `• Materia/área: ${materia}\n`;
        if (cita)    prompt += `• Citación: ${cita}\n`;
        if (secc)    prompt += `• Secciones requeridas: ${secc}\n`;
        prompt += `• Lenguaje académico formal\n• Argumentación bien sustentada con evidencia o fuentes\n`;

      } else if (tipo === 'presentacion') {
        const nivel  = getSelectValue('doc-pres-nivel');
        const slides = getSelectValue('doc-pres-slides');
        const notas2 = getSelectValue('doc-pres-notas');
        const temas  = document.getElementById('doc-pres-temas').value.trim();
        prompt = basePrompt('Eres un experto en comunicación visual y diseño de presentaciones.', 'Estructura de presentación');
        if (nivel)  prompt += `• Nivel académico: ${nivel}\n`;
        if (slides) prompt += `• Número de slides: ${slides}\n`;
        if (temas)  prompt += `• Temas/secciones: ${temas}\n`;
        if (notas2) prompt += `• Notas del presentador: ${notas2}\n`;
        prompt += `• Para cada slide indica: TÍTULO, PUNTOS CLAVE (máximo 3-4 bullets cortos), y si aplica, sugerencia visual\n• Flujo narrativo claro de un slide al siguiente\n`;

      } else if (tipo === 'plan') {
        const nombre = document.getElementById('doc-plan-nombre').value.trim();
        const etapa  = getSelectValue('doc-plan-etapa');
        const secc   = document.getElementById('doc-plan-secciones').value.trim();
        prompt = basePrompt('Eres un consultor de negocios experto en emprendimiento y estrategia empresarial.', 'Plan de negocios');
        if (nombre) prompt += `• Negocio/idea: ${nombre}\n`;
        if (etapa)  prompt += `• Etapa del negocio: ${etapa}\n`;
        if (secc)   prompt += `• Secciones requeridas: ${secc}\n`;
        prompt += `• Lenguaje profesional y orientado a resultados\n• Incluye datos o métricas de referencia cuando sea útil\n`;

      } else if (tipo === 'comparativo') {
        const nivel    = getSelectValue('doc-comp-nivel');
        const a        = document.getElementById('doc-comp-a').value.trim();
        const b        = document.getElementById('doc-comp-b').value.trim();
        const criterios = document.getElementById('doc-comp-criterios').value.trim();
        prompt = basePrompt('Eres un analista experto en evaluación y toma de decisiones.', 'Análisis comparativo');
        if (nivel)     prompt += `• Nivel académico: ${nivel}\n`;
        if (a && b)    prompt += `• Comparando: "${a}" vs "${b}"\n`;
        if (criterios) prompt += `• Criterios de comparación: ${criterios}\n`;
        prompt += `• Presenta los criterios de forma clara, idealmente en tabla\n• Conclusión sobre cuál opción es más conveniente y en qué contexto\n`;

      } else if (tipo === 'manual') {
        const nivel  = getSelectValue('doc-man-nivel-acad');
        const que    = document.getElementById('doc-man-que').value.trim();
        const nivelU = getSelectValue('doc-man-nivel');
        const visual = getSelectValue('doc-man-visual');
        prompt = basePrompt('Eres un experto en documentación técnica y redacción de manuales.', 'Manual / guía');
        if (nivel)  prompt += `• Nivel académico: ${nivel}\n`;
        if (que)    prompt += `• Manual de: ${que}\n`;
        if (nivelU) prompt += `• Nivel del usuario: ${nivelU}\n`;
        if (visual) prompt += `• Elementos visuales: ${visual}\n`;
        prompt += `• Instrucciones claras y paso a paso\n• Usa numeración para los pasos\n• Lenguaje directo y sin ambigüedades\n`;

      } else if (tipo === 'propuesta') {
        const que      = document.getElementById('doc-prop-que').value.trim();
        const para2    = document.getElementById('doc-prop-para').value.trim();
        const objetivo = document.getElementById('doc-prop-objetivo').value.trim();
        prompt = basePrompt('Eres un experto en elaboración de propuestas formales y comunicación corporativa.', 'Propuesta formal');
        if (que)      prompt += `• Propuesta de: ${que}\n`;
        if (para2)    prompt += `• Dirigida a: ${para2}\n`;
        if (objetivo) prompt += `• Objetivo: lograr que el lector ${objetivo}\n`;
        prompt += `• Tono profesional y persuasivo\n• Estructura: contexto, problema/oportunidad, solución propuesta, beneficios, siguiente paso\n`;

      } else if (tipo === 'ficha') {
        const nombre = document.getElementById('doc-fic-nombre').value.trim();
        const uso    = getSelectValue('doc-fic-uso');
        const datos  = document.getElementById('doc-fic-datos').value.trim();
        prompt = basePrompt('Eres un especialista en documentación técnica y normativa.', 'Ficha técnica');
        if (nombre) prompt += `• Producto/proceso: ${nombre}\n`;
        if (uso)    prompt += `• Uso previsto: ${uso}\n`;
        if (datos)  prompt += `• Datos a incluir: ${datos}\n`;
        prompt += `• Formato estructurado en secciones o tabla\n• Lenguaje técnico preciso y sin ambigüedades\n`;

      } else if (tipo === 'carta') {
        const tipoCarta   = getSelectValue('doc-car-tipo');
        const remitente   = document.getElementById('doc-car-remitente').value.trim();
        const asunto      = document.getElementById('doc-car-asunto').value.trim();
        prompt = basePrompt('Eres un experto en comunicación formal y redacción corporativa.', tipoCarta || 'Carta / comunicado');
        if (remitente) prompt += `• Remitente: ${remitente}\n`;
        if (asunto)    prompt += `• Asunto/motivo: ${asunto}\n`;
        if (dest)      prompt += `• Destinatario: ${dest}\n`;
        prompt += `• Estructura estándar de carta formal: lugar y fecha, destinatario, saludo, cuerpo, cierre, firma\n• Lenguaje cortés, directo y sin rodeos innecesarios\n`;

      } else {
        // Tipo personalizado (otro)
        prompt = basePrompt('Eres un experto en creación de documentos profesionales.', tipo);
        prompt += `• Lenguaje profesional, claro y bien estructurado\n• Secciones bien definidas y ordenadas lógicamente\n`;
      }

      prompt += getHumanizarInstrucciones('doc');
      prompt += `\n\nINICIA EL DOCUMENTO DIRECTAMENTE. No hagas introducción previa ni expliques lo que harás.`;
    }

    // ---- VIDEO ----
    else if (cat === 'video') {
      const desc           = document.getElementById('vid-desc').value.trim();
      const camara         = getSelectValue('vid-camara');
      const dur             = getSelectValue('vid-dur');
      const estilo          = getSelectValue('vid-estilo');
      const mood            = document.getElementById('vid-mood').value.trim();
      const notas           = document.getElementById('vid-notas').value.trim();
      const conPersonaVideo = STATE.conPersonaVideo;

      if (!desc) { alert('Describe el video que quieres ✏️'); return; }
      if (conPersonaVideo === null) { alert('Indica si el video incluirá personas 👆'); return; }

      let partes   = [];
      let negParts = ['shaky camera, blurry motion, distorted, watermark, text overlay, low quality, flickering, artifacts, jumpcuts'];

      if (estilo) partes.push(estilo);

      if (conPersonaVideo === 'real') {
        // --- PERSONA REAL (con protección de rostro) ---
        const npersonas    = getSelectValue('vid-npersonas');
        const ropa         = document.getElementById('vid-ropa').value.trim();
        const accion       = document.getElementById('vid-accion').value.trim();
        const emocion      = document.getElementById('vid-emocion').value.trim();
        const encuadre     = getSelectValue('vid-encuadre');
        const rostro       = document.getElementById('vid-rostro').checked;
        const consistencia = document.getElementById('vid-consistencia').checked;
        const expresion    = document.getElementById('vid-expresion').checked;

        partes.push(`video of ${npersonas}`);
        partes.push(desc);
        if (ropa)     partes.push(`wearing ${ropa}`);
        if (accion)   partes.push(accion);
        if (emocion)  partes.push(`expression: ${emocion}`);
        if (encuadre) partes.push(encuadre);
        if (camara) partes.push(camara);
        if (dur)    partes.push(dur);
        if (mood)   partes.push(`overall mood: ${mood}`);
        partes.push('smooth motion, cinematic quality, sharp focus, professional color grading');
        if (notas)  partes.push(notas);

        let faceInstructions = [];
        if (rostro)       faceInstructions.push('CRITICAL: DO NOT alter, modify, or change facial features in any way — preserve the exact face as given in the reference image/video');
        if (consistencia) faceInstructions.push('maintain consistent facial identity across all frames, no morphing or drifting features');
        if (expresion)     faceInstructions.push('natural authentic facial expressions and gestures, not forced or robotic');

        prompt = partes.join(', ');
        if (faceInstructions.length) {
          prompt += `\n\n[FACE PRESERVATION — HIGH PRIORITY:\n${faceInstructions.map(f => '• ' + f).join('\n')}]`;
          negParts.push('distorted face, changed face, different person, face morphing between frames, wrong facial features, unnatural expression');
        }

        const tipsVideoIA = {
          'Kling AI': '💡 Tip Kling: usa la función "Image to Video" subiendo tu foto de referencia para mantener el rostro consistente.',
          'Runway':   '💡 Tip Runway: usa "Gen-3 Image to Video" con tu foto como primer frame de referencia.',
          'Pika':     '💡 Tip Pika: sube tu imagen de referencia y activa "Character Consistency" si está disponible.',
          'Luma':     '💡 Tip Luma: usa "Keyframes" con tu foto como referencia inicial para mantener el rostro.',
          'Sora':     '💡 Tip Sora: describe explícitamente que se debe mantener la identidad de la persona en la referencia subida.',
          'Hailuo':   '💡 Tip Hailuo: usa la opción de imagen de referencia y especifica que no se altere el rostro.',
        };
        if (tipsVideoIA[ia]) prompt += `\n\n${tipsVideoIA[ia]}`;

      } else if (conPersonaVideo === 'random') {
        // --- PERSONAS RANDOM ---
        const npersonas = getSelectValue('vid-npersonas-r');
        const ropa      = document.getElementById('vid-ropa-r').value.trim();
        const edad      = getSelectValue('vid-edad-r');
        const etnia     = getSelectValue('vid-etnia-r');
        const accion    = document.getElementById('vid-accion-r').value.trim();
        const emocion   = document.getElementById('vid-emocion-r').value.trim();

        partes.push(`video of ${npersonas}`);
        partes.push(desc);
        if (ropa)    partes.push(`wearing ${ropa}`);
        if (edad)    partes.push(edad);
        if (etnia)   partes.push(etnia);
        if (accion)  partes.push(accion);
        if (emocion) partes.push(`expression: ${emocion}`);
        if (camara) partes.push(camara);
        if (dur)    partes.push(dur);
        if (mood)   partes.push(`overall mood: ${mood}`);
        partes.push('natural and candid movement, smooth motion, cinematic quality, professional color grading');
        if (notas)  partes.push(notas);

        prompt = partes.join(', ');
        // Sin protección de rostro — la IA inventa las caras libremente

      } else {
        // --- SIN PERSONAS ---
        partes.push(desc);
        if (camara) partes.push(camara);
        if (dur)    partes.push(dur);
        if (mood)   partes.push(`overall mood: ${mood}`);
        partes.push('no people, no humans, no figures');
        partes.push('smooth motion, cinematic quality, sharp focus, professional color grading');
        if (notas)  partes.push(notas);

        prompt = partes.join(', ');
        negParts.push('people, humans, person, figure, man, woman, child');
      }

      prompt += `\n\nNegative prompt: ${negParts.join(', ')}`;
    }

    // ---- CÓDIGO ----
    else if (cat === 'codigo') {
      const tipoProyecto = getSelectValue('cod-tipo');
      const tarea    = document.getElementById('cod-tarea').value.trim();
      const lang     = getSelectValue('cod-lang');
      const nivel    = getSelectValue('cod-nivel');
      const libs     = document.getElementById('cod-libs').value.trim();
      const contexto = document.getElementById('cod-contexto').value.trim();

      if (!tipoProyecto) { alert('Indica el tipo de proyecto 👆'); return; }
      if (!tarea) { alert('Describe qué necesitas que haga el código ✏️'); return; }

      const labelsProyecto = {
        script: 'script de automatización', funcion: 'función o fragmento de código',
        'app-web': 'aplicación web (frontend)', backend: 'backend / API',
        bd: 'base de datos / consultas', 'app-movil': 'aplicación móvil', bot: 'bot / integración'
      };

      prompt = `Eres un desarrollador de software experto${lang ? ` especializado en ${lang}` : ''}.\n\n`;
      prompt += `TAREA: ${tarea}\n\n`;
      prompt += `REQUISITOS:\n`;
      prompt += `• Tipo de proyecto: ${labelsProyecto[tipoProyecto] || tipoProyecto}\n`;
      if (lang)     prompt += `• Lenguaje: ${lang}\n`;

      // Campos específicos por tipo de proyecto
      if (tipoProyecto === 'script') {
        const trigger = getSelectValue('cod-script-trigger');
        const datos   = document.getElementById('cod-script-datos').value.trim();
        const output  = document.getElementById('cod-script-output').value.trim();
        const errores = getSelectValue('cod-script-errores');
        if (trigger) prompt += `• Forma de ejecución: ${trigger}\n`;
        if (datos)   prompt += `• Datos/archivos que procesa: ${datos}\n`;
        if (output)  prompt += `• Resultado esperado: ${output}\n`;
        if (errores) prompt += `• Manejo de errores: ${errores}\n`;
      } else if (tipoProyecto === 'funcion') {
        const params = document.getElementById('cod-func-params').value.trim();
        const ret    = document.getElementById('cod-func-return').value.trim();
        const tests  = getSelectValue('cod-func-tests');
        if (params) prompt += `• Parámetros de entrada: ${params}\n`;
        if (ret)    prompt += `• Valor de retorno: ${ret}\n`;
        if (tests)  prompt += `• Pruebas: ${tests}\n`;
      } else if (tipoProyecto === 'app-web') {
        const fw     = getSelectValue('cod-appweb-framework');
        const resp   = getSelectValue('cod-appweb-responsive');
        const api    = getSelectValue('cod-appweb-api');
        const estado = getSelectValue('cod-appweb-estado');
        if (fw)     prompt += `• Framework de UI: ${fw}\n`;
        if (resp)   prompt += `• Responsive: ${resp}\n`;
        if (api)    prompt += `• Conexión a API: ${api}\n`;
        if (estado) prompt += `• Estado global: ${estado}\n`;
      } else if (tipoProyecto === 'backend') {
        const fw        = getSelectValue('cod-backend-framework');
        const auth      = getSelectValue('cod-backend-auth');
        const endpoints = document.getElementById('cod-backend-endpoints').value.trim();
        const bd        = getSelectValue('cod-backend-bd');
        if (fw)        prompt += `• Framework backend: ${fw}\n`;
        if (auth)      prompt += `• Autenticación: ${auth}\n`;
        if (endpoints) prompt += `• Endpoints requeridos: ${endpoints}\n`;
        if (bd)        prompt += `• Base de datos: ${bd}\n`;
      } else if (tipoProyecto === 'bd') {
        const motor     = getSelectValue('cod-bd-motor');
        const operacion = getSelectValue('cod-bd-operacion');
        const tablas    = document.getElementById('cod-bd-tablas').value.trim();
        if (motor)     prompt += `• Motor de base de datos: ${motor}\n`;
        if (operacion) prompt += `• Tipo de operación: ${operacion}\n`;
        if (tablas)    prompt += `• Tablas/colecciones: ${tablas}\n`;
      } else if (tipoProyecto === 'app-movil') {
        const plat     = getSelectValue('cod-appmovil-plataforma');
        const vistas   = document.getElementById('cod-appmovil-vistas').value.trim();
        const permisos = document.getElementById('cod-appmovil-permisos').value.trim();
        if (plat)     prompt += `• Plataforma: ${plat}\n`;
        if (vistas)   prompt += `• Pantallas/vistas: ${vistas}\n`;
        if (permisos) prompt += `• Permisos del dispositivo: ${permisos}\n`;
      } else if (tipoProyecto === 'bot') {
        const plat     = getSelectValue('cod-bot-plataforma');
        const comandos = document.getElementById('cod-bot-comandos').value.trim();
        const api      = document.getElementById('cod-bot-api').value.trim();
        if (plat)     prompt += `• Plataforma del bot: ${plat}\n`;
        if (comandos) prompt += `• Comandos/funciones: ${comandos}\n`;
        if (api)      prompt += `• APIs/servicios externos: ${api}\n`;
      }

      if (nivel)    prompt += `• Nivel de comentarios: ${nivel}\n`;
      if (libs)     prompt += `• Librerías/frameworks permitidos: ${libs}\n`;
      if (contexto) prompt += `• Contexto: ${contexto}\n`;
      prompt += `• El código debe ser funcional, limpio y seguir buenas prácticas\n`;
      prompt += `• Manejo de errores donde sea necesario\n`;
      prompt += `• Nombres de variables descriptivos en español o inglés, consistentes\n`;
      prompt += `\nENTREGA: Solo el código listo para ejecutar${nivel && nivel.includes('comentario') ? ' con los comentarios solicitados' : ''}. Si asumes algo, explícalo en máximo 2 líneas al final.`;
    }

    // ---- GENERAL ----
    else if (cat === 'general') {
      const tipoTarea = getSelectValue('gen-categoria-tarea');
      const tarea    = document.getElementById('gen-tarea').value.trim();
      const rol      = getSelectValue('gen-rol');
      const tipo     = getSelectValue('gen-tipo');
      const contexto = document.getElementById('gen-contexto').value.trim();
      const no       = document.getElementById('gen-no').value.trim();

      if (!tipoTarea) { alert('Indica el tipo de análisis o tarea 👆'); return; }
      if (!tarea) { alert('Describe tu tarea ✏️'); return; }

      if (rol) prompt += `${rol}\n\n`;
      else     prompt += `Eres un asistente experto y altamente capacitado.\n\n`;
      prompt += `TAREA: ${tarea}\n\n`;

      // Campos específicos según tipo de análisis
      let extraEspecifico = '';
      if (tipoTarea === 'comparativo') {
        const a = document.getElementById('gen-comp-a').value.trim();
        const b = document.getElementById('gen-comp-b').value.trim();
        const criterios = document.getElementById('gen-comp-criterios').value.trim();
        if (a && b) extraEspecifico += `• Compara específicamente: "${a}" vs "${b}"\n`;
        if (criterios) extraEspecifico += `• Criterios de comparación: ${criterios}\n`;
      } else if (tipoTarea === 'foda') {
        const sujeto = document.getElementById('gen-foda-sujeto').value.trim();
        if (sujeto) extraEspecifico += `• Sujeto del análisis FODA: ${sujeto}\n`;
        extraEspecifico += `• Estructura la respuesta en Fortalezas, Oportunidades, Debilidades y Amenazas\n`;
      } else if (tipoTarea === 'causa-efecto') {
        const fenomeno = document.getElementById('gen-causa-fenomeno').value.trim();
        if (fenomeno) extraEspecifico += `• Fenómeno a analizar: ${fenomeno}\n`;
        extraEspecifico += `• Distingue claramente causas raíz, causas secundarias y efectos directos/indirectos\n`;
      } else if (tipoTarea === 'resumen') {
        const nivelResumen = getSelectValue('gen-resumen-nivel');
        if (nivelResumen) extraEspecifico += `• Nivel de detalle: ${nivelResumen}\n`;
      } else if (tipoTarea === 'ideas') {
        const cantidad = getSelectValue('gen-ideas-cantidad');
        if (cantidad) extraEspecifico += `• Cantidad de ideas: ${cantidad}\n`;
        extraEspecifico += `• Ideas variadas, evita repetir el mismo enfoque en varias\n`;
      } else if (tipoTarea === 'opinion') {
        const postura = getSelectValue('gen-opinion-postura');
        if (postura) extraEspecifico += `• Postura a defender: ${postura}\n`;
        extraEspecifico += `• Argumenta con razones sólidas, no solo afirmaciones\n`;
      }

      if (contexto) prompt += `CONTEXTO: ${contexto}\n\n`;
      prompt += `FORMATO DE RESPUESTA:\n`;
      if (extraEspecifico) prompt += extraEspecifico;
      if (tipo) prompt += `• ${tipo}\n`;
      prompt += `• Respuestas concretas, sin rodeos ni frases de relleno\n`;
      prompt += `• Usa datos, ejemplos o evidencia cuando sea relevante\n`;
      prompt += `• Profundidad adecuada: ni superficial ni excesivamente larga\n`;
      if (no) prompt += `\nEVITA: ${no}`;
      prompt += getHumanizarInstrucciones('gen');
      prompt += `\n\nComienza directamente con la respuesta.`;
    }

    // ---- EXCEL ----
    else if (cat === 'excel') {
      const tarea  = document.getElementById('exc-tarea').value.trim();
      const tipo   = getSelectValue('exc-tipo');
      const nivel  = getSelectValue('exc-nivel');
      const instrs = getSelectValue('exc-instrucciones');
      const notas  = document.getElementById('exc-notas').value.trim();

      if (!tarea) { alert('Describe qué necesitas en Excel ✏️'); return; }

      const tipoLabels = {
        presupuesto: 'presupuesto / control de gastos',
        inventario:  'inventario / catálogo',
        dashboard:   'dashboard / tablero de indicadores',
        analisis:    'análisis de datos / estadísticas',
        formulario:  'formulario o base de datos',
        financiero:  'modelo financiero / proyección',
        academico:   'tabla académica / calificaciones',
      };

      prompt = `Eres un experto en Microsoft Excel y hojas de cálculo.\n\n`;
      prompt += `TAREA: ${tarea}\n\n`;
      prompt += `ESPECIFICACIONES:\n`;
      if (tipo)  prompt += `• Tipo de hoja: ${tipoLabels[tipo] || tipo}\n`;
      if (nivel) prompt += `• Nivel del usuario: ${nivel}\n`;

      if (tipo === 'presupuesto') {
        const periodo    = getSelectValue('exc-pres-periodo');
        const moneda     = getSelectValue('exc-pres-moneda');
        const categorias = document.getElementById('exc-pres-categorias').value.trim();
        if (periodo)    prompt += `• Período: ${periodo}\n`;
        if (moneda)     prompt += `• Moneda: ${moneda}\n`;
        if (categorias) prompt += `• Categorías de gasto: ${categorias}\n`;
      } else if (tipo === 'inventario') {
        const columnas = document.getElementById('exc-inv-columnas').value.trim();
        const alertas  = getSelectValue('exc-inv-alertas');
        if (columnas) prompt += `• Columnas: ${columnas}\n`;
        if (alertas)  prompt += `• Alertas de stock: ${alertas}\n`;
      } else if (tipo === 'dashboard') {
        const kpis     = document.getElementById('exc-dash-kpis').value.trim();
        const graficas = getSelectValue('exc-dash-graficas');
        if (kpis)     prompt += `• KPIs/métricas: ${kpis}\n`;
        if (graficas) prompt += `• Tipos de gráfica: ${graficas}\n`;
      } else if (tipo === 'financiero') {
        const tipoFin = getSelectValue('exc-fin-tipo');
        const tiempo  = getSelectValue('exc-fin-tiempo');
        if (tipoFin) prompt += `• Tipo de modelo: ${tipoFin}\n`;
        if (tiempo)  prompt += `• Horizonte de tiempo: ${tiempo}\n`;
      }

      if (notas)  prompt += `• Notas especiales: ${notas}\n`;
      if (instrs) prompt += `• ${instrs}\n`;
      prompt += `\nINSTRUCCIONES DE FORMATO:\n`;
      prompt += `• Describe la estructura de la hoja: nombres de columnas, filas, rangos\n`;
      prompt += `• Incluye las fórmulas exactas de Excel que se necesitan (con sintaxis correcta)\n`;
      prompt += `• Indica qué celdas deben tener formato condicional, validación de datos o listas desplegables\n`;
      prompt += `• Si aplica, explica cómo crear gráficas paso a paso\n`;
      prompt += `• Responde de forma ordenada, lista para implementar sin conocimientos avanzados\n`;
    }

    // ---- CANVA ----
    else if (cat === 'canva') {
      const tarea     = document.getElementById('can-tarea').value.trim();
      const tipo      = getSelectValue('can-tipo');
      const colores   = document.getElementById('can-colores').value.trim();
      const estilo    = getSelectValue('can-estilo');
      const texto     = document.getElementById('can-texto').value.trim();
      const audiencia = document.getElementById('can-audiencia').value.trim();
      const notas     = document.getElementById('can-notas').value.trim();

      if (!tarea) { alert('Describe qué quieres diseñar en Canva ✏️'); return; }

      const tipoLabels = {
        post: 'post para redes sociales', presentacion: 'presentación / slides',
        flyer: 'flyer / volante', logo: 'logo',
        banner: 'banner / portada', infografia: 'infografía', cv: 'CV / currículum',
      };

      prompt = `Actúa como un diseñador gráfico profesional experto en Canva.\n\n`;
      prompt += `TAREA: ${tarea}\n\n`;
      prompt += `ESPECIFICACIONES DEL DISEÑO:\n`;
      if (tipo)      prompt += `• Tipo de diseño: ${tipoLabels[tipo] || tipo}\n`;
      if (colores)   prompt += `• Paleta de colores / identidad: ${colores}\n`;
      if (estilo)    prompt += `• Estilo visual: ${estilo}\n`;
      if (texto)     prompt += `• Texto principal a incluir: ${texto}\n`;
      if (audiencia) prompt += `• Audiencia objetivo: ${audiencia}\n`;

      if (tipo === 'post') {
        const red = getSelectValue('can-post-red');
        const obj = getSelectValue('can-post-obj');
        if (red) prompt += `• Red social y dimensión: ${red}\n`;
        if (obj) prompt += `• Objetivo del post: ${obj}\n`;
      } else if (tipo === 'presentacion') {
        const slides = getSelectValue('can-pres-slides');
        const est    = getSelectValue('can-pres-estilo');
        if (slides) prompt += `• Número de slides: ${slides}\n`;
        if (est)    prompt += `• Estilo de presentación: ${est}\n`;
      } else if (tipo === 'infografia') {
        const datos  = document.getElementById('can-info-datos').value.trim();
        const orient = getSelectValue('can-info-orient');
        if (datos)  prompt += `• Información a incluir: ${datos}\n`;
        if (orient) prompt += `• Orientación: ${orient}\n`;
      }

      if (notas) prompt += `• Notas adicionales: ${notas}\n`;
      prompt += `\nINSTRUCCIONES DE DISEÑO:\n`;
      prompt += `• Describe la composición visual: qué va en cada zona (superior, central, inferior)\n`;
      prompt += `• Especifica tipografía sugerida (tipo de fuente, tamaño relativo, peso)\n`;
      prompt += `• Indica la jerarquía visual: qué elemento llama más la atención primero\n`;
      prompt += `• Sugiere qué tipo de imágenes o iconos complementan el diseño\n`;
      prompt += `• Entrega el prompt listo para usarse en Canva AI o para guiar el diseño manualmente\n`;
    }

    // ── Mostrar resultado ──
    // Agregar contexto de PDF si está activo (solo en modo normal, no agentes)
    if (typeof PDF_INCLUIR !== 'undefined' && PDF_INCLUIR && PDF_TEXTO) {
      prompt += `\n\n--- CONTEXTO DEL PDF ADJUNTO ---\n${PDF_TEXTO.substring(0, 8000)}${PDF_TEXTO.length > 8000 ? '\n[Texto truncado a 8000 caracteres]' : ''}`;
    }
    document.getElementById('prompt-output').textContent = prompt;
    document.getElementById('result-ia-tag').textContent = `Optimizado para: ${ia}`;
    const box = document.getElementById('result-box');
    box.classList.add('visible');
    actualizarSteps(4);
    setTimeout(() => box.scrollIntoView({ behavior:'smooth', block:'nearest' }), 100);
  }

  // ── COPIAR ─────────────────────────────────────
  async function copiarPrompt() {
    const texto = document.getElementById('prompt-output').textContent;
    try {
      await navigator.clipboard.writeText(texto);
      const btn = document.getElementById('btn-copy');
      btn.textContent = '✅ ¡Copiado!';
      btn.classList.add('copied');
      setTimeout(() => { btn.textContent = '📋 Copiar'; btn.classList.remove('copied'); }, 2500);
    } catch {
      alert('Selecciona el texto y cópialo manualmente');
    }
  }


  // ── RENDERIZAR HISTORIAL ───────────────────────
  function renderHistorial() {
    const sec  = document.getElementById('history-section');
    const list = document.getElementById('history-list');

    if (!STATE.historial.length) { sec.style.display = 'none'; return; }

    sec.style.display = 'block';
    list.innerHTML = '';

    STATE.historial.forEach((item, i) => {
      const catLabels = { imagen:'🖼️ Imagen', texto:'✍️ Texto', documento:'📄 Doc', video:'🎬 Video', codigo:'💻 Código', general:'🌐 General', excel:'📊 Excel', canva:'🎨 Canva' };
      const div = document.createElement('div');
      div.className = 'hist-item';
      div.innerHTML = `
        <div class="hist-meta">
          <span class="hist-cat" style="background:${CAT_COLORS[item.cat]}18;color:${CAT_COLORS[item.cat]}">${catLabels[item.cat] || '⚡ Prompt'}</span>
          <span class="hist-cat" style="background:#ffffff08;color:var(--t3)">→ ${escaparHTML(item.ia)}</span>
          <span class="hist-time">${escaparHTML(item.fecha ? item.fecha + ' · ' + item.hora : item.hora)}</span>
        </div>
        <div class="hist-preview">${escaparHTML(item.texto.replace(/\n/g,' '))}</div>
      `;
      div.onclick = () => {
        document.getElementById('prompt-output').textContent = item.texto;
        document.getElementById('result-box').classList.add('visible');
        document.getElementById('result-box').scrollIntoView({ behavior:'smooth', block:'nearest' });
      };
      list.appendChild(div);
    });
  }

  // ── LIMPIAR HISTORIAL ──────────────────────────
  function limpiarHistorial() {
    STATE.historial = [];
    try { localStorage.removeItem(LS_KEY); } catch {}
    renderHistorial();
  }

  // ── RESET TODO ─────────────────────────────────
  function resetTodo() {
    STATE.categoria = null;
    STATE.ia = null;
    STATE.conPersona = null;
    STATE.conPersonaVideo = null;

    document.querySelectorAll('.cat-chip').forEach(c => c.classList.remove('selected'));
    document.querySelectorAll('.ia-chip').forEach(c => c.classList.remove('selected'));
    document.getElementById('sec-ia').style.display = 'none';
    document.getElementById('sec-examples').style.display = 'none';
    document.getElementById('sec-form').style.display = 'none';
    document.getElementById('btn-gen').style.display = 'none';
    document.getElementById('agents-toggle-bar').style.display = 'none';
    document.getElementById('result-box').classList.remove('visible');

    // Reset toggle agentes
    const agCb = document.getElementById('agents-checkbox');
    if (agCb) { agCb.checked = false; }
    document.getElementById('agents-toggle-bar').classList.remove('active-mode');
    document.getElementById('btn-gen').textContent = '⚡ Generar Prompt';

    // Reset selectores de personas (imagen y video)
    ['opt-sin-persona','opt-random-persona','opt-con-persona','vid-opt-sin','vid-opt-random','vid-opt-real'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.style.borderColor = 'var(--border2)';
        el.style.background  = 'var(--card2)';
        el.querySelector('div:nth-child(2)').style.color = 'var(--t2)';
      }
    });
    document.getElementById('sec-personas-random').style.display = 'none';
    document.getElementById('sec-personas').style.display = 'none';
    document.getElementById('vid-sec-random').style.display = 'none';
    document.getElementById('vid-sec-real').style.display = 'none';
    document.getElementById('doc-sec-tesis').style.display = 'none';
    STATE.nivelTesis = null;
    ['tesis-extra-licenciatura','tesis-extra-maestria','tesis-extra-doctorado'].forEach(id => document.getElementById(id).style.display = 'none');
    ['tesis-nivel-lic','tesis-nivel-mae','tesis-nivel-doc'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.style.borderColor = 'var(--border2)'; el.style.background = 'var(--card2)'; el.querySelector('div:nth-child(2)').style.color = 'var(--t2)'; }
    });
    ['doc-sec-resumen','doc-sec-reporte','doc-sec-tesis','doc-sec-presentacion','doc-sec-plan','doc-sec-comparativo','doc-sec-manual','doc-sec-propuesta','doc-sec-ficha','doc-sec-carta'].forEach(id => document.getElementById(id).style.display = 'none');
    document.getElementById('txt-humanizar-nivel').style.display = 'none';
    document.getElementById('doc-humanizar-nivel').style.display = 'none';
    document.getElementById('gen-humanizar-nivel').style.display = 'none';

    // Reset secciones condicionales nuevas (imagen, código, general)
    ['img-sec-retrato','img-sec-producto','img-sec-paisaje','img-sec-logo','img-sec-arte','img-sec-escena'].forEach(id => document.getElementById(id).style.display = 'none');
    ['txt-sec-formal','txt-sec-casual','txt-sec-profesional','txt-sec-creativo','txt-sec-persuasivo','txt-sec-tecnico','txt-sec-empatico'].forEach(id => document.getElementById(id).style.display = 'none');
    ['cod-sec-script','cod-sec-funcion','cod-sec-appweb','cod-sec-backend','cod-sec-bd','cod-sec-appmovil','cod-sec-bot'].forEach(id => document.getElementById(id).style.display = 'none');
    ['gen-sec-comparativo','gen-sec-foda','gen-sec-causa','gen-sec-resumen','gen-sec-ideas','gen-sec-opinion'].forEach(id => document.getElementById(id).style.display = 'none');
    ['exc-sec-presupuesto','exc-sec-inventario','exc-sec-dashboard','exc-sec-financiero'].forEach(id => document.getElementById(id).style.display = 'none');
    ['can-sec-post','can-sec-presentacion','can-sec-infografia'].forEach(id => document.getElementById(id).style.display = 'none');

    // Limpiar inputs y los campos de "Otro" generados dinámicamente
    document.querySelectorAll('input[type=text], textarea').forEach(el => el.value = '');
    document.querySelectorAll('select').forEach(el => el.value = '');
    document.querySelectorAll('input[type=checkbox]').forEach(el => el.checked = true);
    // Los toggles de "humanizar" deben quedar apagados por default (no todos los checkboxes son de protección de rostro)
    ['txt-humanizar','doc-humanizar','gen-humanizar'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.checked = false;
    });
    document.querySelectorAll('[id$="__otro_input"]').forEach(el => el.remove());

    opciones.alCambiarCategoria?.(null);
    actualizarSteps(1);
    // Reset PDF
    limpiarPDF();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }


  // ── Estado PDF ─────────────────────────────────
  let PDF_TEXTO = '';
  let PDF_INCLUIR = false;

  // ── Drag & Drop ────────────────────────────────
  function pdfDragOver(e) {
    e.preventDefault();
    document.getElementById('pdf-dropzone').style.borderColor = 'var(--img)';
    document.getElementById('pdf-dropzone').style.background  = '#c084fc08';
  }

  function pdfDragLeave(e) {
    document.getElementById('pdf-dropzone').style.borderColor = 'var(--border2)';
    document.getElementById('pdf-dropzone').style.background  = 'transparent';
  }

  function pdfDrop(e) {
    e.preventDefault();
    document.getElementById('pdf-dropzone').style.borderColor = 'var(--border2)';
    document.getElementById('pdf-dropzone').style.background  = 'transparent';
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') procesarPDF(file);
    else alert('Por favor sube un archivo .pdf');
  }

  function pdfFileSelected(e) {
    const file = e.target.files[0];
    if (file) procesarPDF(file);
  }

  // ── Procesar PDF ───────────────────────────────
  async function procesarPDF(file) {
    document.getElementById('pdf-progress').style.display = 'block';
    document.getElementById('pdf-result').style.display   = 'none';
    document.getElementById('pdf-progress-text').textContent = `Leyendo "${file.name}"...`;

    try {
      await cargarPdfJs();
      if (typeof pdfjsLib === 'undefined') {
        throw new Error('PDF.js no está disponible. Verifica tu conexión a internet.');
      }

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let textoCompleto = '';
      const totalPaginas = pdf.numPages;

      for (let i = 1; i <= totalPaginas; i++) {
        document.getElementById('pdf-progress-text').textContent = `Procesando página ${i} de ${totalPaginas}...`;
        const page    = await pdf.getPage(i);
        const content = await page.getTextContent();
        const textoPagina = content.items.map(item => item.str).join(' ');
        textoCompleto += `\n--- Página ${i} ---\n${textoPagina}\n`;
      }

      PDF_TEXTO = textoCompleto.trim();
      document.getElementById('pdf-progress').style.display = 'none';
      document.getElementById('pdf-result').style.display   = 'block';
      document.getElementById('pdf-chars').textContent = `${PDF_TEXTO.length.toLocaleString()} caracteres · ${totalPaginas} páginas`;
      document.getElementById('pdf-texto-preview').textContent = PDF_TEXTO.substring(0, 2000) + (PDF_TEXTO.length > 2000 ? '\n\n[... texto continúa ...]' : '');

    } catch (err) {
      document.getElementById('pdf-progress').style.display = 'none';
      alert('Error al leer el PDF: ' + err.message + '\n\nIntenta con otro archivo o verifica que el PDF no esté protegido.');
    }
  }

  function copiarTextoPDF(evento) {
    if (!PDF_TEXTO) return;
    const btn = evento && evento.currentTarget;
    navigator.clipboard.writeText(PDF_TEXTO).then(() => {
      if (!btn) return;
      btn.textContent = '✅ Copiado';
      setTimeout(() => btn.textContent = '📋 Copiar texto', 2000);
    });
  }

  function agregarPDFalPrompt() {
    if (!PDF_TEXTO) return;
    PDF_INCLUIR = true;
    document.getElementById('pdf-agregar-aviso').style.display = 'block';
  }

  function limpiarPDF() {
    PDF_TEXTO    = '';
    PDF_INCLUIR  = false;
    const inp = document.getElementById('pdf-input');
    if (inp) inp.value = '';
    const prog = document.getElementById('pdf-progress');
    const res  = document.getElementById('pdf-result');
    const aviso = document.getElementById('pdf-agregar-aviso');
    if (prog)  prog.style.display  = 'none';
    if (res)   res.style.display   = 'none';
    if (aviso) aviso.style.display = 'none';
  }

  // ── Guardar prompts en localStorage ───────────
  // Nota: funciona en este dispositivo/navegador.
  // Cuando migres a web app, solo reemplaza estas funciones
  // con llamadas a tu API (POST /api/prompts, GET /api/prompts)

  const LS_KEY = 'echoforge-ai_favoritos';

  function cargarFavoritos() {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    } catch { return []; }
  }

  function guardarFavoritoLS(item) {
    try {
      const lista = cargarFavoritos();
      lista.unshift(item);
      if (lista.length > 20) lista.pop(); // máximo 20 favoritos
      localStorage.setItem(LS_KEY, JSON.stringify(lista));
      return true;
    } catch { return false; }
  }

  // Override del botón guardar para usar localStorage

  function guardarHistorial() {
    const texto = document.getElementById('prompt-output').textContent;
    if (!texto) return;

    const item = {
      cat:   STATE.categoria,
      ia:    STATE.ia || '—',
      texto,
      hora:  new Date().toLocaleTimeString('es-MX', { hour:'2-digit', minute:'2-digit' }),
      fecha: new Date().toLocaleDateString('es-MX'),
    };

    STATE.historial.unshift(item);
    if (STATE.historial.length > 10) STATE.historial.pop();
    guardarFavoritoLS(item);
    renderHistorial();

    const btn = document.querySelector('.btn-save');
    const original = btn.textContent;
    btn.textContent = '✅ Guardado';
    setTimeout(() => btn.textContent = original, 2000);
  }


  // ── Arranque ──
  STATE.historial = cargarFavoritos().slice(0, 10);
  renderHistorial();
  if (opciones.categoriaInicial) {
    const chip = document.querySelector('.pc .cat-chip[data-cat="' + opciones.categoriaInicial + '"]');
    if (chip) selectCat(chip);
  }
  window.EF = { selectCat, toggleImagenFields, togglePersonas, toggleTextoTonoFields, toggleHumanizarNivel, toggleDocTipoFields, updateNivelAcademico, selectNivelTesis, toggleVidPersonas, toggleCodigoFields, toggleGeneralFields, toggleExcelFields, toggleCanvaFields, generarPrompt, copiarPrompt, guardarHistorial, resetTodo, pdfDragOver, pdfDragLeave, pdfDrop, pdfFileSelected, copiarTextoPDF, agregarPDFalPrompt, limpiarPDF, limpiarHistorial };
  return () => { delete window.EF; };
}
