const language = document.querySelector('.language');
const volume = document.querySelector('#volume');
const estimate = document.querySelector('#estimate');
const waterYield = document.querySelector('#yield');
const form = document.querySelector('#shipment-estimator');
const customFields = document.querySelector('#custom-fields');
const customVolume = document.querySelector('#custom-volume');
const volumeError = document.querySelector('#volume-error');
const estimateResult = document.querySelector('#estimate-result');
const density = 917;
const exchangeRate = 82.7937;
const pricePerCubicMetre = 53.75 * density * 5 / exchangeRate;
let customSubmitted = false;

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
  const isCustom = volume.value === 'custom';
  const input = customVolume.value.trim();
  const cubicMetres = isCustom ? Number(input.replace(',', '.')) : Number(volume.value);
  const subtotal = cubicMetres * pricePerCubicMetre;
  const inputValid = /^\d+(?:[.,]\d{1,3})?$/.test(input)
    && cubicMetres > 0 && subtotal <= Number.MAX_SAFE_INTEGER / 100;
  const showError = isCustom && customSubmitted && !inputValid;
  customFields.hidden = !isCustom;
  customVolume.setAttribute('aria-invalid', String(showError));
  volumeError.textContent = showError
    ? (english ? 'Enter a positive volume with up to three decimal places, for example 0.75.' : 'Введите положительный объём с точностью до трёх знаков, например 0,75.')
    : '';
  estimateResult.hidden = isCustom && (!customSubmitted || !inputValid);
  if (estimateResult.hidden) {
    estimate.textContent = '';
    waterYield.textContent = '';
    return;
  }
  const price = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'USD',
    currencyDisplay: 'code',
  }).format(subtotal);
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
volume.addEventListener('change', () => {
  customSubmitted = false;
  updateEstimate();
});
customVolume.addEventListener('input', () => {
  customSubmitted = false;
  updateEstimate();
});
form.addEventListener('submit', event => {
  event.preventDefault();
  customSubmitted = true;
  updateEstimate();
  if (customVolume.getAttribute('aria-invalid') === 'true') customVolume.focus();
});
for (const link of document.querySelectorAll('[data-volume]')) {
  link.addEventListener('click', () => {
    volume.value = link.dataset.volume;
    customSubmitted = false;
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
