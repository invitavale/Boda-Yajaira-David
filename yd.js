/* =========================================================
   Boda Yajaira & David — portada fija y confirmación con alergias
   (la entrada, música, cuenta y calendario están en JAVAB.js)
   ========================================================= */
(function () {
    'use strict';
    const MAX_GENERAL = 2;                      // máximo 2 personas por confirmación
    const $ = function (id) { return document.getElementById(id); };

    /* ---------- Portada fija: se aleja suavemente al hacer scroll ---------- */
    const hero = $('portada');
    let pend = false;
    function heroScroll() {
        pend = false;
        const q = Math.min(1, Math.max(0, scrollY / (innerHeight || 1)));
        hero.style.setProperty('--hp', q.toFixed(3));
        hero.style.visibility = q >= 1 && scrollY > innerHeight * 1.2 ? 'hidden' : '';
    }
    if (hero) { window.addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(heroScroll); } }, { passive: true }); heroScroll(); }

    /* ---------- Confirmación ---------- */
    const form = $('rsvpForm');
    if (!form) return;
    const OPC = ['Sin gluten / Celíaco', 'Sin lactosa', 'Vegetariano', 'Vegano', 'Alergia a frutos secos', 'Alergia a marisco'];
    const CORTO = ['sin gluten', 'sin lactosa', 'vegetariano', 'vegano', 'frutos secos', 'marisco'];
    let ad = 1, ni = 0, max = MAX_GENERAL, inv = null;
    const guardado = {};                                         // lo marcado se conserva al cambiar las cantidades

    function personas() {
        const l = [];
        for (let i = 1; i <= ad; i++) l.push(i === 1 ? 'Adulto 1 (tú)' : 'Adulto ' + i);
        for (let i = 1; i <= ni; i++) l.push('Niño ' + i);
        return l;
    }
    function leerMarcas() {
        form.querySelectorAll('.persona').forEach(function (p) {
            guardado[p.dataset.k] = { op: Array.prototype.map.call(p.querySelectorAll('input[type=checkbox]:checked'), function (c) { return +c.value; }), otra: p.querySelector('input[type=text]').value };
        });
    }
    function pintarPersonas() {
        leerMarcas();
        $('rAd').textContent = ad; $('rNi').textContent = ni;
        $('rMax').textContent = inv ? 'Hemos reservado ' + max + (max === 1 ? ' lugar' : ' lugares') + ' para ustedes.' : '';
        $('rPersonas').innerHTML = personas().map(function (n) {
            const g = guardado[n] || { op: [], otra: '' };
            return '<div class="persona" data-k="' + n + '"><p>👤 ' + n + '</p><div class="chips">' +
                OPC.map(function (o, i) { return '<label class="chip"><input type="checkbox" value="' + i + '"' + (g.op.indexOf(i) > -1 ? ' checked' : '') + '><span>' + o + '</span></label>'; }).join('') +
                '</div><input type="text" maxlength="60" placeholder="Otra alergia (opcional)" value="' + g.otra.replace(/"/g, '&quot;') + '"></div>';
        }).join('');
    }
    form.addEventListener('click', function (e) {
        const b = e.target.closest('[data-c]'); if (!b) return;
        const d = +b.dataset.d;
        if (b.dataset.c === 'ad') ad = Math.max(1, Math.min(max - ni, ad + d));
        else ni = Math.max(0, Math.min(max - ad, ni + d));
        pintarPersonas();
    });
    function asiste() { return form.querySelector('input[name=asiste]:checked').value === 'si'; }
    form.addEventListener('change', function (e) { if (e.target.name === 'asiste') $('rSi').hidden = !asiste(); });

    function mensaje() {
        leerMarcas();
        const partes = [];
        const em = $('rEmail').value.trim(); if (em) partes.push('Email: ' + em);
        if (asiste()) {
            partes.push(ad + (ad === 1 ? ' adulto' : ' adultos') + (ni ? ', ' + ni + (ni === 1 ? ' niño' : ' niños') : ''));
            const al = personas().map(function (n) {
                const g = guardado[n] || { op: [], otra: '' };
                const t = g.op.map(function (i) { return CORTO[i]; }); if (g.otra.trim()) t.push(g.otra.trim());
                return t.length ? n.replace(' (tú)', '').replace('Adulto ', 'A').replace('Niño ', 'N') + ': ' + t.join(', ') : '';
            }).filter(Boolean);
            if (al.length) partes.push('Alergias: ' + al.join('; '));
        }
        const m = $('rMsg').value.trim(); if (m) partes.push('Mensaje: ' + m);
        const s = partes.join(' | ');
        return s ? s.slice(0, 500) : null;
    }
    function hecho(si, cant) {
        form.hidden = true; $('rOk').hidden = false;
        $('rOkTit').textContent = si ? '¡Nos vemos en la boda!' : 'Gracias por avisarnos';
        $('rOkTxt').textContent = si ? 'Te esperamos' + (cant > 1 ? ' con ' + cant + ' lugares' : '') + '.' : 'Te vamos a extrañar.';
    }
    $('rCambiar').addEventListener('click', function () { $('rOk').hidden = true; form.hidden = false; });

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        const err = $('rError'), btn = $('rEnviar');
        err.textContent = '';
        const nom = $('rNombre').value.trim();
        if (nom.length < 2) { err.textContent = 'Escribe tu nombre.'; $('rNombre').focus(); return; }
        const em = $('rEmail').value.trim();
        if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { err.textContent = 'Revisa el email o déjalo en blanco.'; $('rEmail').focus(); return; }
        const API = window.InvitavaleRSVP;
        if (!API || !API.rpc) { err.textContent = 'No se pudo conectar. Revisa tu internet e intenta de nuevo.'; return; }
        const si = asiste(), cant = si ? ad + ni : 0;
        btn.disabled = true; btn.textContent = 'Enviando…';
        API.rpc('rsvp_responder', { p_event: API.evento, p_codigo: inv ? API.codigo : null, p_nombre: nom, p_asiste: si, p_cantidad: cant, p_telefono: null, p_mensaje: mensaje() })
            .then(function () { hecho(si, cant); })
            .catch(function (x) { err.textContent = (x && x.message) || 'No se pudo enviar. Intenta de nuevo.'; })
            .then(function () { btn.disabled = false; btn.textContent = 'Enviar confirmación'; });
    });

    pintarPersonas();
    // Enlace personal: nombre y lugares del panel
    function conInvitado(g) {
        if (!g) return;
        inv = g; max = Math.min(MAX_GENERAL, Math.max(1, g.pases || 1));
        $('rNombre').value = g.nombre || '';
        ad = Math.min(ad, max); ni = Math.min(ni, max - ad);
        pintarPersonas();
        if (g.respuesta) hecho(g.respuesta.asiste, g.respuesta.cantidad || 0);
    }
    let intentos = 0;
    (function esperar() {
        if (window.InvitavaleRSVP && window.InvitavaleRSVP.listo) { window.InvitavaleRSVP.listo.then(conInvitado).catch(function () {}); return; }
        if (++intentos < 60) setTimeout(esperar, 100);
    })();
})();
