(function () {
  'use strict';

  // Feature flag: change enabled to false to restore the original dark-only interface.
  var DEFAULT_CONFIG = {
    enabled: true,
    storageKey: 'zyntra-theme'
  };
  var config = Object.assign({}, DEFAULT_CONFIG, window.ZyntraThemeConfig || {});
  window.ZyntraThemeConfig = config;

  var root = document.documentElement;
  var validThemes = { dark: true, light: true };

  function readPreference() {
    try {
      var saved = window.localStorage.getItem(config.storageKey);
      return validThemes[saved] ? saved : 'dark';
    } catch (error) {
      return 'dark';
    }
  }

  function writePreference(theme) {
    try {
      window.localStorage.setItem(config.storageKey, theme);
    } catch (error) {
      // The selected theme still applies for this page when storage is unavailable.
    }
  }

  function applyTheme(theme, persist) {
    var nextTheme = validThemes[theme] ? theme : 'dark';
    root.setAttribute('data-theme', nextTheme);
    root.style.colorScheme = nextTheme;
    if (persist) writePreference(nextTheme);
    updateToggle(nextTheme);
    return nextTheme;
  }

  function updateToggle(theme) {
    var toggle = document.querySelector('[data-theme-toggle]');
    if (!toggle) return;
    var isLight = theme === 'light';
    toggle.setAttribute('aria-checked', String(isLight));
    toggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
    toggle.setAttribute('title', isLight ? 'Switch to dark theme' : 'Switch to light theme');
    toggle.dataset.currentTheme = theme;
    var state = toggle.querySelector('[data-theme-state]');
    if (state) state.textContent = isLight ? 'Light theme active' : 'Dark theme active';
  }

  function createToggle() {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'theme-toggle';
    button.setAttribute('role', 'switch');
    button.setAttribute('data-theme-toggle', '');
    button.innerHTML =
      '<span class="theme-toggle__track" aria-hidden="true">' +
        '<svg class="theme-toggle__icon theme-toggle__icon--sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.5"></circle><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"></path></svg>' +
        '<svg class="theme-toggle__icon theme-toggle__icon--moon" viewBox="0 0 24 24"><path d="M20.1 15.5A8.4 8.4 0 0 1 8.5 3.9 8.5 8.5 0 1 0 20.1 15.5Z"></path></svg>' +
      '</span>' +
      '<span class="sr-only" data-theme-state></span>';
    button.addEventListener('click', function (event) {
      var nextTheme = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      if (event.isTrusted && document.startViewTransition && !root.hasAttribute('data-still') &&
          window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
        var box = button.getBoundingClientRect();
        root.style.setProperty('--cu-origin', (box.left + box.width / 2) + 'px ' + (box.top + box.height / 2) + 'px');
        root.classList.add('cu-switching');
        document.startViewTransition(function () {
          applyTheme(nextTheme, true);
        }).finished.finally(function () { root.classList.remove('cu-switching'); });
        return;
      }
      applyTheme(nextTheme, true);
    });
    return button;
  }

  function mountToggle() {
    if (!config.enabled || document.querySelector('[data-theme-toggle]')) return;
    var button = createToggle();
    var publicHeader = document.querySelector('.header-inner');

    if (!publicHeader) return;
    button.classList.add('theme-toggle--header');
    publicHeader.insertBefore(button, publicHeader.querySelector('.hamburger'));
    updateToggle(root.getAttribute('data-theme') || 'dark');
  }

  if (!config.enabled) {
    root.removeAttribute('data-theme');
    root.style.removeProperty('color-scheme');
    return;
  }

  applyTheme(readPreference(), false);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggle, { once: true });
  } else {
    mountToggle();
  }

  window.addEventListener('storage', function (event) {
    if (event.key === config.storageKey && validThemes[event.newValue]) {
      applyTheme(event.newValue, false);
    }
  });
}());
