// Генерация карточек каталога, поиск, фильтрация, сортировка и избранное.
// Все DOM-элементы создаются через createElement, textContent, classList и append (без innerHTML).

(function () {
  const catalogGrid = document.querySelector('#catalog-grid');
  const filtersForm = document.querySelector('#filters');

  if (!catalogGrid || !filtersForm || typeof products === 'undefined') {
    return;
  }

  const searchInput = document.querySelector('#filter-search');
  const sortSelect = document.querySelector('#filter-sort');
  const availableCheckbox = document.querySelector('#filter-available');
  const favoritesCheckbox = document.querySelector('#filter-favorites');
  const catalogCount = document.querySelector('#catalog-count');
  const catalogEmpty = document.querySelector('#catalog-empty');
  const catalogEmptyText = document.querySelector('#catalog-empty-text');
  const catalogEmptyReset = document.querySelector('#catalog-empty-reset');

  function getSelectedCategory() {
    const checked = filtersForm.querySelector('input[name="category"]:checked');
    return checked ? checked.value : 'all';
  }

  function createProductCard(product) {
    const card = document.createElement('article');
    card.classList.add('product-card', 'product-card--interactive');
    if (!product.isAvailable) {
      card.classList.add('product-card--unavailable');
    }
    card.tabIndex = 0;
    card.dataset.productId = String(product.id);
    card.dataset.category = product.category;
    card.dataset.price = String(product.price);

    // Верхняя зона с иконкой, бейджем и кнопкой избранного
    const art = document.createElement('div');
    art.classList.add('product-card__art');

    if (product.badge) {
      const badge = document.createElement('span');
      badge.classList.add('product-card__badge');
      badge.textContent = product.badge;
      art.append(badge);
    }

    const favButton = document.createElement('button');
    favButton.classList.add('product-card__fav');
    favButton.type = 'button';
    favButton.dataset.favoriteId = String(product.id);
    const isFav = window.LightWorldStore ? window.LightWorldStore.isFavorite(product.id) : false;
    favButton.classList.toggle('product-card__fav--active', isFav);
    favButton.setAttribute('aria-pressed', String(isFav));
    favButton.setAttribute('aria-label', isFav ? 'Убрать из избранного' : 'Добавить в избранное');
    favButton.textContent = isFav ? '★' : '☆';
    art.append(favButton);

    const icon = document.createElement('img');
    icon.classList.add('product-card__icon');
    icon.src = product.icon;
    icon.alt = product.title;
    icon.width = 64;
    icon.height = 64;
    art.append(icon);

    // Мета-строка: категория, рейтинг и наличие
    const meta = document.createElement('div');
    meta.classList.add('product-card__meta');

    const categoryBadge = document.createElement('span');
    categoryBadge.classList.add('product-card__category');
    categoryBadge.textContent = (typeof CATEGORY_LABELS !== 'undefined' && CATEGORY_LABELS[product.category])
      ? CATEGORY_LABELS[product.category]
      : product.category;

    const ratingEl = document.createElement('span');
    ratingEl.classList.add('product-card__rating');
    ratingEl.textContent = '★ ' + product.rating.toFixed(1);

    const statusEl = document.createElement('span');
    statusEl.classList.add('product-card__status');
    statusEl.classList.add(product.isAvailable ? 'product-card__status--in' : 'product-card__status--out');
    statusEl.textContent = product.isAvailable ? 'В наличии' : 'Нет в наличии';

    meta.append(categoryBadge, ratingEl, statusEl);

    // Заголовок и краткое описание
    const title = document.createElement('h3');
    title.classList.add('product-card__title');
    title.textContent = product.title;

    const text = document.createElement('p');
    text.classList.add('product-card__text');
    text.textContent = product.shortDescription;

    // Нижняя часть с ценой и кнопкой «В корзину»
    const footer = document.createElement('div');
    footer.classList.add('product-card__footer');

    const priceEl = document.createElement('p');
    priceEl.classList.add('product-card__price');
    priceEl.textContent = product.price + ' руб.';

    if (product.oldPrice) {
      const oldPriceEl = document.createElement('s');
      oldPriceEl.classList.add('product-card__old');
      oldPriceEl.textContent = ' ' + product.oldPrice;
      priceEl.append(oldPriceEl);
    }

    const cartBtn = document.createElement('button');
    cartBtn.classList.add('button', 'button--accent', 'product-card__button');
    cartBtn.type = 'button';

    if (product.isAvailable) {
      cartBtn.dataset.cartId = product.slug;
      cartBtn.dataset.cartName = product.title;
      cartBtn.dataset.cartPrice = String(product.price);
      cartBtn.textContent = 'В корзину';
    } else {
      cartBtn.disabled = true;
      cartBtn.textContent = 'Нет в наличии';
    }

    footer.append(priceEl, cartBtn);

    const hint = document.createElement('p');
    hint.classList.add('product-card__hint');
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = 'Нажми, чтобы узнать больше';

    card.append(art, meta, title, text, footer, hint);
    return card;
  }

  function getFilteredAndSortedProducts() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    const category = getSelectedCategory();
    const onlyAvailable = availableCheckbox ? availableCheckbox.checked : false;
    const onlyFavorites = favoritesCheckbox ? favoritesCheckbox.checked : false;
    const sortValue = sortSelect ? sortSelect.value : 'default';

    const filtered = products.filter(function (product) {
      const matchesCategory = category === 'all' || product.category === category;
      const matchesQuery = product.title.toLowerCase().includes(query);
      const matchesAvailable = !onlyAvailable || product.isAvailable;
      const matchesFavorite = !onlyFavorites || (window.LightWorldStore && window.LightWorldStore.isFavorite(product.id));
      return matchesCategory && matchesQuery && matchesAvailable && matchesFavorite;
    });

    // Сортируем копию массива, чтобы не изменять исходный порядок products
    const sorted = [...filtered];

    if (sortValue === 'price-asc') {
      sorted.sort(function (a, b) {
        return a.price - b.price;
      });
    } else if (sortValue === 'price-desc') {
      sorted.sort(function (a, b) {
        return b.price - a.price;
      });
    } else if (sortValue === 'title-asc') {
      sorted.sort(function (a, b) {
        return a.title.localeCompare(b.title, 'ru');
      });
    } else if (sortValue === 'title-desc') {
      sorted.sort(function (a, b) {
        return b.title.localeCompare(a.title, 'ru');
      });
    }

    return sorted;
  }

  function renderCatalog() {
    const list = getFilteredAndSortedProducts();

    catalogGrid.replaceChildren();

    list.forEach(function (product) {
      catalogGrid.append(createProductCard(product));
    });

    if (catalogCount) {
      catalogCount.textContent = 'Найдено товаров: ' + list.length + ' из ' + products.length;
    }

    if (catalogEmpty) {
      const isEmpty = list.length === 0;
      catalogEmpty.hidden = !isEmpty;
      if (isEmpty && catalogEmptyText) {
        const query = searchInput ? searchInput.value.trim() : '';
        if (query) {
          catalogEmptyText.textContent = 'По запросу «' + query + '» ничего не найдено. Попробуйте изменить поиск или сбросить фильтры.';
        } else if (favoritesCheckbox && favoritesCheckbox.checked) {
          catalogEmptyText.textContent = 'В избранном пока нет подходящих товаров. Отметьте понравившиеся карточки звёздочкой ★.';
        } else {
          catalogEmptyText.textContent = 'Подходящих товаров не нашлось. Попробуйте выбрать другую категорию или сбросить фильтры.';
        }
      }
    }
  }

  function resetAllFilters() {
    filtersForm.reset();
    renderCatalog();
  }

  // Поиск реагирует сразу при вводе (событие input)
  if (searchInput) {
    searchInput.addEventListener('input', renderCatalog);
  }

  // Фильтры и сортировка реагируют на событие change
  filtersForm.querySelectorAll('input[name="category"]').forEach(function (radio) {
    radio.addEventListener('change', renderCatalog);
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', renderCatalog);
  }

  if (availableCheckbox) {
    availableCheckbox.addEventListener('change', renderCatalog);
  }

  if (favoritesCheckbox) {
    favoritesCheckbox.addEventListener('change', renderCatalog);
  }

  filtersForm.addEventListener('submit', function (event) {
    event.preventDefault();
    renderCatalog();
  });

  filtersForm.addEventListener('reset', function () {
    setTimeout(renderCatalog, 0);
  });

  if (catalogEmptyReset) {
    catalogEmptyReset.addEventListener('click', resetAllFilters);
  }

  // Делегирование событий внутри сетки карточек (избранное и быстрый просмотр)
  catalogGrid.addEventListener('click', function (event) {
    const favBtn = event.target.closest('[data-favorite-id]');
    if (favBtn) {
      event.stopPropagation();
      const productId = Number(favBtn.dataset.favoriteId);
      if (window.LightWorldStore) {
        const added = window.LightWorldStore.toggleFavorite(productId);
        window.LightWorldStore.showToast(added ? 'Добавлено в избранное' : 'Удалено из избранного');
      }
      renderCatalog();
      return;
    }

    if (event.target.closest('[data-cart-id]') || event.target.closest('.product-card__button')) {
      return;
    }

    const card = event.target.closest('.product-card');
    if (!card) {
      return;
    }

    const productId = Number(card.dataset.productId);
    const product = products.find(function (item) {
      return item.id === productId;
    });

    if (product && window.LightWorldModal) {
      window.LightWorldModal.openQuickView(product);
    }
  });

  catalogGrid.addEventListener('keydown', function (event) {
    if (event.key !== 'Enter') {
      return;
    }
    const card = event.target.closest('.product-card');
    if (!card || event.target !== card) {
      return;
    }
    const productId = Number(card.dataset.productId);
    const product = products.find(function (item) {
      return item.id === productId;
    });
    if (product && window.LightWorldModal) {
      window.LightWorldModal.openQuickView(product);
    }
  });

  document.addEventListener('favorites:changed', renderCatalog);

  renderCatalog();
})();
