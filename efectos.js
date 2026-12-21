/* =========================================================
   EFECTOS INTERACTIVOS — ver efectos.css
   ========================================================= */
(function () {
    'use strict';
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.CSS || !CSS.supports('translate', '1px')) return;             // teléfonos muy viejos: se queda como antes
    const raiz = document.documentElement;
    const lim = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    const suave = function (q) { return q * q * (3 - 2 * q); };

    /* ---------- 1. Entrada: profundidad con el dedo, el mouse o al inclinar el teléfono ---------- */
    function entrada() {
        const capa = document.getElementById('introCover');
        if (!capa) return;
        const sello = capa.querySelector('.pc-sello');
        if (sello) for (let i = 0; i < 2; i++) { const o = document.createElement('i'); o.className = 'pc-onda'; sello.insertBefore(o, sello.children[i]); }
        let mx = 0, my = 0, x = 0, y = 0, ultimo = -9999;
        function apuntar(e) { mx = lim(e.clientX / innerWidth * 2 - 1, -1, 1); my = lim(e.clientY / innerHeight * 2 - 1, -1, 1); ultimo = performance.now(); }
        capa.addEventListener('pointermove', apuntar, { passive: true });
        capa.addEventListener('touchmove', function (e) { if (e.touches[0]) apuntar(e.touches[0]); }, { passive: true });
        const O = window.DeviceOrientationEvent;
        function inclinar(e) { if (e.gamma == null) return; mx = lim(e.gamma / 28, -1, 1); my = lim((e.beta - 45) / 32, -1, 1); ultimo = performance.now(); }
        if (O && typeof O.requestPermission !== 'function') window.addEventListener('deviceorientation', inclinar);
        (function paso(t) {
            if (!capa.isConnected) { window.removeEventListener('deviceorientation', inclinar); return; }
            if (t - ultimo > 1800) { mx = Math.sin(t / 1900) * .45; my = Math.cos(t / 2400) * .4; }      // sin tocar, flota sola
            x += (mx - x) * .06; y += (my - y) * .06;
            capa.style.setProperty('--px', x.toFixed(3)); capa.style.setProperty('--py', y.toFixed(3));
            requestAnimationFrame(paso);
        })(performance.now());
    }

    /* ---------- 2. Todo lo que se mueve con el scroll ---------- */
    let empuje = 0;                                                            // velocidad del scroll: también sopla los pétalos
    function scroll() {
        const bloques = [], flotes = [];
        document.querySelectorAll('.content .papel.rv, .content .verde.rv').forEach(function (el, i) {
            bloques.push({ el: el, lado: i % 2 ? -1 : 1 });
            Array.prototype.forEach.call(el.children, function (h, n) { h.style.setProperty('--n', Math.min(n, 7)); });
        });
        [['.hoja-flot', .13, 0], ['.sello-flot', .10, 38], ['.sobre-flot', .08, 0], ['.carta', .055, 0], ['.etq-mini', .07, 0], ['.content > .m-esquina', -.16, 0], ['.m-cala', .10, 0]].forEach(function (g) {
            document.querySelectorAll(g[0]).forEach(function (el) { flotes.push({ el: el, f: g[1], giro: g[2], desdeCero: /m-/.test(g[0]) }); });
        });
        const portada = document.getElementById('sobrePortada');
        const rsvp = document.querySelector('.rsvp-arco');
        const linea = document.querySelector('.timeline');
        const momentos = linea ? Array.prototype.slice.call(linea.querySelectorAll('li')) : [];
        function tope(el) { let y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }     // sin contar transform
        let vh = innerHeight, max = 1;
        function medir() {
            vh = innerHeight; max = raiz.scrollHeight - vh;
            bloques.concat(flotes).forEach(function (b) { b.y = tope(b.el); b.h = b.el.offsetHeight; });
            if (rsvp) { rsvp._y = tope(rsvp); }
            if (linea) { linea._y = tope(linea); linea._h = linea.offsetHeight; momentos.forEach(function (m) { m._y = tope(m) + m.offsetHeight / 2; }); }
        }
        let s = scrollY, activo = false;
        function pintar() {
            const final = scrollY >= max - 6;
            bloques.forEach(function (b) {
                const arriba = b.y - s;
                if (arriba > vh * 1.3 || arriba + b.h < -vh * .3) return;
                const q = final ? 0 : suave(lim((arriba - vh * .5) / (vh * .5), 0, 1));                     // 1 al asomarse, 0 ya acomodado
                const r = suave(lim((vh * .2 - (arriba + b.h)) / (vh * .3), 0, 1));                           // al irse por arriba
                b.el.style.setProperty('--fx', q + r < .001 ? 'none' :
                    'perspective(1000px) translate3d(' + (b.lado * 34 * q).toFixed(1) + 'px,' + (54 * q - 14 * r).toFixed(1) + 'px,0) rotateX(' + (-20 * q + 16 * r).toFixed(2) + 'deg) rotateZ(' + (b.lado * 3 * q).toFixed(2) + 'deg) scale(' + (1 - .07 * q - .04 * r).toFixed(3) + ')');
            });
            flotes.forEach(function (b) {
                const c = b.y + b.h / 2 - s;
                if (c < -vh * .5 || c > vh * 1.5) return;
                const d = b.desdeCero ? -s : c - vh / 2;                                                     // los de la portada parten de su sitio
                b.el.style.translate = '0 ' + (-d * b.f).toFixed(1) + 'px';
                if (b.giro) b.el.style.rotate = (-d / vh * b.giro).toFixed(1) + 'deg';
            });
            if (portada) portada.style.setProperty('--tapa', (-52 * suave(lim(s / (vh * .75), 0, 1))).toFixed(1) + 'deg');   // se va cerrando al bajar
            if (rsvp) {
                const q = final ? 0 : lim((rsvp._y - s - vh * .36) / (vh * .5), 0, 1);                       // se abre al llegar
                rsvp.style.setProperty('--tapa', (-86 * suave(lim(q * 1.5 - .5, 0, 1))).toFixed(1) + 'deg');
                rsvp.style.setProperty('--hoja', (62 * suave(lim(q * 1.4, 0, 1))).toFixed(1) + '%');
            }
            if (linea) {
                const punta = s + vh * .64;
                linea.style.setProperty('--t', final ? 1 : lim((punta - linea._y) / linea._h, 0, 1).toFixed(3));
                momentos.forEach(function (m) { m.classList.toggle('on', final || m._y < punta); });
            }
        }
        function paso() {
            const d = scrollY - s;
            s += d * .16; empuje = lim(d * .02, -5, 5);
            if (Math.abs(d) < .4) { s = scrollY; empuje = 0; activo = false; pintar(); return; }
            pintar(); requestAnimationFrame(paso);
        }
        function mover() { if (!activo) { activo = true; requestAnimationFrame(paso); } }
        function rehacer() { medir(); pintar(); }
        window.addEventListener('scroll', mover, { passive: true });
        window.addEventListener('resize', rehacer);
        window.addEventListener('load', rehacer);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(rehacer);
        if ('ResizeObserver' in window) { const main = document.querySelector('.content'); if (main) new ResizeObserver(rehacer).observe(main); }
        rehacer();
    }

    /* ---------- 3. Pétalos que caen, se mueven con el scroll y se apartan del dedo; destellos al tocar ---------- */
    function petalos() {
        const cv = document.createElement('canvas'); cv.id = 'fxPetalos'; cv.setAttribute('aria-hidden', 'true');
        (document.querySelector('.content') || document.body).appendChild(cv);        // detrás de los papeles y los nombres
        const c = cv.getContext('2d'); let W, H, D;
        function medida() { D = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; }
        medida(); window.addEventListener('resize', medida);
        const tipos = [['#FFFDF6', '#E9DCC0'], ['#FBF3E2', '#DCCBA4'], ['#F6EFE0', '#C9C99E']].map(function (t) {
            const p = document.createElement('canvas'); p.width = p.height = 64; const g = p.getContext('2d');
            const l = g.createLinearGradient(14, 6, 46, 60); l.addColorStop(0, t[0]); l.addColorStop(1, t[1]);
            g.shadowColor = 'rgba(80,65,35,.4)'; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = l;
            g.beginPath(); g.moveTo(32, 58); g.bezierCurveTo(8, 44, 10, 12, 30, 8); g.bezierCurveTo(33, 11, 35, 11, 37, 8); g.bezierCurveTo(56, 14, 54, 46, 32, 58); g.fill();
            g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(150,125,75,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(32, 54); g.quadraticCurveTo(29, 34, 33, 16); g.stroke();
            return p;
        });
        const az = Math.random, P = [];
        function nuevo(p, y) { p.x = az() * W; p.y = y; p.t = 11 + az() * 13; p.v = .35 + az() * .55; p.a = az() * 6.3; p.g = (az() - .5) * .025; p.f = az() * 6.3; p.b = az() * 6.3; p.vx = 0; p.k = tipos[az() * 3 | 0]; return p; }
        const cuantos = W < 600 ? 11 : 18;
        for (let i = 0; i < cuantos; i++) P.push(nuevo({}, -30 - az() * H));
        let dedo = null;
        function toca(e) { dedo = { x: e.clientX, y: e.clientY, t: performance.now() }; }
        window.addEventListener('pointermove', toca, { passive: true });
        window.addEventListener('touchmove', function (e) { if (e.touches[0]) toca(e.touches[0]); }, { passive: true });
        window.addEventListener('pointerdown', function (e) {
            toca(e);
            for (let i = 0; i < 9; i++) {                                     // destellos dorados donde se toca
                const a = az() * 6.3, v = 22 + az() * 42, d = document.createElement('i');
                d.className = 'fx-chispa'; d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px';
                document.body.appendChild(d);
                const x = Math.cos(a) * v, y = Math.sin(a) * v;
                d.animate([{ transform: 'translate(0,0) scale(' + (.6 + az()).toFixed(2) + ')', opacity: 1 }, { transform: 'translate(' + x.toFixed(0) + 'px,' + (y + 16).toFixed(0) + 'px) scale(0)', opacity: 0 }],
                    { duration: 550 + az() * 350, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = function () { d.remove(); };
            }
        }, { passive: true });
        let antes = performance.now();
        (function paso(t) {
            requestAnimationFrame(paso);
            const dt = Math.min(2.5, (t - antes) / 16.7); antes = t;
            if (document.hidden) return;
            c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
            const cont = cv.parentNode && cv.parentNode.getBoundingClientRect ? cv.parentNode.getBoundingClientRect().top : 0;   // nada sobre la portada
            const tope = Math.max(0, Math.round(cont));
            if (tope !== cv._t) { cv._t = tope; cv.style.clipPath = 'inset(' + tope + 'px 0 0 0)'; }
            if (tope >= H) return;
            const cerca = dedo && t - dedo.t < 500 ? dedo : null;
            P.forEach(function (p) {
                p.f += .018 * dt; p.b += .03 * dt;
                p.a += (p.g + empuje * .01) * dt;
                if (cerca) { const dx = p.x - cerca.x, dy = p.y - cerca.y, r = Math.hypot(dx, dy) || 1; if (r < 110) { p.vx += dx / r * (1 - r / 110) * .8 * dt; p.y += dy / r * (1 - r / 110) * 2.4 * dt; } }
                p.vx *= Math.pow(.95, dt);
                p.x += (Math.sin(p.f) * .55 + .12 + p.vx) * dt; p.y += (p.v - empuje * (p.t / 14)) * dt;
                if (p.y > H + 34) nuevo(p, -34); else if (p.y < -H - 60 || (p.y < -40 && empuje > 0 && p.y > -400)) nuevo(p, H + 30);
                if (p.x > W + 30) p.x = -28; else if (p.x < -30) p.x = W + 28;
                if (p.y < -40) return;
                c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .45 + .55 * Math.abs(Math.cos(p.b))); c.globalAlpha = .88; c.drawImage(p.k, -p.t, -p.t, p.t * 2, p.t * 2); c.restore();
            });
            c.globalAlpha = 1;
        })(antes);
    }

    /* ---------- 4. Cuenta regresiva: cada número late al cambiar ---------- */
    function cuenta() {
        if (!('MutationObserver' in window)) return;
        ['days', 'hours', 'minutes', 'seconds'].forEach(function (id) {
            const el = document.getElementById(id); if (!el || !el.animate) return;
            let v = el.textContent; el.style.display = 'inline-block';
            new MutationObserver(function () {
                if (el.textContent === v) return; v = el.textContent;
                el.animate([{ transform: 'translateY(-7px)', opacity: .25 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
            }).observe(el, { childList: true, characterData: true, subtree: true });
        });
    }

    function iniciar() {
        raiz.classList.add('fx');
        entrada(); scroll(); cuenta();
        // los pétalos empiezan cuando ya se ve la invitación
        const mo = new MutationObserver(function () { if (document.body.classList.contains('hero-revealed')) { mo.disconnect(); petalos(); } });
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
