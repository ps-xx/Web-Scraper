/**
 * Web Scraper Tool - Lightweight metadata & OpenGraph scraper
 *
 * Credit in Code:
 *   Name: Pablo.ejs
 *   users: ps-xx
 *   github: https://github.com/ps-xx
 */

(function () {
  'use strict';

  const CORS_PROXY = 'https://api.allorigins.win/raw?url=';
  const MAX_LINKS = 50;
  const MAX_IMAGES = 30;

  const $ = (id) => document.getElementById(id);
  const urlInput = $('url-input');
  const scrapeBtn = $('scrape-btn');
  const urlError = $('url-error');
  const skeletonSection = $('skeleton-section');
  const errorSection = $('error-section');
  const errorMessage = $('error-message');
  const previewSection = $('preview-section');
  const previewCard = $('preview-card');
  const previewImageWrap = $('preview-image-wrap');
  const previewImage = $('preview-image');
  const previewTitle = $('preview-title');
  const previewDescription = $('preview-description');
  const previewUrl = $('preview-url');
  const listSection = $('list-section');
  const listTbody = $('list-tbody');
  const listSearch = $('list-search');
  const exportBtn = $('export-btn');
  const themeToggle = $('theme-toggle');

  let lastScrapedData = null;

  // --- Theme ---
  function initTheme() {
    const stored = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = stored === 'dark' || (!stored && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
  }

  function toggleTheme() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }

  themeToggle?.addEventListener('click', toggleTheme);
  initTheme();

  // --- URL validation ---
  function isValidUrl(string) {
    try {
      const url = new URL(string);
      return url.protocol === 'http:' || url.protocol === 'https:';
    } catch {
      return false;
    }
  }

  function showUrlError(message) {
    if (urlError) {
      urlError.textContent = message || '';
      urlError.classList.toggle('hidden', !message);
    }
  }

  // --- Scraping ---
  function getMetaContent(doc, selector) {
    const el = doc.querySelector(selector);
    return el ? (el.getAttribute('content') || el.textContent || '').trim() : '';
  }

  function parseHtml(html, baseUrl) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const base = new URL(baseUrl);

    const title =
      getMetaContent(doc, 'meta[property="og:title"]') ||
      getMetaContent(doc, 'meta[name="twitter:title"]') ||
      (doc.querySelector('title')?.textContent || '').trim();
    const description =
      getMetaContent(doc, 'meta[property="og:description"]') ||
      getMetaContent(doc, 'meta[name="description"]') ||
      getMetaContent(doc, 'meta[name="twitter:description"]') || '';
    let image =
      getMetaContent(doc, 'meta[property="og:image"]') ||
      getMetaContent(doc, 'meta[name="twitter:image"]') || '';

    if (image && !image.startsWith('http')) {
      try {
        image = new URL(image, base).href;
      } catch {
        image = '';
      }
    }

    const links = [];
    const seenHrefs = new Set();
    doc.querySelectorAll('a[href]').forEach((a) => {
      if (links.length >= MAX_LINKS) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) return;
      let absolute;
      try {
        absolute = new URL(href, base).href;
      } catch {
        return;
      }
      if (seenHrefs.has(absolute)) return;
      seenHrefs.add(absolute);
      links.push({ type: 'link', url: absolute, text: (a.textContent || '').trim().slice(0, 200) });
    });

    const images = [];
    const seenSrcs = new Set();
    doc.querySelectorAll('img[src]').forEach((img) => {
      if (images.length >= MAX_IMAGES) return;
      let src = img.getAttribute('src');
      if (!src) return;
      try {
        src = new URL(src, base).href;
      } catch {
        return;
      }
      if (seenSrcs.has(src)) return;
      seenSrcs.add(src);
      images.push({ type: 'image', url: src, alt: (img.getAttribute('alt') || '').trim().slice(0, 200) });
    });

    return {
      url: baseUrl,
      title: title || 'Untitled',
      description: description || '',
      image: image || null,
      links,
      images,
      scrapedAt: new Date().toISOString(),
    };
  }

  function setLoading(loading) {
    scrapeBtn.disabled = loading;
    skeletonSection.classList.toggle('hidden', !loading);
    errorSection.classList.add('hidden');
    if (!loading) return;
    previewSection.classList.add('hidden');
    listSection.classList.add('hidden');
  }

  function showError(message) {
    setLoading(false);
    if (errorMessage) errorMessage.textContent = message;
    errorSection.classList.remove('hidden');
    previewSection.classList.add('hidden');
    listSection.classList.add('hidden');
  }

  function renderPreview(data) {
    previewTitle.textContent = data.title || 'Untitled';
    previewDescription.textContent = data.description || 'No description available.';
    previewDescription.classList.toggle('hidden', !data.description);
    previewUrl.href = data.url;
    previewUrl.textContent = data.url;

    if (data.image) {
      previewImageWrap.classList.remove('hidden');
      previewImage.alt = data.title || 'Page preview';
      previewImage.setAttribute('data-loading', 'true');
      previewImage.onerror = () => {
        previewImageWrap.classList.add('hidden');
      };
      previewImage.onload = () => {
        previewImage.removeAttribute('data-loading');
      };
      previewImage.src = data.image;
    } else {
      previewImageWrap.classList.add('hidden');
    }

    previewSection.classList.remove('hidden');
    if (exportBtn) exportBtn.disabled = false;
  }

  function renderList(data) {
    const items = [
      ...data.links.map((l) => ({ ...l, display: l.text || l.url })),
      ...data.images.map((i) => ({ ...i, display: i.alt || i.url })),
    ];
    if (items.length === 0) {
      listSection.classList.add('hidden');
      return;
    }

    window.__scraperListItems = items;
    listSearch.value = '';
    updateListFilter();

    listSection.classList.remove('hidden');
  }

  function updateListFilter() {
    const items = window.__scraperListItems || [];
    const query = (listSearch?.value || '').toLowerCase().trim();
    const filtered = query
      ? items.filter((i) => (i.display && i.display.toLowerCase().includes(query)) || i.url.toLowerCase().includes(query))
      : items;

    if (!listTbody) return;
    listTbody.innerHTML = '';
    filtered.forEach((item, index) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b border-slate-100 dark:border-slate-800/50';
      tr.innerHTML = `
        <td class="px-4 py-3 text-slate-500 dark:text-slate-400 font-mono">${index + 1}</td>
        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded text-xs font-medium ${item.type === 'link' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'}">${item.type}</span></td>
        <td class="px-4 py-3 max-w-md"><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer" class="text-amber-600 dark:text-amber-400 hover:underline break-all">${escapeHtml(item.display || item.url)}</a></td>
      `;
      listTbody.appendChild(tr);
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  async function scrape() {
    const raw = (urlInput?.value || '').trim();
    showUrlError('');

    if (!raw) {
      showUrlError('Please enter a URL.');
      urlInput?.focus();
      return;
    }
    if (!isValidUrl(raw)) {
      showUrlError('Please enter a valid http or https URL.');
      urlInput?.focus();
      return;
    }

    setLoading(true);

    try {
      const url = encodeURIComponent(raw);
      const res = await fetch(`${CORS_PROXY}${url}`, {
        method: 'GET',
        headers: { Accept: 'text/html' },
      });

      if (!res.ok) {
        throw new Error(`Request failed (${res.status}). The site may block scraping or the URL is unreachable.`);
      }

      const html = await res.text();
      if (!html || html.length < 100) {
        throw new Error('Received empty or invalid response. The site may block scraping.');
      }

      const data = parseHtml(html, raw);
      lastScrapedData = data;
      renderPreview(data);
      renderList(data);
    } catch (err) {
      const message = err.message || 'Invalid URL or the site blocks scraping. Try another URL.';
      showError(message);
    }
  }

  scrapeBtn?.addEventListener('click', scrape);
  urlInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') scrape();
  });
  listSearch?.addEventListener('input', updateListFilter);

  // --- Export ---
  exportBtn?.addEventListener('click', () => {
    if (!lastScrapedData) return;
    const json = JSON.stringify(lastScrapedData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `scraper-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });
})();
