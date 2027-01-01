const $ = s => document.querySelector(s);
const nav = $('#nav'), burger = $('#burger');

// Menu mobile
const menu = open => {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
};
burger.onclick = () => menu(!nav.classList.contains('open'));
nav.onclick = e => { if (e.target.matches('a')) menu(false); };

// Lien actif selon le défilement
const links = [...nav.querySelectorAll('a')];
function spy() {
  let current = links[0];
  links.forEach(a => {
    if ($(a.hash).getBoundingClientRect().top < innerHeight * 0.35) current = a;
  });
  if (innerHeight + scrollY >= document.body.scrollHeight - 2) current = links.at(-1);
  links.forEach(a => a.classList.toggle('active', a === current));
}
addEventListener('scroll', spy, { passive: true });
spy();

// Carrousel des témoignages
const track = $('#track'), dots = $('#dots');
TEMOIGNAGES.forEach(({ nom, role, avatar, texte }) => {
  const figure = document.createElement('figure');
  figure.innerHTML = '<img alt="" width="96" height="96"><div><blockquote></blockquote><figcaption></figcaption></div>';
  figure.querySelector('img').src = `images/avatar-${avatar === 'femme' ? 'femme' : 'homme'}.svg`;
  figure.querySelector('blockquote').textContent = `« ${texte} »`;
  figure.querySelector('figcaption').textContent = role ? `${nom} — ${role}` : nom;
  track.append(figure);
});
const count = track.children.length;
$('.slider').hidden = count === 0;
let index = 0;
function show(i) {
  index = Math.max(0, Math.min(count - 1, i));
  track.style.transform = `translateX(-${index * 100}%)`;
  [...dots.children].forEach((d, n) => d.classList.toggle('active', n === index));
  $('#prev').disabled = index === 0;
  $('#next').disabled = index === count - 1;
}
for (let i = 0; i < count; i++) {
  const d = document.createElement('button');
  d.setAttribute('aria-label', `Témoignage ${i + 1}`);
  d.onclick = () => show(i);
  dots.append(d);
}
$('#prev').onclick = () => show(index - 1);
$('#next').onclick = () => show(index + 1);
$('.controls').hidden = count < 2;
show(0);

$('#year').textContent = new Date().getFullYear();

// Formulaire de contact : envoi par EmailJS (même compte que l'ancien portfolio)
const contactForm = $('#contact-form');
const formStatus = $('#form-status');
const sendButton = contactForm.querySelector('[type="submit"]');

contactForm.addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(contactForm));
  if (data.website) return; // piège à robots

  sendButton.disabled = true;
  formStatus.className = '';
  formStatus.textContent = 'Envoi en cours…';
  try {
    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: 'service_vdmke4m',
        template_id: 'template_wkxsom1',
        user_id: 'S-LBtNbQ0NOFtzhDX',
        template_params: {
          name: data.name.trim(),
          phone: data.phone.trim(),
          email: data.email.trim(),
          subject: data.subject.trim(),
          // l'email est répété ici pour apparaître même si le modèle ne l'affiche pas
          message: `${data.message.trim()}\n\nEmail : ${data.email.trim()}\nTéléphone : ${data.phone.trim()}`
        }
      })
    });
    if (!response.ok) throw new Error(await response.text());
    contactForm.reset();
    formStatus.className = 'ok';
    formStatus.textContent = '✅ Message envoyé avec succès !';
  } catch (error) {
    console.error(error);
    formStatus.className = 'error';
    formStatus.textContent = '❌ Erreur lors de l’envoi. Écrivez-moi par WhatsApp ou par email.';
  } finally {
    sendButton.disabled = false;
  }
});

// « Laisser un avis » : même formulaire, prérempli
$('#review-request').addEventListener('click', event => {
  event.preventDefault();
  const { subject } = contactForm.elements;
  subject.value = 'Mon témoignage';
  $('#contact').scrollIntoView();
  contactForm.elements.namedItem('name').focus({ preventScroll: true });
});

// « Mon CV » : mène au formulaire, prérempli pour la demande
$('#cv-request').addEventListener('click', event => {
  event.preventDefault();
  menu(false);
  const { subject, message } = contactForm.elements;
  subject.value = 'Demande de CV';
  if (!message.value) message.value = 'Bonjour, je souhaite recevoir votre CV.';
  $('#contact').scrollIntoView();
  contactForm.elements.namedItem('name').focus({ preventScroll: true });
});

// Barre de progression et parallaxe (souris + défilement)
const animate = document.documentElement.classList.contains('motion');
const layers = [...document.querySelectorAll('[data-depth]')];
const bar = $('.progress');
let mx = 0, my = 0, x = 0, y = 0;

addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  mx = e.clientX / innerWidth - 0.5;
  my = e.clientY / innerHeight - 0.5;
});

function frame() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  if (animate) {
    x += (mx - x) * 0.06;
    y += (my - y) * 0.06;
    const s = Math.min(scrollY, 700);
    layers.forEach(l => {
      const d = +l.dataset.depth;
      l.style.transform = `translate(${x * d}px, ${y * d + s * d / 200}px)${l.classList.contains("shape") ? " skew(-22deg)" : ""}`;
    });
  }
  requestAnimationFrame(frame);
}
frame();

// Apparition en cascade au défilement
if (animate && 'IntersectionObserver' in window) {
  const items = document.querySelectorAll('.about>*, .title, .sub, .skills li, .project, .services article, .slider, .contact, footer>*');
  const observer = new IntersectionObserver(entries => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => {
      const el = e.target;
      observer.unobserve(el);
      el.animate(
        [{ opacity: 0, translate: '0 40px', scale: 0.96 }, { opacity: 1, translate: '0 0', scale: 1 }],
        { duration: 800, delay: i * 80, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }
      );
      el.classList.remove('wait');
    });
  }, { threshold: 0.15 });
  items.forEach(el => { el.classList.add('wait'); observer.observe(el); });
}
