(() => {
  'use strict';

  function forwardLegacyLink() {
    const source = new URL(location.href);
    const builderAnchor = ['#build-your-package', '#custom-package-builder'].includes(source.hash);
    if (!builderAnchor && (source.hash || source.searchParams.get('zpkg') !== '1')) return;

    const destination = new URL('./build-your-package.html', source);
    destination.search = source.search;
    if (builderAnchor) destination.hash = source.hash;
    else destination.hash = 'build-your-package';
    location.replace(destination.href);
  }

  forwardLegacyLink();
  addEventListener('hashchange', forwardLegacyLink);
})();

