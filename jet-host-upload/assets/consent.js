(() => {
  const key = 'ax-external-content';
  let choice = null;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'accepted' || saved === 'rejected') choice = saved;
  } catch (error) {
    console.error('Unable to read privacy preferences:', error);
  }
  window.AX_MARKET_CONSENT = choice === 'accepted';

  if (window.AX_MARKET_CONSENT) {
    const fonts = document.createElement('link');
    fonts.rel = 'stylesheet';
    fonts.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap';
    document.head.append(fonts);
    document.querySelectorAll('[data-ax-market-src]').forEach((placeholder) => {
      const script = document.createElement('script');
      script.src = placeholder.dataset.axMarketSrc;
      script.async = true;
      document.head.append(script);
    });
  }

  const banner = document.createElement('section');
  banner.className = 'privacy-banner';
  banner.setAttribute('aria-labelledby', 'privacy-banner-title');
  banner.hidden = choice !== null;
  banner.innerHTML = '<div><h2 id="privacy-banner-title"></h2><p data-privacy-description></p><p data-privacy-error role="alert"></p></div><div class="privacy-actions"><a href="/privacy/"></a><button type="button" class="button button-secondary" data-privacy-reject></button><button type="button" class="button button-primary" data-privacy-accept></button></div>';
  document.body.append(banner);

  if (!window.AX_MARKET_CONSENT) {
    document.querySelectorAll('gecko-coin-list-widget, gecko-coin-price-chart-widget').forEach((widget) => {
      widget.hidden = true;
      const notice = document.createElement('p');
      notice.className = 'empty-state';
      notice.dataset.privacyBlocked = '';
      widget.after(notice);
    });
    document.querySelectorAll('[data-stat], [data-fng-label], [data-breadth-total]').forEach((element) => { element.textContent = '—'; });
    document.querySelectorAll('[data-market-status], [data-movers-list], [data-market-update]').forEach((element) => {
      element.dataset.privacyBlocked = '';
    });
    const table = document.querySelector('[data-market-table]');
    if (table) table.innerHTML = '<tr><td class="table-status" colspan="7" data-privacy-blocked></td></tr>';
  }

  const render = () => {
    const en = document.documentElement.lang === 'en';
    banner.querySelector('a').href = en ? '/en/privacy/' : '/privacy/';
    banner.querySelector('h2').textContent = en ? 'Privacy and cookies' : 'Поверителност и бисквитки';
    banner.querySelector('[data-privacy-description]').textContent = en
      ? 'We store your language and privacy choices on this device. With your permission, external providers load market data, charts and fonts and may process your IP address or use storage. You can change your choice at any time.'
      : 'Запазваме избора ви за език и поверителност на това устройство. С ваше разрешение външни доставчици зареждат пазарни данни, графики и шрифтове и могат да обработват IP адреса ви или да използват съхранение. Можете да промените избора си по всяко време.';
    banner.querySelector('a').textContent = en ? 'Privacy policy' : 'Политика за поверителност';
    banner.querySelector('[data-privacy-reject]').textContent = en ? 'Decline' : 'Отказ';
    banner.querySelector('[data-privacy-accept]').textContent = en ? 'Allow' : 'Разрешавам';
    document.querySelectorAll('[data-privacy-blocked]').forEach((element) => {
      element.textContent = en
        ? 'External market data is disabled. To enable it, open Privacy settings.'
        : 'Външните пазарни данни са изключени. За да ги включите, отворете Настройки за поверителност.';
    });
    document.querySelectorAll('[data-privacy-settings]').forEach((button) => {
      button.textContent = en ? 'Privacy settings' : 'Настройки за поверителност';
    });
  };
  const save = (next) => {
    try {
      localStorage.setItem(key, next);
      if (localStorage.getItem(key) !== next) throw new Error('Privacy preference was not saved');
      location.reload();
    } catch (error) {
      console.error('Unable to save privacy preferences:', error);
      banner.querySelector('[data-privacy-error]').textContent = document.documentElement.lang === 'en'
        ? 'Your choice could not be saved. Check your browser storage settings and try again.'
        : 'Изборът не можа да бъде запазен. Проверете настройките за съхранение на браузъра и опитайте отново.';
    }
  };
  banner.querySelector('[data-privacy-accept]').addEventListener('click', () => save('accepted'));
  banner.querySelector('[data-privacy-reject]').addEventListener('click', () => save('rejected'));
  document.querySelectorAll('[data-privacy-settings]').forEach((button) => {
    button.addEventListener('click', () => {
      banner.hidden = false;
      banner.querySelector('[data-privacy-reject]').focus();
    });
  });
  document.addEventListener('ax:languagechange', render);
  render();
})();
