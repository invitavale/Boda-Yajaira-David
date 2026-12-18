/* =========================================================
   Boda Yajaira & David — lógica de la invitación
   ========================================================= */

// ---------- CONFIGURACIÓN (editar para cada boda) ----------
const FECHA_BODA = '2027-03-20T18:30:00-04:00';
// Nombre por invitado y confirmación: panel Invitavale (invitavale-rsvp.js, data-iv-evento en <body>).
const UBICACIONES = {
    ceremony: 'https://maps.app.goo.gl/8ySvzNhiZj94DKgK8',   // Hyatt Centric, Santo Domingo
    reception: 'https://maps.app.goo.gl/8ySvzNhiZj94DKgK8'
};

let isPlaying = false;

// ---------- Video de entrada: al tocar se reproduce; al terminar se ve el sobre colonial ----------
function setupIntroVideo(alTerminar) {
    const capa = document.getElementById('videoOverlay');
    if (!capa) { alTerminar(); return; }
    const video = document.getElementById('introVideo');
    let empezo = false, termino = false;

    function terminar() {
        if (termino) return;
        termino = true;
        capa.classList.add('is-leaving');                                      // el destello dorado se funde con el sobre
        setTimeout(function () { capa.remove(); }, 1200);
        alTerminar();
    }
    function play() {
        if (empezo) return;
        empezo = true;
        capa.classList.add('is-playing');
        const m = document.getElementById('bgMusic');                         // se desbloquea la música con el toque (iPhone)
        if (m) { m.muted = true; const q = m.play(); if (q && q.then) q.then(function () { m.pause(); m.currentTime = 0; m.muted = false; }).catch(function () { m.muted = false; }); else m.muted = false; }
        if (!video) { terminar(); return; }
        video.addEventListener('timeupdate', function () {
            if (video.duration && video.currentTime >= video.duration - 0.6) terminar();
        });
        video.addEventListener('ended', terminar);
        video.addEventListener('error', terminar);
        const p = video.play();
        if (p && p.catch) p.catch(terminar);
        setTimeout(terminar, 11000);
    }
    capa.addEventListener('click', play);
    capa.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') play(); });
    capa.tabIndex = 0;
}

// ---------- Intro: el sobre se abre y se queda como el sobre de la portada ----------
function setupIntroEnvelope() {
    const overlay = document.getElementById('introOverlay');
    if (!overlay) { document.body.classList.remove('intro-activa'); enterInvitation(); return; }
    const sobre = document.getElementById('sobre');
    const arco = document.getElementById('arcoPortada');
    let opened = false;
    document.documentElement.style.overflow = 'hidden';
    window.scrollTo(0, 0);

    function moverSobreAlArco() {
        const ab = document.getElementById('sobreArco');
        if (!sobre || !arco || !ab) return;
        const s = ab.getBoundingClientRect();     // el sobre ya abierto (arco completo)
        const r = arco.getBoundingClientRect();   // el arco de la portada
        const k = r.width / s.width;
        const dx = (r.left + r.width / 2) - (s.left + s.width / 2);
        const dy = (r.top + r.height / 2) - (s.top + s.height / 2);
        sobre.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + k + ')';
    }

    function open() {
        if (opened) return;
        opened = true;
        startMusic();
        overlay.classList.add('is-opening');                                   // el sello se rompe y la solapa se abre
        setTimeout(function () {                                               // se va la info de la entrada y llega la invitación
            overlay.classList.add('is-leaving');
            moverSobreAlArco();
            enterInvitation();
        }, 2000);
        setTimeout(function () {                                               // el sobre queda convertido en el de la portada
            document.body.classList.remove('intro-activa');
            overlay.classList.add('se-va');
        }, 3400);
        setTimeout(function () {
            overlay.remove();
            document.documentElement.style.overflow = '';
        }, 4000);
    }
    overlay.addEventListener('click', open);
    setupIntroVideo(function () { setTimeout(open, 900); });            // al terminar el video, el sobre se abre solo
}

// ---------- Parallax suave de los adornos al hacer scroll ----------
function setupParallax() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const grupos = [
        ['.hoja-flot', 0.14], ['.sello-flot', 0.09], ['.sobre-flot', 0.07],
        ['.carta', 0.05], ['.etq-mini', 0.06], ['.etq-regalo', 0.06]
    ];
    const items = [];
    grupos.forEach(function (g) {
        document.querySelectorAll(g[0]).forEach(function (el) { items.push([el, g[1]]); });
    });
    let pendiente = false;
    function pintar() {
        pendiente = false;
        const mitad = window.innerHeight / 2;
        items.forEach(function (it) {
            const r = it[0].getBoundingClientRect();
            if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
            const centro = r.top + r.height / 2 - (it[2] || 0);   // sin contar el desplazamiento anterior
            const y = (centro - mitad) * -it[1];
            it[2] = y;
            it[0].style.translate = '0 ' + y.toFixed(1) + 'px';
        });
    }
    window.addEventListener('scroll', function () {
        if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); }
    }, { passive: true });
    pintar();
}

let revealStarted = false;
function enterInvitation() {
    document.body.classList.add('invite-enter', 'hero-revealed');
    if (!revealStarted) { revealStarted = true; setupScrollReveal(); }
    const mp = document.getElementById('musicPlayer');
    if (mp) mp.style.display = 'block';
}

// ---------- Música ----------
function startMusic() {
    const music = document.getElementById('bgMusic');
    if (!music) return;
    music.volume = 0.85;
    const p = music.play();
    if (p && p.then) p.catch(function () { isPlaying = false; updateMusicIcon(); });
}

function setupMusic() {
    const music = document.getElementById('bgMusic');
    const toggle = document.getElementById('musicToggle');
    updateMusicIcon();
    if (!music) return;
    music.addEventListener('play', function () { isPlaying = true; updateMusicIcon(); });
    music.addEventListener('pause', function () { isPlaying = false; updateMusicIcon(); });
    if (toggle) toggle.addEventListener('click', function () {
        if (music.paused) music.play().catch(function () {}); else music.pause();
    });
    let wasPlaying = false;
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { wasPlaying = !music.paused; music.pause(); }
        else if (wasPlaying) music.play().catch(function () {});
    });
}

function updateMusicIcon() {
    const icon = document.getElementById('volumeIcon');
    if (!icon) return;
    icon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#fff"></polygon>' + (isPlaying
        ? '<path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.08" stroke="#fff" stroke-width="2" fill="none"></path>'
        : '<path d="M22 9l-6 6M16 9l6 6" stroke="#fff" stroke-width="2"></path>');
}

// ---------- Cuenta regresiva ----------
function initializeCountdown() {
    const target = new Date(FECHA_BODA).getTime();
    const ids = ['days', 'hours', 'minutes', 'seconds'];
    function tick() {
        const d = Math.max(0, target - Date.now());
        const vals = [
            Math.floor(d / 86400000),
            Math.floor((d % 86400000) / 3600000),
            Math.floor((d % 3600000) / 60000),
            Math.floor((d % 60000) / 1000)
        ];
        ids.forEach(function (id, i) {
            const el = document.getElementById(id);
            if (el) el.textContent = String(vals[i]).padStart(2, '0');
        });
    }
    tick();
    setInterval(tick, 1000);
}

// ---------- Calendario del mes de la boda ----------
function initializeCalendar() {
    const cal = document.getElementById('calendario');
    if (!cal) return;
    const f = new Date(FECHA_BODA);
    const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    const dias = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
    const y = f.getFullYear(), m = f.getMonth(), d = f.getDate();
    const set = function (id, t) { const el = document.getElementById(id); if (el) el.textContent = t; };
    set('fMes', meses[m]); set('fDia', d); set('fAnio', y); set('fDiaSem', dias[f.getDay()]);
    set('calTitulo', meses[m] + ' ' + y);
    let html = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(function (n) { return '<span class="c-sem">' + n + '</span>'; }).join('');
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;      // semana empieza el lunes
    const total = new Date(y, m + 1, 0).getDate();
    for (let i = 0; i < offset; i++) html += '<span></span>';
    for (let i = 1; i <= total; i++) html += '<span class="c-dia' + (i === d ? ' c-boda' : '') + '">' + i + '</span>';
    cal.innerHTML = html;
}

// ---------- Ventana del formulario ("Confirmar aquí") ----------
function abrirRsvp() {
    const m = document.getElementById('rsvpModal');
    if (!m) return;
    m.hidden = false;
    document.documentElement.style.overflow = 'hidden';
}
function cerrarRsvp() {
    const m = document.getElementById('rsvpModal');
    if (!m) return;
    m.hidden = true;
    document.documentElement.style.overflow = '';
}
function initializeRsvpModal() {
    const btn = document.getElementById('abrirRsvp');
    const m = document.getElementById('rsvpModal');
    if (btn) btn.addEventListener('click', abrirRsvp);
    const x = document.getElementById('cerrarRsvp');
    if (x) x.addEventListener('click', cerrarRsvp);
    if (m) m.addEventListener('click', function (e) { if (e.target === m) cerrarRsvp(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarRsvp(); });
}

// ---------- Copiar cuenta bancaria ----------
function initializeCopy() {
    document.querySelectorAll('[data-copy]').forEach(function (btn) {
        btn.addEventListener('click', function () {
            const text = btn.dataset.copy;
            const ok = function () { showToast('Número de cuenta copiado'); };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text); ok(); });
            } else { fallbackCopy(text); ok(); }
        });
    });
}
function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
}

// ---------- Aparición suave al hacer scroll ----------
function setupScrollReveal() {
    const items = document.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) { items.forEach(function (el) { el.classList.add('is-visible'); }); return; }
    const io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (el) { io.observe(el); });
}

// ---------- Botones ----------
function openLocation(key) {
    const url = UBICACIONES[key];
    if (url) window.open(url, '_blank', 'noopener');
}
function showDressCode() { if (window.openDressCodeModal) window.openDressCodeModal(); }

let toastT;
function showToast(msg) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('show'); }, 3200);
}

document.addEventListener('DOMContentLoaded', function () {
    initializeCountdown();
    initializeCalendar();
    initializeRsvpModal();
    initializeCopy();
    setupIntroEnvelope();
    setupMusic();
});
