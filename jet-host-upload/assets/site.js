(() => {
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);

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
  let language = 'bg';
  try {
    const savedLanguage = localStorage.getItem(languageKey);
    if (savedLanguage && validLanguages.has(savedLanguage)) language = savedLanguage;
  } catch (error) {
    console.error('Unable to read saved language:', error);
  }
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
    const currentPath = window.location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
    const activePath = currentPath === '/' ? '/' : items
      .filter(([href]) => href !== '/')
      .find(([href]) => currentPath.startsWith(href))?.[0];
    mobileNav.className = 'mobile-bottom-nav';
    mobileNav.setAttribute('aria-label', language === 'en' ? 'Quick navigation' : 'Бърза навигация');
    mobileNav.innerHTML = items.map(([href, icon, label]) => {
      const active = href === activePath;
      return `<a href="${href}"${active ? ' aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><use href="/assets/site-icons.svg#${icon}"></use></svg>
        <span>${label}</span>
      </a>`;
    }).join('');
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
    renderMobileNav();
    refreshDashboard();
  };
  collectLocalizableContent();
  document.querySelectorAll('[data-language-toggle]').forEach((button) => {
    button.addEventListener('click', () => applyLanguage(language === 'bg' ? 'en' : 'bg'));
  });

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
        next.value = new URL('/newsletter/thanks/', window.location.origin).href;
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
      let currentPage = 1;
      const renderPagination = (pageCount) => {
        if (!pagination) return;
        pagination.hidden = pageCount <= 1;
        pagination.setAttribute('aria-label', language === 'en' ? 'Blog pages' : 'Страници на блога');
        pagination.innerHTML = Array.from({ length: pageCount }, (_, index) => {
          const page = index + 1;
          const current = page === currentPage;
          const label = language === 'en' ? `Page ${page}` : `Страница ${page}`;
          return `<button type="button" data-page="${page}" aria-label="${label}"${current ? ' aria-current="page"' : ''}>${page}</button>`;
        }).join('');
      };
      const renderPosts = (resetPage = false) => {
        if (resetPage) currentPage = 1;
        const locale = language === 'en' ? 'en' : 'bg';
        const query = search?.value.trim().toLocaleLowerCase(locale) ?? '';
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
        renderPagination(pageCount);
        list.innerHTML = pagePosts.map((post) => {
          const title = escapeHtml(language === 'en' ? (post.title_en || post.title || 'Untitled') : (post.title || 'Без заглавие'));
          const excerpt = escapeHtml(language === 'en' ? (post.excerpt_en || post.excerpt || '') : (post.excerpt || ''));
          const category = escapeHtml(language === 'en' ? (post.category_en || post.category || 'Analysis') : (post.category || 'Анализ'));
          const sentimentText = language === 'en' ? (post.sentiment_en || post.sentiment) : post.sentiment;
          const sentiment = sentimentText ? `<span class="post-sentiment">${escapeHtml(sentimentText)}</span>` : '';
          const date = post.date
            ? new Date(`${post.date}T12:00:00`).toLocaleDateString(language === 'en' ? 'en-US' : 'bg-BG', { day: 'numeric', month: 'long', year: 'numeric' })
            : '';
          const slug = encodeURIComponent(post.slug);
          const cover = post.cover ? `<img src="${escapeHtml(post.cover)}" alt="" loading="lazy">` : 'AX';
          return `<article class="post-card">
            <a href="/blog/${slug}/" aria-label="${title}">
              <div class="post-cover">${cover}</div>
              <div class="post-content">
                <div class="post-meta"><span class="post-tag">${category}</span>${sentiment}<time>${escapeHtml(date)}</time></div>
                <h2>${title}</h2><p>${excerpt}</p>
              </div>
            </a>
          </article>`;
        }).join('');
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
      list.innerHTML = '<p class="empty-state">Списъкът с публикации не се зареди. Проверете дали файлът <code>blog/posts.json</code> е качен.</p>';
    }
  });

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
  if (compareControls) {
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
        next.value = new URL('/contact/thanks/', window.location.origin).href;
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
const fetchJson = async (url) => {
  const response = await fetch(url, { cache: 'no-store' });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
};
const loadMarketCoins = async () => {
  const cacheKey = `ax-market-coins-${currency}`;
  const cacheDuration = 90_000;
  try {
    const cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
    if (Array.isArray(cached?.coins) && Date.now() - cached.savedAt < cacheDuration) return cached.coins;
  } catch (error) {
    console.error('Unable to read cached market data:', error);
  }
  const coins = await fetchJson(`https://api.coingecko.com/api/v3/coins/markets?vs_currency=${currency}&order=market_cap_desc&per_page=50&page=1&sparkline=false&price_change_percentage=24h`);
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

const dashboard = document.querySelector('[data-market-dashboard]');
const moversList = document.querySelector('[data-movers-list]');
if (dashboard || moversList || tickerTrack) {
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
  };
  const renderMarkets = (coins) => {
    if (tickerTrack) {
      const tickerItems = coins.slice(0, 15).map((coin) => {
        const change = Number(coin.price_change_percentage_24h) || 0;
        const direction = change >= 0 ? 'positive' : 'negative';
        return `<span class="ticker-item"><strong>${escapeHtml(String(coin.symbol).toUpperCase())}</strong><span>${escapeHtml(formatPrice(coin.current_price))}</span><b class="${direction}">${change > 0 ? '+' : ''}${change.toFixed(2)}%</b></span>`;
      }).join('<i></i>');
      if (tickerItems) tickerTrack.innerHTML = `${tickerItems}<i></i>${tickerItems}`;
    }
    const changes = coins.map((coin) => Number(coin.price_change_percentage_24h) || 0);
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
      .sort((a, b) => Math.abs(Number(b.price_change_percentage_24h) || 0) - Math.abs(Number(a.price_change_percentage_24h) || 0))
      .slice(0, 6);
    if (!movers.length) {
      moversList.innerHTML = `<p class="empty-state">${document.documentElement.lang === 'en' ? 'No market movers are available.' : 'Няма налични данни за движенията на пазара.'}</p>`;
      return;
    }
    moversList.innerHTML = movers.map((coin) => {
      const change = Number(coin.price_change_percentage_24h) || 0;
      const direction = change >= 0 ? 'positive' : 'negative';
      const slug = encodeURIComponent(coin.id);
      return `<a class="mover-card" href="/markets/coin/?id=${slug}">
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
      requests.push(loadMarketCoins()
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
