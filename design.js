const language = document.querySelector('.language');
const volume = document.querySelector('#volume');
const estimate = document.querySelector('#estimate');
const waterYield = document.querySelector('#yield');
const density = 917;
const exchangeRate = 82.7937;
const pricePerCubicMetre = 53.75 * density * 5 / exchangeRate;

const fields = Array.from(document.querySelectorAll('[data-en], [data-en-label], [data-en-alt]')).flatMap(element =>
  [
    { english: element.dataset.en, attribute: null },
    { english: element.dataset.enLabel, attribute: 'aria-label' },
    { english: element.dataset.enAlt, attribute: 'alt' },
  ].filter(({ english }) => english !== undefined).map(({ english, attribute }) => ({
    element,
    attribute,
    english,
    russian: attribute ? element.getAttribute(attribute) : element.textContent,
  }))
);

function updateEstimate() {
  const english = document.documentElement.lang === 'en';
  const locale = english ? 'en-US' : 'ru-RU';
  const cubicMetres = Number(volume.value);
  const price = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'code',
  }).format(cubicMetres * pricePerCubicMetre);
  const litres = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(cubicMetres * density);
  estimate.textContent = price;
  waterYield.textContent = english ? `About ${litres} L of meltwater before losses` : `Около ${litres} л воды до потерь`;
}

function setLanguage(code) {
  const english = code === 'en';
  document.documentElement.lang = code;
  document.title = english ? 'Glubina · Ice made from Lake Baikal water' : 'Глубина · лёд из воды Байкала';
  document.querySelector('meta[name="description"]').content = english
    ? 'Glubina. Ice made from Lake Baikal water: origins, formats and supply.'
    : 'Глубина. Лёд из воды Байкала: происхождение, форматы и поставки.';
  for (const { element, attribute, english: translation, russian } of fields) {
    const value = english ? translation : russian;
    if (attribute) element.setAttribute(attribute, value);
    else element.textContent = value;
  }
  language.textContent = english ? 'RU' : 'EN';
  language.lang = english ? 'ru' : 'en';
  language.setAttribute('aria-label', english ? 'Читать на русском' : 'Read in English');
  updateEstimate();
}

language.addEventListener('click', () => setLanguage(document.documentElement.lang === 'ru' ? 'en' : 'ru'));
volume.addEventListener('change', updateEstimate);
for (const link of document.querySelectorAll('[data-volume]')) {
  link.addEventListener('click', () => {
    volume.value = link.dataset.volume;
    updateEstimate();
  });
}
setLanguage(new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ru');

for (const scene of document.querySelectorAll('.detail-scene')) {
  const image = scene.querySelector('img');
  const points = scene.querySelectorAll('.detail-point');
  const cards = new Map(Array.from(points, point => [point, document.getElementById(point.getAttribute('aria-controls'))]));
  let hovered = null;
  let focused = null;
  let pinned = null;

  function updateMagnification() {
    const active = hovered ?? focused ?? pinned;
    if (active) {
      const position = getComputedStyle(active);
      image.style.transformOrigin = `${position.getPropertyValue('--x')} ${position.getPropertyValue('--y')}`;
    }
    scene.classList.toggle('is-magnified', Boolean(active));
    for (const point of points) {
      point.classList.toggle('is-active', point === active);
      point.setAttribute('aria-pressed', String(point === pinned));
      cards.get(point)?.classList.toggle('is-highlighted', point === active);
    }
  }

  for (const point of points) {
    point.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovered = point;
      updateMagnification();
    });
    point.addEventListener('pointerleave', () => {
      if (hovered === point) hovered = null;
      updateMagnification();
    });
    point.addEventListener('focus', () => {
      if (point.matches(':focus-visible')) focused = point;
      updateMagnification();
    });
    point.addEventListener('blur', () => {
      if (focused === point) focused = null;
      updateMagnification();
    });
    point.addEventListener('click', () => {
      pinned = pinned === point ? null : point;
      hovered = null;
      focused = null;
      updateMagnification();
    });
  }

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    hovered = null;
    focused = null;
    pinned = null;
    updateMagnification();
  });
  window.addEventListener('resize', updateMagnification);
  scene.dataset.ready = '';
}

const packaging = document.querySelector('.package-art');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    packaging.classList.add('is-in-view');
    observer.disconnect();
  }, { threshold: .22 });
  observer.observe(packaging);
}
