// Language toggle. Elements carrying lang="zh" or lang="en" are shown or hidden
// purely by CSS keyed on <html data-lang>, so switching never re-renders anything.
const KEY = 'mq.lang';

export function getLang() {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'zh' || v === 'en') return v;
  } catch {}
  return 'zh';
}

export function setLang(lang) {
  document.documentElement.dataset.lang = lang;
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
}

// Two spans, one per language.
export function T(zh, en) {
  return `<span lang="zh">${zh}</span><span lang="en">${en}</span>`;
}

export function initLang() {
  setLang(getLang());
  for (const btn of document.querySelectorAll('.lang-toggle')) {
    btn.innerHTML = T('English', '中文');
    btn.setAttribute('aria-label', 'Switch language / 切换语言');
    btn.addEventListener('click', () => {
      setLang(document.documentElement.dataset.lang === 'zh' ? 'en' : 'zh');
    });
  }
}
