// =============================================================================
// JAVASCRIPT DEL INICIO (index.html)
// -----------------------------------------------------------------------------
// Viene del sitio a (tejas2-pages-scroll), con video normal en lugar de video
// scroll. Partes (buscar el título con Ctrl+F):
//   1. PORTADA                    → video en bucle; se pausa fuera de pantalla
//   1b. LÁMINAS EN VIDEO          → el menú de materiales sigue al video
//   2. PALABRAS QUE SE ENCIENDEN  → «Nuestro propósito»
//   3. ENTRADAS                   → tarjetas que aparecen al llegar
//   4. MAPA DE SUCURSALES         → se carga al acercarse (mapaSucursales.js)
// El menú y el pie los arma comun.js (se importa primero).
// =============================================================================

import { $, $$ } from './comun.js';
import { WHATSAPP } from './datos.js';
import { videoConSonido } from './videoConSonido.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------------------
// 1. PORTADA — el video corre solo, sin sonido y en bucle. Se pausa cuando la
// portada sale de la pantalla, para no gastar batería. Con «movimiento
// reducido» queda quieto en el primer cuadro (el poster).
// ---------------------------------------------------------------------------
const videoPortada = $('#portada video');
if (quieto) videoPortada.removeAttribute('autoplay');
else new IntersectionObserver(([e]) => (e.isIntersecting ? videoPortada.play().catch(() => {}) : videoPortada.pause())).observe(videoPortada);

// Título y leyenda (pedido de Henry, «medio»): se ven en el centro al abrir la
// página y, SEGUNDOS_TITULO después de que arranca el video, se desvanecen y queda
// sólo el video. Vuelven únicamente si el video ya dio una vuelta completa y la
// persona bajó por la página y regresó arriba; entonces se ven y se desvanecen
// otra vez. Con «movimiento reducido» el título queda fijo.
const portada = $('#portada');
const SEGUNDOS_TITULO = 3.5;
let vueltaCompleta = false;   // el video llegó al final (el bucle volvió a 0)
let bajo = false;             // la persona bajó más allá de la portada
let espera;
const ocultarTitulo = () => { clearTimeout(espera); espera = setTimeout(() => portada.classList.add('sin-titulo'), SEGUNDOS_TITULO * 1000); };
if (!quieto) {
  // El video puede haber arrancado antes de que corra este código.
  if (!videoPortada.paused) ocultarTitulo();
  else videoPortada.addEventListener('playing', ocultarTitulo, { once: true });
  let anterior = 0;
  videoPortada.addEventListener('timeupdate', () => {
    if (videoPortada.currentTime < anterior - 1) vueltaCompleta = true;
    anterior = videoPortada.currentTime;
  });
  addEventListener('scroll', () => {
    if (scrollY > innerHeight * 0.6) bajo = true;
    if (scrollY < 10 && bajo && vueltaCompleta && portada.classList.contains('sin-titulo')) {
      vueltaCompleta = bajo = false;
      portada.classList.remove('sin-titulo');
      ocultarTitulo();
    }
  }, { passive: true });
}

// ---------------------------------------------------------------------------
// 1b. LÁMINAS EN VIDEO — medio.mp4 se reproduce al verse y el menú marca el
// material y el color que aparecen (data-desde y data-hasta, en segundos).
// Tocar un material o un color lleva el video a ese segundo. El botón de la
// esquina pausa o reanuda; si alguien lo pausa, al volver a la sección no
// arranca solo. Con «movimiento reducido» empieza en pausa.
// ---------------------------------------------------------------------------
const seccionLamina = $('#lamina');
const videoLamina = seccionLamina.querySelector('video');
const botonVideo = seccionLamina.querySelector('.video-boton');
const acabados = [...seccionLamina.querySelectorAll('.acabado')];
const coloresVideo = [...seccionLamina.querySelectorAll('.colores li[data-desde]')];
const gruposDetalle = [...seccionLamina.querySelectorAll('.detalle-grupo')];
const barraVideo = seccionLamina.querySelector('.video-avance span');
const enTramo = (el, t) => t >= +el.dataset.desde && t < +el.dataset.hasta;

function sincronizarLamina() {
  const t = videoLamina.currentTime;
  const activo = acabados.find((a) => enTramo(a, t)) || acabados[0];
  acabados.forEach((a) => {
    const es = a === activo;
    a.classList.toggle('activo', es);
    a.style.setProperty('--avance', es ? Math.min(1, (t - a.dataset.desde) / (a.dataset.hasta - a.dataset.desde)) : 0);
  });
  coloresVideo.forEach((li) => li.classList.toggle('activo', enTramo(li, t)));
  gruposDetalle.forEach((g) => g.classList.toggle('activo', g.dataset.material === activo.dataset.material));
  barraVideo.style.transform = `scaleX(${videoLamina.duration ? t / videoLamina.duration : 0})`;
}

// Mientras corre, se sincroniza en cada cuadro de pantalla (timeupdate sólo
// avisa unas 4 veces por segundo y la barra iría a saltos).
let cuadro = 0;
const seguir = () => { sincronizarLamina(); cuadro = requestAnimationFrame(seguir); };
videoLamina.addEventListener('play', () => { cancelAnimationFrame(cuadro); seguir(); });
videoLamina.addEventListener('pause', () => cancelAnimationFrame(cuadro));
videoLamina.addEventListener('seeked', sincronizarLamina);
videoLamina.addEventListener('loadedmetadata', sincronizarLamina);

let pausadoAMano = quieto;
function mostrarBoton() {
  const enPausa = videoLamina.paused;
  botonVideo.setAttribute('aria-pressed', enPausa);
  botonVideo.querySelector('span').textContent = enPausa ? 'Reproducir video' : 'Pausar video';
}
videoLamina.addEventListener('play', mostrarBoton);
videoLamina.addEventListener('pause', mostrarBoton);
botonVideo.addEventListener('click', () => {
  if (videoLamina.paused) { pausadoAMano = false; videoLamina.play().catch(() => {}); }
  else { pausadoAMano = true; videoLamina.pause(); }
});
new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) videoLamina.pause();
  else if (!pausadoAMano) videoLamina.play().catch(() => {});
}, { threshold: 0.35 }).observe(videoLamina);

function irA(segundo) {
  videoLamina.currentTime = segundo;
  sincronizarLamina();
}
acabados.forEach((a) => a.querySelector('.acabados-nombre').addEventListener('click', () => irA(+a.dataset.desde)));
coloresVideo.forEach((li) => {
  li.setAttribute('role', 'button');
  li.tabIndex = 0;
  li.addEventListener('click', () => irA(+li.dataset.desde));
  li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); irA(+li.dataset.desde); } });
});
sincronizarLamina();
mostrarBoton();

if (!quieto) gsap.to('#avance', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

// ---------------------------------------------------------------------------
// 2. PALABRAS QUE SE ENCIENDEN
// ---------------------------------------------------------------------------
$$('.encendido').forEach((texto) => {
  const calientes = (texto.dataset.calientes || '').split('|').filter(Boolean);
  texto.innerHTML = texto.textContent.trim().split(/\s+/).map((w) => {
    const caliente = calientes.some((c) => w.toLowerCase().replace(/[«»]/g, '').startsWith(c));
    return `<span${caliente ? ' class="caliente"' : ''}>${w}</span>`;
  }).join(' ');
  if (!quieto) {
    gsap.from(texto.querySelectorAll('span'), {
      opacity: 0.12, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: texto, start: 'top 80%', end: 'bottom 55%', scrub: true },
    });
  }
});

// ---------------------------------------------------------------------------
// 3. ENTRADAS — las tarjetas suben y aparecen una tras otra al llegar
// ---------------------------------------------------------------------------
if (!quieto) {
  const entrar = (selector) => {
    gsap.set(selector, { autoAlpha: 0, y: 50 });
    ScrollTrigger.batch(selector, {
      start: 'top 90%',
      once: true,
      onEnter: (lote) => gsap.to(lote, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12 }),
    });
  };
  entrar('.material');
  entrar('.cifra');
  entrar('.noticia');
}

// ---------------------------------------------------------------------------
// 4. MAPA DE SUCURSALES — se descarga cuando la sección está a 1.000 px
// ---------------------------------------------------------------------------
const seccionMapa = $('#mapa');
const verMapa = new IntersectionObserver(([e]) => {
  if (!e.isIntersecting) return;
  verMapa.disconnect();
  import('./mapaSucursales.js')
    .then(({ crearMapa }) => crearMapa(seccionMapa, { whatsapp: WHATSAPP }))
    .catch((error) => {
      seccionMapa.querySelector('.mapa-estado').textContent = 'No se pudo cargar el mapa de sucursales.';
      console.error(error);
    });
}, { rootMargin: '1000px 0px' });
verMapa.observe(seccionMapa);

ScrollTrigger.refresh();

// ---------------------------------------------------------------------------
// COMERCIAL (public/video/comercial.mp4): se reproduce al llegar a la sección y se
// pausa al salir; el reproductor es el mismo del video de Nosotros.
// ---------------------------------------------------------------------------
videoConSonido($('.comercial .spot'));
