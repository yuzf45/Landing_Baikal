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
  const isIce = scene.classList.contains('hero-art');
  const cards = scene.classList.contains('package-art')
    ? document.querySelectorAll('.format-grid article') : [];
  let zoom = 1;
  let focusX = isIce ? 0.77 : 0.5;
  let focusY = 0.5;

  function renderZoom() {
    scene.style.setProperty('--focus', `${focusX * 100}% ${focusY * 100}%`);
    scene.style.setProperty('--zoom', zoom);
    scene.setAttribute('aria-pressed', String(zoom > 1));
    if (isIce) {
      const depth = Math.max(0, Math.min(1, (zoom - 1.4) / 0.95));
      scene.style.setProperty('--immersion', depth);
      scene.style.setProperty('--inside-zoom', 1 + (zoom - 1) * 0.32);
    }
    const selected = [0.12, 0.32, 0.62, 1].findIndex(edge => focusX <= edge);
    cards.forEach((card, index) => {
      card.classList.toggle('is-highlighted', zoom > 1 && selected === index);
    });
  }

  function focusAt(event) {
    const rect = scene.getBoundingClientRect();
    focusX = (event.clientX - rect.left) / rect.width;
    focusY = (event.clientY - rect.top) / rect.height;
  }

  scene.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || !event.deltaY || !event.cancelable) return;
    const pixels = event.deltaMode === 0 ? event.deltaY : event.deltaY * 32;
    const step = Math.max(-0.45, Math.min(0.45, pixels / 240));
    const next = Math.max(1, Math.min(3.5, zoom + (isIce ? step : -step)));
    if (next === zoom) return;
    event.preventDefault();
    focusAt(event);
    zoom = next;
    renderZoom();
  }, { passive: false });

  scene.addEventListener('click', event => {
    if (event.detail) focusAt(event);
    zoom = zoom > 1 ? 1 : 2.5;
    renderZoom();
  });

  scene.addEventListener('pointermove', event => {
    if (zoom === 1 || event.pointerType !== 'mouse') return;
    focusAt(event);
    renderZoom();
  });

  scene.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      zoom = 1;
      renderZoom();
    }
  });
  renderZoom();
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
