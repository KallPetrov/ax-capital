(() => {
  document.documentElement.classList.add('js');

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
  const fetchJson = async (url) => {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    return response.json();
  };

  const languageKey = 'ax-lang';
  const validLanguages = new Set(['bg', 'en']);
  const translations = window.AX_TRANSLATIONS;
  if (!translations?.text || !translations?.attributes) {
    console.error('Static translations did not load from /assets/site-translations.js.');
  }
  const textTranslations = translations?.text ?? {};
  const attributeTranslations = translations?.attributes ?? {};
  const originalText = new WeakMap();
  const originalAttributes = new WeakMap();
  const textNodes = [];
  const translatableAttributes = ['aria-label', 'placeholder', 'title', 'alt', 'content'];
  const originalTitle = document.title;
  const tickerTrack = document.querySelector('.ticker-track');
  let language = window.location.pathname.startsWith('/en/') ? 'en' : 'bg';
  const localizedPath = (path) => language === 'en' ? `/en${path}` : path;
  const dedicatedMarketPages = new Set([
    'binancecoin', 'bitcoin', 'ethereum', 'hyperliquid', 'ripple',
    'solana', 'tether', 'tron', 'usd-coin', 'zcash',
  ]);
  const marketPageUrl = (coinId) => {
    const id = String(coinId ?? '');
    return dedicatedMarketPages.has(id)
      ? localizedPath(`/markets/${id}/`)
      : `${localizedPath('/markets/coin/')}?id=${encodeURIComponent(id)}`;
  };
  let refreshCoinDetail = () => {};
  let rerenderRelatedPosts = () => {};
  document.documentElement.lang = language;

  const preserveWhitespace = (value, replacement) => {
    const match = value.match(/^(\s*)([\s\S]*?)(\s*)$/);
    return match ? `${match[1]}${replacement}${match[3]}` : replacement;
  };
  const renderMobileNav = () => {
    let mobileNav = document.querySelector('[data-mobile-bottom-nav]');
    if (!mobileNav) {
      mobileNav = document.createElement('nav');
      mobileNav.dataset.mobileBottomNav = '';
      const main = document.querySelector('main');
      if (main) main.before(mobileNav);
      else document.body.append(mobileNav);
    }
    const items = language === 'en'
      ? [
          ['/', 'lucide-house', 'Home'],
          ['/markets/', 'lucide-chart-column', 'Markets'],
          ['/blog/', 'lucide-newspaper', 'Blog'],
          ['/terminal/', 'lucide-zap', 'aX Terminal'],
        ]
      : [
          ['/', 'lucide-house', 'Начало'],
          ['/markets/', 'lucide-chart-column', 'Пазари'],
          ['/blog/', 'lucide-newspaper', 'Блог'],
          ['/terminal/', 'lucide-zap', 'aX Terminal'],
        ];
    const currentPath = window.location.pathname.replace(/^\/en(?=\/)/, '').replace(/index\.html$/, '').replace(/\/?$/, '/');
    const activePath = currentPath === '/' ? '/' : items
      .filter(([href]) => href !== '/')
      .find(([href]) => currentPath.startsWith(href))?.[0];
    mobileNav.className = 'mobile-bottom-nav';
    mobileNav.setAttribute('aria-label', language === 'en' ? 'Quick navigation' : 'Бърза навигация');
    mobileNav.innerHTML = items.map(([href, icon, label]) => {
      const active = href === activePath;
      return `<a href="${localizedPath(href)}"${active ? ' aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><use href="/assets/site-icons.svg#${icon}"></use></svg>
        <span>${label}</span>
      </a>`;
    }).join('');
  };
  const renderPostCard = (post) => {
    const title = escapeHtml(language === 'en' ? (post.title_en || post.title || 'Untitled') : (post.title || 'Без заглавие'));
    const excerpt = escapeHtml(language === 'en' ? (post.excerpt_en || post.excerpt || '') : (post.excerpt || ''));
    const category = escapeHtml(language === 'en' ? (post.category_en || post.category || 'Analysis') : (post.category || 'Анализ'));
    const sentimentText = language === 'en' ? (post.sentiment_en || post.sentiment) : post.sentiment;
    const sentiment = sentimentText ? `<span class="post-sentiment">${escapeHtml(sentimentText)}</span>` : '';
    const date = post.date
      ? new Date(`${post.date}T12:00:00`).toLocaleDateString(language === 'en' ? 'en-US' : 'bg-BG', { day: 'numeric', month: 'long', year: 'numeric' })
      : '';
    const readingMinutes = Number(post.reading_minutes);
    const readingTime = Number.isInteger(readingMinutes) && readingMinutes > 0
      ? `<span class="post-read-time">${readingMinutes} ${language === 'en' ? 'min read' : 'мин. четене'}</span>`
      : '';
    const slug = encodeURIComponent(post.slug);
    const cover = post.cover ? `<img src="${escapeHtml(post.cover)}" alt="" loading="lazy">` : 'AX';
    return `<article class="post-card">
      <a href="${localizedPath(`/blog/${slug}/`)}" aria-label="${title}">
        <div class="post-cover">${cover}</div>
        <div class="post-content">
          <div class="post-meta"><span class="post-tag">${category}</span>${sentiment}<time>${escapeHtml(date)}</time></div>
          <h2>${title}</h2><p>${excerpt}</p>
          ${readingTime ? `<div class="post-card-footer">${readingTime}</div>` : ''}
        </div>
      </a>
    </article>`;
  };
  const collectLocalizableContent = () => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (node.parentElement && !['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(node.parentElement.tagName)) {
        originalText.set(node, node.nodeValue ?? '');
        textNodes.push(node);
      }
      node = walker.nextNode();
    }
    document.querySelectorAll('*').forEach((element) => {
      const saved = {};
      translatableAttributes.forEach((attribute) => {
        const value = element.getAttribute(attribute);
        if (value !== null) saved[attribute] = value;
      });
      if (Object.keys(saved).length) originalAttributes.set(element, saved);
    });
  };
  const applyLanguage = (nextLanguage, persist = true) => {
    if (!validLanguages.has(nextLanguage)) return;
    language = nextLanguage;
    document.documentElement.lang = language;
    const copyStatus = document.querySelector('[data-copy-status]');
    if (copyStatus) copyStatus.textContent = '';
    if (persist) {
      try {
        localStorage.setItem(languageKey, language);
      } catch (error) {
        console.error('Unable to save language preference:', error);
      }
    }
    textNodes.forEach((node) => {
      const source = originalText.get(node) ?? '';
      const trimmed = source.trim();
      const translated = language === 'en' ? textTranslations[trimmed] : undefined;
      node.nodeValue = translated === undefined ? source : preserveWhitespace(source, translated);
    });
    document.querySelectorAll('*').forEach((element) => {
      const saved = originalAttributes.get(element);
      if (!saved) return;
      Object.entries(saved).forEach(([attribute, source]) => {
        const translated = language === 'en' ? attributeTranslations[source] : undefined;
        element.setAttribute(attribute, translated ?? source);
      });
    });
    document.title = language === 'en'
      ? (textTranslations[originalTitle] ?? attributeTranslations[originalTitle] ?? originalTitle)
      : originalTitle;
    const socialTitle = document.querySelector('meta[property="og:title"]');
    const socialDescription = document.querySelector('meta[property="og:description"]');
    const description = document.querySelector('meta[name="description"]');
    if (socialTitle) socialTitle.setAttribute('content', document.title);
    if (socialDescription && description) socialDescription.setAttribute('content', description.getAttribute('content') ?? '');
    document.querySelectorAll('[data-language-toggle]').forEach((button) => {
      button.textContent = language === 'en' ? 'BG' : 'EN';
      button.setAttribute('aria-label', language === 'en' ? 'Switch to Bulgarian' : 'Switch to English');
    });
    document.querySelectorAll('gecko-coin-list-widget, gecko-coin-price-chart-widget').forEach((widget) => {
      if (widget.getAttribute('locale') !== language) {
        const replacement = widget.cloneNode(true);
        replacement.setAttribute('locale', language);
        widget.replaceWith(replacement);
      }
    });
    rerenderPosts();
    rerenderRelatedPosts();
    renderMobileNav();
    refreshCoinDetail();
    refreshDashboard();
    document.dispatchEvent(new Event('ax:languagechange'));
  };
  collectLocalizableContent();
  document.querySelectorAll('[data-language-toggle]').forEach((link) => {
    if (link instanceof HTMLAnchorElement) {
      const path = language === 'en'
        ? window.location.pathname.replace(/^\/en(?=\/)/, '')
        : `/en${window.location.pathname}`;
      link.href = path + window.location.search + window.location.hash;
    }
    link.addEventListener('click', () => {
      try {
        localStorage.setItem(languageKey, language === 'bg' ? 'en' : 'bg');
      } catch (error) {
        console.error('Unable to save language preference:', error);
      }
    });
  });

  const copyAddressButton = document.querySelector('[data-copy-address]');
  const supportAddress = document.querySelector('#support-address');
  const copyStatus = document.querySelector('[data-copy-status]');
  if (copyAddressButton && supportAddress instanceof HTMLInputElement && copyStatus) {
    copyAddressButton.addEventListener('click', async () => {
      try {
        if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
        await navigator.clipboard.writeText(supportAddress.value);
        copyStatus.textContent = language === 'en' ? 'Address copied.' : 'Адресът е копиран.';
      } catch (error) {
        console.error('Unable to copy the wallet address:', error);
        supportAddress.focus();
        supportAddress.select();
        copyStatus.textContent = language === 'en'
          ? 'Could not copy automatically. Copy the selected address manually.'
          : 'Автоматичното копиране не успя. Копирайте маркирания адрес ръчно.';
      }
    });
  }

  const menuButton = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.main-nav');
  if (menuButton && nav) {
    menuButton.addEventListener('click', () => {
      const open = menuButton.getAttribute('aria-expanded') !== 'true';
      menuButton.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('open', open);
    });
  }
  document.querySelectorAll('[data-newsletter-form]').forEach((form) => {
    form.addEventListener('submit', () => {
      const next = form.elements.namedItem('_next');
      if (next instanceof HTMLInputElement) {
        next.value = new URL(localizedPath('/newsletter/thanks/'), window.location.origin).href;
      }
    });
  });

  document.querySelectorAll('[data-post-list]').forEach(async (list) => {
    const limit = Number(list.dataset.limit) || Infinity;
    try {
      const response = await fetch('/blog/posts.json', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Blog index returned ${response.status}`);
      const posts = await response.json();
      if (!Array.isArray(posts)) throw new Error('Blog index must be an array');
      const visible = posts
        .filter((post) => typeof post.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(post.slug))
        .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')));
      const search = document.querySelector('[data-post-search]');
      const categoryButtons = [...document.querySelectorAll('[data-post-category]')];
      const pagination = list.parentElement.querySelector('[data-post-pagination]');
      const pageSize = Number(list.dataset.pageSize) || 6;
      let selectedCategory = 'all';
      const initialPage = Math.max(1, Number(list.dataset.pageCurrent) || 1);
      let currentPage = initialPage;
      const renderPagination = (pageCount, filtered) => {
        if (!pagination) return;
        pagination.hidden = pageCount <= 1;
        pagination.setAttribute('aria-label', language === 'en' ? 'Blog pages' : 'Страници на блога');
        const start = Math.floor((currentPage - 1) / 6) * 6 + 1;
        const count = Math.min(6, pageCount - start + 1);
        const previousLabel = language === 'en' ? 'Previous page' : 'Предишна страница';
        const nextLabel = language === 'en' ? 'Next page' : 'Следваща страница';
        const pageLink = (page, label, content, current = false) => filtered
          ? `<button type="button" data-page="${page}" aria-label="${label}"${current ? ' aria-current="page"' : ''}>${content}</button>`
          : `<a href="${localizedPath(page === 1 ? '/blog/' : `/blog/page/${page}/`)}" aria-label="${label}"${current ? ' aria-current="page"' : ''}>${content}</a>`;
        const previous = currentPage === 1 ? `<span class="pagination-disabled" aria-disabled="true">&laquo;</span>` : pageLink(currentPage - 1, previousLabel, '&laquo;');
        const pages = Array.from({ length: count }, (_, index) => {
          const page = start + index;
          const current = page === currentPage;
          const label = language === 'en' ? `Page ${page}` : `Страница ${page}`;
          return pageLink(page, label, page, current);
        }).join('');
        const next = currentPage === pageCount ? `<span class="pagination-disabled" aria-disabled="true">&raquo;</span>` : pageLink(currentPage + 1, nextLabel, '&raquo;');
        pagination.innerHTML = previous + pages + next;
      };
      const renderPosts = (resetPage = false) => {
        const locale = language === 'en' ? 'en' : 'bg';
        const query = search?.value.trim().toLocaleLowerCase(locale) ?? '';
        const isFiltered = Boolean(query) || selectedCategory !== 'all';
        if (resetPage) currentPage = isFiltered ? 1 : initialPage;
        const filtered = visible.filter((post) => {
          const matchesCategory = selectedCategory === 'all' || post.category === selectedCategory;
          const searchable = language === 'en'
            ? `${post.title_en ?? post.title ?? ''} ${post.excerpt_en ?? post.excerpt ?? ''} ${post.category_en ?? post.category ?? ''}`.toLocaleLowerCase(locale)
            : `${post.title ?? ''} ${post.excerpt ?? ''} ${post.category ?? ''}`.toLocaleLowerCase(locale);
          return matchesCategory && searchable.includes(query);
        });
        if (!filtered.length) {
          list.innerHTML = visible.length
            ? `<p class="empty-state">${language === 'en' ? 'No articles found.' : 'Няма намерени статии.'}</p>`
            : `<p class="empty-state">${language === 'en' ? 'No articles have been published yet. Check back soon.' : 'Все още няма публикувани статии. Очаквайте скоро нови анализи.'}</p>`;
          if (pagination) {
            pagination.hidden = true;
            pagination.replaceChildren();
          }
          return;
        }
        const pageCount = pagination ? Math.ceil(filtered.length / pageSize) : 1;
        currentPage = Math.min(currentPage, pageCount);
        const pagePosts = pagination
          ? filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
          : filtered.slice(0, limit);
        renderPagination(pageCount, isFiltered);
        list.innerHTML = pagePosts.map(renderPostCard).join('');
      };
      rerenderPosts = renderPosts;
      search?.addEventListener('input', () => renderPosts(true));
      categoryButtons.forEach((button) => button.addEventListener('click', () => {
        selectedCategory = button.dataset.postCategory || 'all';
        categoryButtons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
        renderPosts(true);
      }));
      pagination?.addEventListener('click', (event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('button[data-page]');
        if (!(button instanceof HTMLButtonElement)) return;
        const nextPage = Number(button.dataset.page);
        if (!Number.isInteger(nextPage) || nextPage < 1) return;
        currentPage = nextPage;
        renderPosts();
        pagination.querySelector('[aria-current="page"]')?.focus({ preventScroll: true });
        list.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      renderPosts();
    } catch (error) {
      console.error('Unable to load blog posts:', error);
      const message = document.createElement('p');
      message.className = 'empty-state';
      const hasFallback = Boolean(list.querySelector('.post-card a[href]'));
      message.textContent = language === 'en'
        ? (hasFallback ? 'The interactive article list could not be loaded. The available articles are listed below.' : 'The article list could not be loaded. Please try again later.')
        : (hasFallback ? 'Интерактивният списък не се зареди. Достъпните статии са изброени по-долу.' : 'Списъкът със статии не се зареди. Моля, опитайте отново по-късно.');
      list.before(message);
    }
  });

  const articleBody = document.querySelector('.article-body');
  const articleMeta = document.querySelector('.article-meta');
  const articleMain = articleBody?.closest('.page-main');
  if (articleBody && articleMeta && articleMain) {
    const readingTime = document.createElement('span');
    readingTime.className = 'article-read-time';
    articleMeta.append(readingTime);
    const renderArticleReadingTime = () => {
      const words = articleBody.textContent.trim().split(/\s+/).filter(Boolean).length;
      const minutes = Math.max(1, Math.ceil(words / 200));
      readingTime.textContent = language === 'en' ? `${minutes} min read` : `${minutes} мин. четене`;
    };
    const relatedSection = document.createElement('section');
    relatedSection.className = 'related-posts';
    articleMeta.closest('article')?.after(relatedSection);
    let relatedPosts = [];
    let relatedError = false;
    const renderRelatedPosts = () => {
      const heading = language === 'en' ? 'Related articles' : 'Свързани статии';
      const eyebrow = language === 'en' ? 'More from AX Capital' : 'Още от AX Capital';
      if (relatedError) {
        relatedSection.innerHTML = `<p class="empty-state">${language === 'en' ? 'Related articles could not be loaded.' : 'Свързаните статии не успяха да се заредят.'}</p>`;
        return;
      }
      relatedSection.innerHTML = `<div class="section-heading"><div><p class="eyebrow">${eyebrow}</p><h2>${heading}</h2></div></div><div class="post-grid"></div>`;
      const grid = relatedSection.querySelector('.post-grid');
      if (grid) grid.innerHTML = relatedPosts.length
        ? relatedPosts.map(renderPostCard).join('')
        : `<p class="empty-state">${language === 'en' ? 'No related articles are available yet.' : 'Все още няма свързани статии.'}</p>`;
    };
    rerenderRelatedPosts = () => {
      renderArticleReadingTime();
      renderRelatedPosts();
    };
    renderArticleReadingTime();
    renderRelatedPosts();
    fetchJson('/blog/posts.json')
      .then((posts) => {
        if (!Array.isArray(posts)) throw new Error('Blog index must be an array');
        const currentSlug = window.location.pathname.split('/').filter(Boolean).pop();
        const currentPost = posts.find((post) => post.slug === currentSlug);
        const category = currentPost?.category;
        const symbol = currentPost?.symbol;
        relatedPosts = posts
          .filter((post) => post.slug !== currentSlug && typeof post.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(post.slug))
          .map((post) => ({
            post,
            score: (symbol && post.symbol === symbol ? 4 : 0) + (category && post.category === category ? 2 : 0),
          }))
          .sort((a, b) => b.score - a.score || String(b.post.date ?? '').localeCompare(String(a.post.date ?? '')))
          .slice(0, 3)
          .map(({ post }) => post);
        renderRelatedPosts();
      })
      .catch((error) => {
        console.error('Unable to load related articles:', error);
        relatedError = true;
        renderRelatedPosts();
      });
  }

  const glossarySearch = document.querySelector('[data-glossary-search]');
  if (glossarySearch) {
    const terms = [...document.querySelectorAll('[data-glossary-term]')];
    const empty = document.querySelector('[data-glossary-empty]');
    glossarySearch.addEventListener('input', () => {
      const query = glossarySearch.value.trim().toLowerCase();
      let matches = 0;
      terms.forEach((term) => {
        const visible = term.textContent.toLowerCase().includes(query);
        term.hidden = !visible;
        if (visible) matches += 1;
      });
      if (empty) empty.hidden = matches !== 0;
    });
  }

  const compareControls = document.querySelector('[data-compare]');
  if (compareControls && window.AX_MARKET_CONSENT) {
    const selects = [...compareControls.querySelectorAll('[data-compare-coin]')];
    const renderCharts = () => {
      document.querySelectorAll('[data-compare-chart-slot]').forEach((slot) => {
        const key = slot.getAttribute('data-compare-chart-slot');
        const selection = selects.find((select) => select.getAttribute('data-compare-coin') === key);
        if (!selection) return;
        const chart = document.createElement('gecko-coin-price-chart-widget');
        chart.setAttribute('locale', language);
        chart.setAttribute('dark-mode', 'true');
        chart.setAttribute('transparent-background', 'true');
        chart.setAttribute('outlined', 'true');
        chart.setAttribute('initial-currency', 'usd');
        chart.setAttribute('coin-id', selection.value);
        slot.replaceChildren(chart);
      });
    };
    selects.forEach((select) => select.addEventListener('change', renderCharts));
  }

  const contactForm = document.querySelector('[data-contact-form]');
  if (contactForm instanceof HTMLFormElement) {
    contactForm.addEventListener('submit', () => {
      const next = contactForm.elements.namedItem('_next');
      if (next instanceof HTMLInputElement) {
        next.value = new URL(localizedPath('/contact/thanks/'), window.location.origin).href;
      }
    });
  }

const currency = 'usd';
let refreshDashboard = () => {};
let rerenderPosts = () => {};
const formatMoney = (value, currencyCode = currency) => new Intl.NumberFormat(
  'en-US',
  { style: 'currency', currency: currencyCode.toUpperCase(), notation: 'compact', maximumFractionDigits: 2 },
).format(value);
const formatPrice = (value, currencyCode = currency) => new Intl.NumberFormat(
  'en-US',
  { style: 'currency', currency: currencyCode.toUpperCase(), maximumSignificantDigits: 6 },
).format(value);
const loadMarketCoins = async (includeSparklines = false) => {
  const cacheKey = `ax-market-coins-${currency}-${includeSparklines ? 'sparklines' : 'standard'}`;
  const cacheDuration = 90_000;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (Array.isArray(cached?.coins) && Date.now() - cached.savedAt < cacheDuration) return cached.coins;
  } catch (error) {
    console.error('Unable to read cached market data:', error);
  }
  const coins = await fetchJson(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=${currency}&order=market_cap_desc&per_page=50&page=1&sparkline=${includeSparklines}&price_change_percentage=24h,7d`);
  if (!Array.isArray(coins) || coins.length === 0) throw new Error('CoinGecko market response must contain at least one coin.');
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), coins }));
  } catch (error) {
    console.error('Unable to cache market data:', error);
  }
  return coins;
};

document.querySelectorAll('gecko-coin-list-widget, gecko-coin-price-chart-widget').forEach((widget) => {
  widget.setAttribute('initial-currency', currency);
});

const coinChartWidget = document.querySelector('[data-coin-chart]');
if (coinChartWidget && window.AX_MARKET_CONSENT) {
  const coinId = coinChartWidget.getAttribute('coin-id') || '';
  const chartSection = coinChartWidget.closest('.coin-widget');
  const pageMain = coinChartWidget.closest('.page-main');
  if (!/^[a-z0-9-]+$/i.test(coinId) || !chartSection || !pageMain) {
    console.error('Unable to initialize coin details: the chart coin ID or page container is invalid.');
  } else {
    const coinPanel = pageMain.querySelector('[data-coin-detail]') || document.createElement('section');
    const initialName = coinPanel.querySelector('[data-coin-name]')?.textContent ?? '';
    const initialSymbol = coinPanel.querySelector('[data-coin-symbol]')?.textContent ?? '';
    coinPanel.className = 'coin-detail';
    coinPanel.setAttribute('aria-live', 'polite');
    coinPanel.innerHTML = `<div class="coin-heading"><img data-coin-image alt="" hidden><div><h1><span data-coin-name>${escapeHtml(initialName)}</span> <small data-coin-symbol>${escapeHtml(initialSymbol)}</small></h1><p class="data-credit" data-coin-rank></p></div></div><p class="coin-price"><span data-coin-price>—</span> <span data-coin-change></span></p><div class="coin-stats" data-coin-stats></div><p class="data-credit" data-coin-status>${language === 'en' ? 'Loading market details…' : 'Зареждаме пазарните детайли…'}</p>`;
    if (!coinPanel.isConnected) chartSection.before(coinPanel);
    const statLabels = {
      bg: [
        ['rank', 'Ранг в пазара'], ['day', 'Промяна за 24 часа'], ['week', 'Промяна за 7 дни'], ['month', 'Промяна за 30 дни'],
        ['ath', 'Исторически връх (ATH)'], ['ath-change', 'Промяна от ATH'], ['atl', 'Историческо дъно (ATL)'],
        ['atl-change', 'Промяна от ATL'], ['market-cap', 'Пазарна капитализация'], ['volume', 'Обем за 24 часа'],
        ['circulating', 'Циркулиращо предлагане'], ['max-supply', 'Максимално предлагане'],
      ],
      en: [
        ['rank', 'Market rank'], ['day', '24-hour change'], ['week', '7-day change'], ['month', '30-day change'],
        ['ath', 'All-time high (ATH)'], ['ath-change', 'Change from ATH'], ['atl', 'All-time low (ATL)'],
        ['atl-change', 'Change from ATL'], ['market-cap', 'Market capitalization'], ['volume', '24-hour volume'],
        ['circulating', 'Circulating supply'], ['max-supply', 'Maximum supply'],
      ],
    };
    const statsGrid = coinPanel.querySelector('[data-coin-stats]');
    statLabels.bg.forEach(([key]) => {
      const card = document.createElement('article');
      card.className = 'coin-stat';
      card.innerHTML = `<span data-coin-label="${key}"></span><strong data-coin-value="${key}">—</strong>`;
      statsGrid.append(card);
    });
    const faq = document.createElement('section');
    faq.className = 'coin-faq';
    faq.setAttribute('aria-live', 'polite');
    const dataCredit = chartSection.nextElementSibling;
    (dataCredit?.classList.contains('data-credit') ? dataCredit : chartSection).after(faq);
    let coinData;
    const setStat = (key, value) => {
      const element = coinPanel.querySelector(`[data-coin-value="${key}"]`);
      if (element) element.textContent = value;
    };
    const formatCoinNumber = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))
      ? new Intl.NumberFormat(language === 'en' ? 'en-US' : 'bg-BG', { maximumFractionDigits: 2 }).format(Number(value))
      : '—';
    const formatCoinPrice = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))
      ? formatPrice(Number(value))
      : '—';
    const formatCoinMoney = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))
      ? formatMoney(Number(value))
      : '—';
    const formatCoinPercent = (value) => value !== null && value !== undefined && Number.isFinite(Number(value))
      ? `${Number(value) > 0 ? '+' : ''}${Number(value).toFixed(2)}%`
      : '—';
    const renderCoinDetail = () => {
      if (!coinData) return;
      const labels = statLabels[language === 'en' ? 'en' : 'bg'];
      labels.forEach(([key, label]) => {
        const element = coinPanel.querySelector(`[data-coin-label="${key}"]`);
        if (element) element.textContent = label;
      });
      const market = coinData.market_data;
      const nameElement = coinPanel.querySelector('[data-coin-name]');
      const symbolElement = coinPanel.querySelector('[data-coin-symbol]');
      const imageElement = coinPanel.querySelector('[data-coin-image]');
      const rankElement = coinPanel.querySelector('[data-coin-rank]');
      const statusElement = coinPanel.querySelector('[data-coin-status]');
      if (nameElement) nameElement.textContent = coinData.name || coinData.id;
      if (symbolElement) symbolElement.textContent = `(${String(coinData.symbol || '').toUpperCase()})`;
      if (rankElement) rankElement.textContent = `${language === 'en' ? 'Market rank' : 'Ранг в пазара'}: ${coinData.market_cap_rank ? `#${coinData.market_cap_rank}` : '—'}`;
      const image = coinData.image?.small;
      if (imageElement && image) {
        try {
          const imageUrl = new URL(image);
          if (imageUrl.protocol === 'https:' && ['coin-images.coingecko.com', 'assets.coingecko.com'].includes(imageUrl.hostname)) {
            imageElement.src = imageUrl.href;
            imageElement.alt = coinData.name || '';
            imageElement.hidden = false;
          }
        } catch (error) {
          console.error('CoinGecko returned an invalid coin image URL:', error);
        }
      }
      const currentPrice = market.current_price?.[currency];
      const change24h = market.price_change_percentage_24h;
      const priceElement = coinPanel.querySelector('[data-coin-price]');
      const changeElement = coinPanel.querySelector('[data-coin-change]');
      if (priceElement) priceElement.textContent = formatCoinPrice(currentPrice);
      if (changeElement) {
        changeElement.textContent = formatCoinPercent(change24h);
        changeElement.className = change24h === null || change24h === undefined ? '' : Number(change24h) >= 0 ? 'positive' : 'negative';
      }
      const formatDate = (value) => {
        if (!value) return '';
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'bg-BG', { dateStyle: 'medium' }).format(date);
      };
      setStat('rank', coinData.market_cap_rank ? `#${coinData.market_cap_rank}` : '—');
      setStat('day', formatCoinPercent(market.price_change_percentage_24h));
      setStat('week', formatCoinPercent(market.price_change_percentage_7d));
      setStat('month', formatCoinPercent(market.price_change_percentage_30d));
      setStat('ath', formatCoinPrice(market.ath?.[currency]));
      setStat('ath-change', formatCoinPercent(market.ath_change_percentage?.[currency]));
      setStat('atl', formatCoinPrice(market.atl?.[currency]));
      setStat('atl-change', formatCoinPercent(market.atl_change_percentage?.[currency]));
      setStat('market-cap', formatCoinMoney(market.market_cap?.[currency]));
      setStat('volume', formatCoinMoney(market.total_volume?.[currency]));
      setStat('circulating', formatCoinNumber(market.circulating_supply));
      setStat('max-supply', formatCoinNumber(market.max_supply));
      if (statusElement) statusElement.textContent = language === 'en'
        ? `Data provided by CoinGecko${coinData.last_updated ? ` · updated ${formatDate(coinData.last_updated)}` : ''}.`
        : `Данните са от CoinGecko${coinData.last_updated ? ` · обновени ${formatDate(coinData.last_updated)}` : ''}.`;
      const faqHeading = language === 'en' ? 'Frequently asked questions' : 'Често задавани въпроси';
      const faqItems = language === 'en'
        ? [
            [`What is ${coinData.name}'s current market rank?`, `${coinData.name} is ranked ${coinData.market_cap_rank ? `#${coinData.market_cap_rank}` : '—'} by market capitalization.`],
            [`How far is ${coinData.name} from its all-time high?`, `The current price is ${formatCoinPercent(market.ath_change_percentage?.[currency])} from its all-time high of ${formatCoinPrice(market.ath?.[currency])}${formatDate(market.ath_date?.[currency]) ? `, recorded ${formatDate(market.ath_date[currency])}` : ''}.`],
            [`How has ${coinData.name} moved over the past week?`, `The reported 7-day price change is ${formatCoinPercent(market.price_change_percentage_7d)}.`],
          ]
        : [
            [`Какъв е текущият ранг на ${coinData.name}?`, `${coinData.name} е на ${coinData.market_cap_rank ? `#${coinData.market_cap_rank}` : '—'} място по пазарна капитализация.`],
            [`Колко е ${coinData.name} под историческия си връх?`, `Текущата цена е ${formatCoinPercent(market.ath_change_percentage?.[currency])} спрямо ATH от ${formatCoinPrice(market.ath?.[currency])}${formatDate(market.ath_date?.[currency]) ? `, отчетен на ${formatDate(market.ath_date[currency])}` : ''}.`],
            [`Как се е променила цената на ${coinData.name} за 7 дни?`, `Отчетената промяна за 7 дни е ${formatCoinPercent(market.price_change_percentage_7d)}.`],
          ];
      faq.innerHTML = `<h2>${faqHeading}</h2>${faqItems.map(([question, answer]) => `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join('')}`;
    };
    refreshCoinDetail = renderCoinDetail;
    fetchJson(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(coinId)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`)
      .then((data) => {
        if (!data?.market_data || !data.name) throw new Error('CoinGecko returned incomplete coin details.');
        coinData = data;
        renderCoinDetail();
      })
      .catch((error) => {
        console.error(`Unable to load CoinGecko details for ${coinId}:`, error);
        const statusElement = coinPanel.querySelector('[data-coin-status]');
        if (statusElement) statusElement.textContent = language === 'en'
          ? 'Detailed market data is temporarily unavailable. The chart may still load.'
          : 'Подробните пазарни данни временно не са налични. Графиката може да се зареди.';
      });
  }
}

const dashboard = document.querySelector('[data-market-dashboard]');
const moversList = document.querySelector('[data-movers-list]');
const marketTable = document.querySelector('[data-market-table]');
const marketHead = document.querySelector('[data-market-head]');
const marketSearch = document.querySelector('[data-market-search]');
const marketUpdate = document.querySelector('[data-market-update]');
if (window.AX_MARKET_CONSENT && (dashboard || moversList || tickerTrack)) {
  const marketStatus = document.querySelector('[data-market-status]');
  const globalCacheKey = `ax-global-indicators-v1-${currency}`;
  const globalFreshFor = 180_000;
  const globalStaleFor = 21_600_000;
  const isCompleteGlobalData = (data) => {
    const values = ['marketCap', 'volume', 'btcDominance', 'ethDominance', 'activeCoins', 'marketChange'];
    return values.every((key) => data?.[key] !== null && data?.[key] !== undefined && data?.[key] !== ''
      && Number.isFinite(Number(data[key])))
      && Number(data.marketCap) > 0
      && Number(data.volume) >= 0
      && Number(data.btcDominance) >= 0
      && Number(data.btcDominance) <= 100
      && Number(data.ethDominance) >= 0
      && Number(data.ethDominance) <= 100
      && Number(data.activeCoins) >= 0;
  };
  const readGlobalCache = () => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(globalCacheKey) || 'null');
      return cached && Number.isFinite(cached.fetchedAt) && isCompleteGlobalData(cached.data) ? cached : null;
    } catch (error) {
      console.error('Unable to read cached global indicators:', error);
      return null;
    }
  };
  const saveGlobalCache = (data) => {
    try {
      sessionStorage.setItem(globalCacheKey, JSON.stringify({ fetchedAt: data.fetchedAt, data }));
    } catch (error) {
      console.error('Unable to cache global indicators:', error);
    }
  };
  const loadGlobalIndicators = async () => {
    const cached = readGlobalCache();
    if (cached && Date.now() - cached.fetchedAt < globalFreshFor) return cached.data;
    try {
      const response = await fetchJson('https://api.coingecko.com/api/v3/global');
      const data = {
        marketCap: response.data?.total_market_cap?.[currency],
        volume: response.data?.total_volume?.[currency],
        btcDominance: response.data?.market_cap_percentage?.btc,
        ethDominance: response.data?.market_cap_percentage?.eth,
        activeCoins: response.data?.active_cryptocurrencies,
        marketChange: response.data?.[`market_cap_change_percentage_24h_${currency}`],
        provider: 'CoinGecko',
        fallback: false,
        fetchedAt: Date.now(),
      };
      if (!isCompleteGlobalData(data)) throw new Error('CoinGecko global response is missing one or more required indicators.');
      saveGlobalCache(data);
      return data;
    } catch (primaryError) {
      console.error('Unable to load global indicators from CoinGecko:', primaryError);
    }
    try {
      const [global, ethereum] = await Promise.all([
        fetchJson('https://api.coinpaprika.com/v1/global'),
        fetchJson('https://api.coinpaprika.com/v1/tickers/eth-ethereum?quotes=USD'),
      ]);
      const marketCap = Number(global.market_cap_usd);
      const data = {
        marketCap,
        volume: Number(global.volume_24h_usd),
        btcDominance: Number(global.bitcoin_dominance_percentage),
        ethDominance: (Number(ethereum.quotes?.USD?.market_cap) / marketCap) * 100,
        activeCoins: Number(global.cryptocurrencies_number),
        marketChange: Number(global.market_cap_change_24h),
        provider: 'CoinPaprika',
        fallback: true,
        fetchedAt: Date.now(),
      };
      if (!isCompleteGlobalData(data)) throw new Error('CoinPaprika global response is missing one or more required indicators.');
      saveGlobalCache(data);
      return data;
    } catch (fallbackError) {
      console.error('Unable to load global indicators from CoinPaprika:', fallbackError);
      if (cached && Date.now() - cached.fetchedAt < globalStaleFor) return { ...cached.data, stale: true };
      throw new Error('Both global market data sources are unavailable.');
    }
  };
  const renderGlobal = (data) => {
    const stats = {
      'market-cap': data.marketCap,
      volume: data.volume,
      'btc-dominance': data.btcDominance,
      'eth-dominance': data.ethDominance,
      'active-coins': data.activeCoins,
    };
    Object.entries(stats).forEach(([key, value]) => {
      const element = document.querySelector(`[data-stat="${key}"]`);
      if (element) element.textContent = !Number.isFinite(Number(value))
        ? '—'
        : key.endsWith('dominance')
          ? `${Number(value).toFixed(1)}%`
          : key === 'active-coins'
            ? new Intl.NumberFormat(document.documentElement.lang === 'en' ? 'en-US' : 'bg-BG').format(value)
            : formatMoney(value);
    });
    const changeElement = document.querySelector('[data-stat="market-change"]');
    if (changeElement) {
      const change = Number(data.marketChange);
      changeElement.textContent = Number.isFinite(change) ? `${change > 0 ? '+' : ''}${change.toFixed(2)}%` : '—';
      changeElement.classList.toggle('positive', Number.isFinite(change) && change >= 0);
      changeElement.classList.toggle('negative', Number.isFinite(change) && change < 0);
    }
  };
  const renderGlobalUnavailable = () => {
    document.querySelectorAll('[data-stat]').forEach((element) => { element.textContent = '—'; });
  };
  const renderMarketsUnavailable = () => {
    ['[data-breadth-up]', '[data-breadth-down]', '[data-breadth-total]'].forEach((selector) => {
      const element = document.querySelector(selector);
      if (element) element.textContent = '—';
    });
    const meter = document.querySelector('[data-breadth-meter]');
    if (meter) meter.style.width = '0%';
    if (moversList) {
      moversList.innerHTML = `<p class="empty-state">${document.documentElement.lang === 'en' ? 'Market movement data is temporarily unavailable.' : 'Данните за пазарните движения временно не са налични.'}</p>`;
    }
    if (marketTable) {
      marketTable.innerHTML = `<tr><td class="table-status" colspan="7">${document.documentElement.lang === 'en' ? 'Market data is temporarily unavailable.' : 'Пазарните данни временно не са налични.'}</td></tr>`;
    }
    if (marketUpdate) marketUpdate.textContent = document.documentElement.lang === 'en'
      ? 'Could not load market data from CoinGecko.'
      : 'Пазарните данни от CoinGecko не се заредиха.';
  };
  const getCoinChange = (coin, period) => {
    const value = period === '7d'
      ? (coin.price_change_percentage_7d_in_currency ?? coin.price_change_percentage_7d)
      : (coin.price_change_percentage_24h_in_currency ?? coin.price_change_percentage_24h);
    return value !== null && value !== undefined && Number.isFinite(Number(value)) ? Number(value) : null;
  };
  const renderSparkline = (prices, change) => {
    if (!Array.isArray(prices) || prices.length < 2) return '<span class="sparkline-unavailable">—</span>';
    const values = prices.map(Number).filter(Number.isFinite);
    if (values.length < 2) return '<span class="sparkline-unavailable">—</span>';
    const low = Math.min(...values);
    const spread = Math.max(...values) - low || 1;
    const points = values.map((value, index) => {
      const x = (index / (values.length - 1)) * 92 + 2;
      const y = 28 - ((value - low) / spread) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
    const stroke = change === null || change >= 0 ? '#10b981' : '#f87171';
    const label = document.documentElement.lang === 'en' ? '7-day price chart' : 'Ценова графика за 7 дни';
    return `<svg class="market-sparkline" viewBox="0 0 96 32" role="img" aria-label="${label}"><polyline points="${points}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  };
  let displayedMarketCoins = [];
  const renderMarketTable = (coins) => {
    if (!marketTable || !marketHead) return;
    const english = document.documentElement.lang === 'en';
    const headers = english
      ? ['#', 'Cryptocurrency', 'Price', '24h', 'Market cap', '7d', 'Trend']
      : ['#', 'Криптовалута', 'Цена', '24 ч.', 'Пазарна кап.', '7 дни', 'Графика'];
    marketHead.innerHTML = `<tr>${headers.map((header) => `<th scope="col">${header}</th>`).join('')}</tr>`;
    const query = marketSearch?.value.trim().toLocaleLowerCase(english ? 'en-US' : 'bg-BG') ?? '';
    const filteredCoins = coins.filter((coin) => `${coin.name} ${coin.symbol}`.toLocaleLowerCase(english ? 'en-US' : 'bg-BG').includes(query));
    if (!filteredCoins.length) {
      marketTable.innerHTML = `<tr><td class="table-status" colspan="7">${english ? 'No matching cryptocurrencies.' : 'Няма намерени криптовалути.'}</td></tr>`;
    } else {
      marketTable.innerHTML = filteredCoins.map((coin, index) => {
        const change24 = getCoinChange(coin, '24h');
        const change7 = getCoinChange(coin, '7d');
        const changeClass = (change) => change === null ? '' : change >= 0 ? 'positive' : 'negative';
        const changeLabel = (change) => change === null ? '—' : `${change > 0 ? '+' : ''}${change.toFixed(2)}%`;
        const coinUrl = marketPageUrl(coin.id);
        const name = escapeHtml(coin.name || coin.id);
        const symbol = escapeHtml(String(coin.symbol || '').toUpperCase());
        const image = typeof coin.image === 'string' ? `<img src="${escapeHtml(coin.image)}" alt="" loading="lazy">` : '';
        const price = coin.current_price === null || coin.current_price === undefined ? '—' : formatPrice(Number(coin.current_price));
        const marketCap = coin.market_cap === null || coin.market_cap === undefined ? '—' : formatMoney(Number(coin.market_cap));
        return `<tr>
          <td>${escapeHtml(String(coin.market_cap_rank ?? index + 1))}</td>
          <td><span class="coin-cell">${image}<a href="${coinUrl}">${name}<span class="coin-symbol">${symbol}</span></a></span></td>
          <td>${escapeHtml(price)}</td>
          <td class="${changeClass(change24)}">${changeLabel(change24)}</td>
          <td>${escapeHtml(marketCap)}</td>
          <td class="${changeClass(change7)}">${changeLabel(change7)}</td>
          <td>${renderSparkline(coin.sparkline_in_7d?.price, change7)}</td>
        </tr>`;
      }).join('');
    }
    if (marketUpdate) {
      const updated = new Intl.DateTimeFormat(english ? 'en-US' : 'bg-BG', { hour: '2-digit', minute: '2-digit' }).format(new Date());
      marketUpdate.textContent = english
        ? `Showing ${filteredCoins.length} of ${coins.length} coins · Updated ${updated}`
        : `Показани ${filteredCoins.length} от ${coins.length} валути · Обновено ${updated} ч.`;
    }
  };
  marketSearch?.addEventListener('input', () => {
    if (displayedMarketCoins.length) renderMarketTable(displayedMarketCoins);
  });
  const renderMarkets = (coins) => {
    if (marketTable) {
      displayedMarketCoins = coins;
      renderMarketTable(coins);
    }
    if (tickerTrack) {
      const tickerItems = coins.slice(0, 15).map((coin) => {
        const change = getCoinChange(coin, '24h') ?? 0;
        const direction = change >= 0 ? 'positive' : 'negative';
        return `<span class="ticker-item"><strong>${escapeHtml(String(coin.symbol).toUpperCase())}</strong><span>${escapeHtml(formatPrice(coin.current_price))}</span><b class="${direction}">${change > 0 ? '+' : ''}${change.toFixed(2)}%</b></span>`;
      }).join('<i></i>');
      if (tickerItems) tickerTrack.innerHTML = `${tickerItems}<i></i>${tickerItems}`;
    }
    const changes = coins.map((coin) => getCoinChange(coin, '24h') ?? 0);
    const up = changes.filter((change) => change > 0.05).length;
    const down = changes.filter((change) => change < -0.05).length;
    const total = changes.length;
    const upElement = document.querySelector('[data-breadth-up]');
    const downElement = document.querySelector('[data-breadth-down]');
    const meter = document.querySelector('[data-breadth-meter]');
    const totalElement = document.querySelector('[data-breadth-total]');
    if (upElement) upElement.textContent = String(up);
    if (downElement) downElement.textContent = String(down);
    if (meter) meter.style.width = `${total ? (up / total) * 100 : 0}%`;
    if (totalElement) totalElement.textContent = `${total} ${document.documentElement.lang === 'en' ? 'coins tracked' : 'монети в извадката'}`;

    if (!moversList) return;
    const movers = [...coins]
      .filter((coin) => coin.image && coin.name && coin.symbol)
      .sort((a, b) => Math.abs(getCoinChange(b, '24h') ?? 0) - Math.abs(getCoinChange(a, '24h') ?? 0))
      .slice(0, 6);
    if (!movers.length) {
      moversList.innerHTML = `<p class="empty-state">${document.documentElement.lang === 'en' ? 'No market movers are available.' : 'Няма налични данни за движенията на пазара.'}</p>`;
      return;
    }
    moversList.innerHTML = movers.map((coin) => {
      const change = getCoinChange(coin, '24h') ?? 0;
      const direction = change >= 0 ? 'positive' : 'negative';
      const coinUrl = marketPageUrl(coin.id);
      return `<a class="mover-card" href="${coinUrl}">
        <span class="mover-coin"><img src="${escapeHtml(coin.image)}" alt="" loading="lazy"><span><strong>${escapeHtml(coin.name)}</strong><small>${escapeHtml(coin.symbol)}</small></span></span>
        <span class="mover-value"><strong>${escapeHtml(formatPrice(coin.current_price))}</strong><span class="${direction}">${change > 0 ? '+' : ''}${change.toFixed(2)}%</span></span>
      </a>`;
    }).join('');
  };
  const renderFearGreed = (entry) => {
    const value = Number(entry.value);
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error('Fear & Greed value is outside the expected range.');
    const labels = {
      'Extreme Fear': document.documentElement.lang === 'en' ? 'Extreme fear' : 'Краен страх',
      Fear: document.documentElement.lang === 'en' ? 'Fear' : 'Страх',
      Neutral: document.documentElement.lang === 'en' ? 'Neutral' : 'Неутрално',
      Greed: document.documentElement.lang === 'en' ? 'Greed' : 'Алчност',
      'Extreme Greed': document.documentElement.lang === 'en' ? 'Extreme greed' : 'Крайна алчност',
    };
    const valueElement = document.querySelector('[data-fng-value]');
    const labelElement = document.querySelector('[data-fng-label]');
    const meter = document.querySelector('[data-fng-meter]');
    if (valueElement) valueElement.textContent = String(value);
    if (labelElement) labelElement.textContent = labels[entry.value_classification] || entry.value_classification;
    if (meter) meter.style.marginLeft = `${Math.max(0, Math.min(100, value))}%`;
  };
  const renderFearGreedUnavailable = () => {
    const valueElement = document.querySelector('[data-fng-value]');
    const labelElement = document.querySelector('[data-fng-label]');
    const meter = document.querySelector('[data-fng-meter]');
    if (valueElement) valueElement.textContent = '—';
    if (labelElement) labelElement.textContent = document.documentElement.lang === 'en' ? 'Temporarily unavailable' : 'Временно недостъпен';
    if (meter) meter.style.marginLeft = '0%';
  };
  refreshDashboard = async () => {
    const failures = [];
    const requests = [];
    let globalData;
    if (dashboard) {
      requests.push(loadGlobalIndicators()
        .then((data) => { globalData = data; renderGlobal(data); })
        .catch((error) => {
          console.error('Unable to load global indicators from either provider:', error);
          renderGlobalUnavailable();
          failures.push('global');
        }));
      requests.push(fetchJson('https://api.alternative.me/fng/?limit=1&format=json')
        .then((response) => {
          if (!Array.isArray(response.data) || !response.data[0]) throw new Error('Fear & Greed response did not contain data');
          renderFearGreed(response.data[0]);
        })
        .catch((error) => {
          console.error('Unable to load Fear & Greed data:', error);
          renderFearGreedUnavailable();
          failures.push('sentiment');
        }));
    }
    if (dashboard || moversList || tickerTrack) {
      requests.push(loadMarketCoins(Boolean(marketTable))
        .then(renderMarkets)
        .catch((error) => {
          console.error('Unable to load market movers:', error);
          renderMarketsUnavailable();
          failures.push('markets');
        }));
    }
    await Promise.all(requests);
    if (marketStatus) {
      const english = document.documentElement.lang === 'en';
      const messages = [];
      if (globalData?.stale) {
        const updatedAt = new Intl.DateTimeFormat(english ? 'en-US' : 'bg-BG', {
          dateStyle: 'short',
          timeStyle: 'short',
        }).format(new Date(globalData.fetchedAt));
        messages.push(english
          ? `Showing the last cached global indicators from ${globalData.provider}, fetched ${updatedAt}; live sources are unavailable.`
          : `Показваме последните кеширани глобални показатели от ${globalData.provider}, заредени на ${updatedAt}; източниците временно не отговарят.`);
      } else if (globalData?.fallback) {
        messages.push(english
          ? 'Global indicators are from the CoinPaprika backup source; market prices are from CoinGecko.'
          : 'Глобалните показатели са от резервния източник CoinPaprika; пазарните цени са от CoinGecko.');
      } else if (failures.includes('global')) {
        messages.push(english
          ? 'Global indicators are temporarily unavailable from both data providers.'
          : 'Глобалните показатели временно не са достъпни от двата източника.');
      } else {
        messages.push(english
          ? 'Global indicators and market prices are from CoinGecko; sentiment is from Alternative.me.'
          : 'Глобалните показатели и пазарните цени са от CoinGecko; сентиментът е от Alternative.me.');
      }
      if (failures.includes('markets')) {
        messages.push(english ? 'Market breadth and top movers are temporarily unavailable.' : 'Пазарната ширина и топ движенията временно не са налични.');
      }
      if (failures.includes('sentiment')) {
        messages.push(english ? 'The Fear & Greed index is temporarily unavailable.' : 'Индексът „Страх и алчност“ временно не е наличен.');
      }
      marketStatus.textContent = messages.join(' ');
    }
  };
  window.setInterval(refreshDashboard, 120_000);
}

applyLanguage(language, false);

})();
