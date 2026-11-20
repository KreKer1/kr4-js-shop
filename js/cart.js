// Корзина, избранное, промокоды и уведомления на странице (без alert и innerHTML).
// Состояние сохраняется в localStorage.

(function () {
  const CART_KEY = 'lightworld-cart';
  const FAVORITES_KEY = 'lightworld-favorites';
  const PROMO_KEY = 'lightworld-promo';

  function loadStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      return;
    }
  }

  function loadCart() {
    const data = loadStorage(CART_KEY, []);
    return Array.isArray(data) ? data : [];
  }

  function saveCart(cart) {
    saveStorage(CART_KEY, cart);
  }

  function loadFavorites() {
    const data = loadStorage(FAVORITES_KEY, []);
    return Array.isArray(data) ? data : [];
  }

  function saveFavorites(list) {
    saveStorage(FAVORITES_KEY, list);
  }

  function loadPromo() {
    const code = loadStorage(PROMO_KEY, '');
    return typeof code === 'string' ? code : '';
  }

  function savePromo(code) {
    saveStorage(PROMO_KEY, code);
  }

  // Показ ненавязчивого уведомления на странице вместо alert()
  function showToast(message, type) {
    let container = document.querySelector('#toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.classList.add('toast-container');
      container.setAttribute('aria-live', 'polite');
      document.body.append(container);
    }

    const toast = document.createElement('div');
    toast.classList.add('toast');
    if (type === 'error') {
      toast.classList.add('toast--error');
    } else if (type === 'success') {
      toast.classList.add('toast--success');
    }
    toast.textContent = message;
    container.append(toast);

    setTimeout(function () {
      toast.classList.add('toast--hide');
      setTimeout(function () {
        toast.remove();
      }, 250);
    }, 2600);
  }

  // Подсчёт количества товаров в корзине через reduce()
  function getCartCount(cart) {
    const items = cart || loadCart();
    return items.reduce(function (sum, item) {
      return sum + item.qty;
    }, 0);
  }

  // Расчёт базовой суммы корзины через reduce()
  function getCartSubtotal(cart) {
    const items = cart || loadCart();
    return items.reduce(function (sum, item) {
      return sum + Number(item.price) * item.qty;
    }, 0);
  }

  // Расчёт скидки и итоговой суммы с учётом промокода
  function getCartSummary(cart) {
    const items = cart || loadCart();
    const subtotal = getCartSubtotal(items);
    const promoCode = loadPromo();
    const promoInfo = (typeof PROMO_CODES !== 'undefined' && promoCode) ? PROMO_CODES[promoCode] : null;
    const discountPercent = promoInfo ? promoInfo.percent : 0;
    const discountAmount = Math.round((subtotal * discountPercent) / 100);
    const total = Math.max(0, subtotal - discountAmount);

    return {
      count: getCartCount(items),
      subtotal: subtotal,
      promoCode: promoInfo ? promoCode : '',
      promoLabel: promoInfo ? promoInfo.label : '',
      discountPercent: discountPercent,
      discountAmount: discountAmount,
      total: total
    };
  }

  function updateCartBadge() {
    const badge = document.querySelector('#cart-count');
    if (!badge) {
      return;
    }
    const count = getCartCount();
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  function addToCart(id, name, price) {
    const cart = loadCart();
    const normalizedId = String(id);
    const numericPrice = Number(price);
    const existing = cart.find(function (entry) {
      return String(entry.id) === normalizedId;
    });

    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        id: normalizedId,
        name: String(name),
        price: numericPrice,
        qty: 1
      });
    }

    saveCart(cart);
    updateCartBadge();
    renderCartPage();
    showToast('Добавлено в корзину: ' + name, 'success');
  }

  function clearCart() {
    saveCart([]);
    savePromo('');
    updateCartBadge();
    renderCartPage();
  }

  function isFavorite(productId) {
    return loadFavorites().includes(Number(productId));
  }

  function toggleFavorite(productId) {
    const numericId = Number(productId);
    let favs = loadFavorites();
    let added = false;

    if (favs.includes(numericId)) {
      favs = favs.filter(function (id) {
        return id !== numericId;
      });
    } else {
      favs.push(numericId);
      added = true;
    }

    saveFavorites(favs);
    updateFavoritesCounters();
    return added;
  }

  function updateFavoritesCounters() {
    const count = loadFavorites().length;
    document.querySelectorAll('[data-favorites-count]').forEach(function (el) {
      el.textContent = String(count);
    });
  }

  // Безопасная генерация строки товара в корзине без innerHTML
  function createCartItemElement(item) {
    const row = document.createElement('li');
    row.classList.add('cart__item');
    row.dataset.id = String(item.id);

    const info = document.createElement('div');
    info.classList.add('cart__info');

    const nameEl = document.createElement('span');
    nameEl.classList.add('cart__name');
    nameEl.textContent = item.name;

    const unitEl = document.createElement('span');
    unitEl.classList.add('cart__unit');
    unitEl.textContent = item.price + ' руб. / шт.';

    info.append(nameEl, unitEl);

    const qtyWrap = document.createElement('div');
    qtyWrap.classList.add('cart__qty');

    const minusBtn = document.createElement('button');
    minusBtn.classList.add('cart__qty-button');
    minusBtn.type = 'button';
    minusBtn.dataset.action = 'minus';
    minusBtn.setAttribute('aria-label', 'Убрать одну штуку');
    minusBtn.textContent = '−';

    const qtyValue = document.createElement('span');
    qtyValue.classList.add('cart__qty-value');
    qtyValue.textContent = String(item.qty);

    const plusBtn = document.createElement('button');
    plusBtn.classList.add('cart__qty-button');
    plusBtn.type = 'button';
    plusBtn.dataset.action = 'plus';
    plusBtn.setAttribute('aria-label', 'Добавить ещё одну');
    plusBtn.textContent = '+';

    qtyWrap.append(minusBtn, qtyValue, plusBtn);

    const priceEl = document.createElement('span');
    priceEl.classList.add('cart__price');
    priceEl.textContent = (Number(item.price) * item.qty) + ' руб.';

    const removeBtn = document.createElement('button');
    removeBtn.classList.add('cart__remove');
    removeBtn.type = 'button';
    removeBtn.dataset.action = 'remove';
    removeBtn.setAttribute('aria-label', 'Удалить из корзины');
    removeBtn.textContent = '×';

    row.append(info, qtyWrap, priceEl, removeBtn);
    return row;
  }

  function renderCartPage() {
    const cartList = document.querySelector('#cart-list');
    if (!cartList) {
      return;
    }

    const cartEmpty = document.querySelector('#cart-empty');
    const cartSummaryBox = document.querySelector('#cart-summary');
    const cartSubtotalEl = document.querySelector('#cart-subtotal');
    const cartDiscountRow = document.querySelector('#cart-discount-row');
    const cartDiscountEl = document.querySelector('#cart-discount');
    const cartTotalEl = document.querySelector('#cart-total');
    const cartItemsCountEl = document.querySelector('#cart-items-count');
    const cartPromoBlock = document.querySelector('#cart-promo');
    const promoInput = document.querySelector('#promo-input');
    const promoStatus = document.querySelector('#promo-status');
    const promoRemoveBtn = document.querySelector('#promo-remove');
    const cartClearBtn = document.querySelector('#cart-clear');
    const cartOrderSection = document.querySelector('#cart-order');

    const cart = loadCart();
    cartList.replaceChildren();

    cart.forEach(function (item) {
      cartList.append(createCartItemElement(item));
    });

    const summary = getCartSummary(cart);
    const isEmpty = cart.length === 0;

    if (cartEmpty) {
      cartEmpty.hidden = !isEmpty;
    }
    cartList.hidden = isEmpty;

    if (cartSummaryBox) {
      cartSummaryBox.hidden = isEmpty;
    }
    if (cartPromoBlock) {
      cartPromoBlock.hidden = isEmpty;
    }
    if (cartClearBtn) {
      cartClearBtn.hidden = isEmpty;
    }
    if (cartOrderSection) {
      // Оставляем форму заявки доступной, чтобы её можно было проверить и заполнить,
      // даже если пользователь зашёл на order.html напрямую
      cartOrderSection.hidden = false;
    }

    if (cartItemsCountEl) {
      cartItemsCountEl.textContent = String(summary.count);
    }
    if (cartSubtotalEl) {
      cartSubtotalEl.textContent = summary.subtotal + ' руб.';
    }
    if (cartDiscountRow && cartDiscountEl) {
      cartDiscountRow.hidden = summary.discountAmount === 0;
      cartDiscountEl.textContent = '−' + summary.discountAmount + ' руб. (' + summary.discountPercent + '%)';
    }
    if (cartTotalEl) {
      cartTotalEl.textContent = String(summary.total);
    }

    if (promoInput && promoStatus && promoRemoveBtn) {
      if (summary.promoCode) {
        promoInput.value = summary.promoCode;
        promoStatus.textContent = summary.promoLabel;
        promoStatus.classList.remove('promo__status--error');
        promoStatus.classList.add('promo__status--success');
        promoRemoveBtn.hidden = false;
      } else {
        promoRemoveBtn.hidden = true;
      }
    }
  }

  function initCartPageEvents() {
    const cartList = document.querySelector('#cart-list');
    if (cartList) {
      cartList.addEventListener('click', function (event) {
        const button = event.target.closest('button');
        if (!button) {
          return;
        }
        const row = button.closest('.cart__item');
        if (!row) {
          return;
        }
        const id = row.dataset.id;
        let cart = loadCart();
        const item = cart.find(function (entry) {
          return String(entry.id) === String(id);
        });
        if (!item) {
          return;
        }

        if (button.dataset.action === 'plus') {
          item.qty += 1;
        } else if (button.dataset.action === 'minus') {
          item.qty -= 1;
        }

        if (button.dataset.action === 'remove' || item.qty <= 0) {
          cart = cart.filter(function (entry) {
            return String(entry.id) !== String(id);
          });
          showToast('Товар удалён из корзины');
        }

        saveCart(cart);
        updateCartBadge();
        renderCartPage();
      });
    }

    const cartClearBtn = document.querySelector('#cart-clear');
    if (cartClearBtn) {
      cartClearBtn.addEventListener('click', function () {
        clearCart();
        showToast('Корзина очищена');
      });
    }

    const promoForm = document.querySelector('#promo-form');
    const promoInput = document.querySelector('#promo-input');
    const promoStatus = document.querySelector('#promo-status');
    const promoRemoveBtn = document.querySelector('#promo-remove');

    if (promoForm && promoInput && promoStatus) {
      promoForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const rawCode = promoInput.value.trim().toUpperCase();

        if (!rawCode) {
          promoStatus.textContent = 'Введите промокод (например: LIGHT10, NEWBIE15 или MINECRAFT).';
          promoStatus.classList.remove('promo__status--success');
          promoStatus.classList.add('promo__status--error');
          return;
        }

        if (typeof PROMO_CODES !== 'undefined' && PROMO_CODES[rawCode]) {
          savePromo(rawCode);
          renderCartPage();
          showToast('Промокод ' + rawCode + ' применён!', 'success');
        } else {
          promoStatus.textContent = 'Промокод «' + rawCode + '» не найден. Попробуйте LIGHT10.';
          promoStatus.classList.remove('promo__status--success');
          promoStatus.classList.add('promo__status--error');
        }
      });
    }

    if (promoRemoveBtn && promoInput && promoStatus) {
      promoRemoveBtn.addEventListener('click', function () {
        savePromo('');
        promoInput.value = '';
        promoStatus.textContent = 'Промокод удалён.';
        promoStatus.classList.remove('promo__status--success', 'promo__status--error');
        renderCartPage();
      });
    }
  }

  // Делегирование кликов по кнопкам «В корзину» на всех страницах
  document.addEventListener('click', function (event) {
    const button = event.target.closest('[data-cart-id]');
    if (!button || button.disabled) {
      return;
    }
    addToCart(button.dataset.cartId, button.dataset.cartName, Number(button.dataset.cartPrice));

    const originalText = button.dataset.originalText || button.textContent;
    button.dataset.originalText = originalText;
    button.textContent = 'Добавлено ✓';
    button.classList.add('button--added');
    setTimeout(function () {
      button.textContent = originalText;
      button.classList.remove('button--added');
    }, 1100);
  });

  window.LightWorldStore = {
    loadCart: loadCart,
    saveCart: saveCart,
    clearCart: clearCart,
    addToCart: addToCart,
    getCartCount: getCartCount,
    getCartSubtotal: getCartSubtotal,
    getCartSummary: getCartSummary,
    updateCartBadge: updateCartBadge,
    renderCartPage: renderCartPage,
    loadFavorites: loadFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    updateFavoritesCounters: updateFavoritesCounters,
    showToast: showToast
  };

  updateCartBadge();
  updateFavoritesCounters();
  renderCartPage();
  initCartPageEvents();
})();
