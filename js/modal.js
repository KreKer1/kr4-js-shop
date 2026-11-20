// Модальные окна проекта: быстрый просмотр товара (#quick-view)
// и модальная форма быстрого заказа (#order-modal).
// Все данные вставляются безопасно через createElement и textContent (без innerHTML).

(function () {
  const quickView = document.querySelector('#quick-view');
  const quickIcon = document.querySelector('#quick-view-icon');
  const quickTitle = document.querySelector('#quick-view-title');
  const quickMeta = document.querySelector('#quick-view-meta');
  const quickPrice = document.querySelector('#quick-view-price');
  const quickContent = document.querySelector('#quick-view-content');
  const quickCart = document.querySelector('#quick-view-cart');
  const quickFav = document.querySelector('#quick-view-fav');
  const quickClose = document.querySelector('#quick-view-close');

  function updateQuickViewFavoriteButton(productId) {
    if (!quickFav || !window.LightWorldStore) {
      return;
    }
    const fav = window.LightWorldStore.isFavorite(productId);
    quickFav.classList.toggle('button--fav-active', fav);
    quickFav.setAttribute('aria-pressed', String(fav));
    quickFav.textContent = fav ? '★ В избранном' : '☆ В избранное';
  }

  function openQuickView(product) {
    if (!quickView || !product) {
      return;
    }

    if (quickIcon) {
      quickIcon.src = product.icon;
      quickIcon.alt = product.title;
    }
    if (quickTitle) {
      quickTitle.textContent = product.title;
    }
    if (quickMeta) {
      quickMeta.replaceChildren();
      const catLabel = (typeof CATEGORY_LABELS !== 'undefined' && CATEGORY_LABELS[product.category])
        ? CATEGORY_LABELS[product.category]
        : product.category;

      const catBadge = document.createElement('span');
      catBadge.classList.add('quick-view__tag');
      catBadge.textContent = catLabel;

      const ratingBadge = document.createElement('span');
      ratingBadge.classList.add('quick-view__tag');
      ratingBadge.textContent = '★ ' + product.rating.toFixed(1);

      const statusBadge = document.createElement('span');
      statusBadge.classList.add('quick-view__tag');
      statusBadge.classList.add(product.isAvailable ? 'quick-view__tag--available' : 'quick-view__tag--unavailable');
      statusBadge.textContent = product.isAvailable ? 'В наличии' : 'Нет в наличии';

      quickMeta.append(catBadge, ratingBadge, statusBadge);
    }

    if (quickPrice) {
      quickPrice.replaceChildren();
      const currentPrice = document.createElement('span');
      currentPrice.textContent = product.price + ' руб.';
      quickPrice.append(currentPrice);

      if (product.oldPrice) {
        const oldPrice = document.createElement('s');
        oldPrice.classList.add('product-card__old');
        oldPrice.textContent = ' ' + product.oldPrice + ' руб.';
        quickPrice.append(oldPrice);
      }
    }

    if (quickContent) {
      quickContent.replaceChildren();

      const desc = document.createElement('p');
      desc.classList.add('details__text');
      desc.textContent = product.description;
      quickContent.append(desc);

      if (Array.isArray(product.features) && product.features.length > 0) {
        const list = document.createElement('ul');
        list.classList.add('details__list');

        product.features.forEach(function (featureText) {
          const item = document.createElement('li');
          item.classList.add('details__item');
          item.textContent = featureText;
          list.append(item);
        });

        quickContent.append(list);
      }

      if (product.productUrl) {
        const link = document.createElement('a');
        link.classList.add('details__link');
        link.href = product.productUrl;
        link.textContent = 'Открыть подробную страницу товара →';
        quickContent.append(link);
      }
    }

    if (quickCart) {
      quickCart.dataset.cartId = product.slug;
      quickCart.dataset.cartName = product.title;
      quickCart.dataset.cartPrice = String(product.price);
      quickCart.disabled = !product.isAvailable;
      quickCart.textContent = product.isAvailable ? 'В корзину' : 'Нет в наличии';
      quickCart.dataset.originalText = quickCart.textContent;
    }

    if (quickFav) {
      quickFav.dataset.productId = String(product.id);
      updateQuickViewFavoriteButton(product.id);
    }

    quickView.showModal();
  }

  if (quickView) {
    if (quickClose) {
      quickClose.addEventListener('click', function () {
        quickView.close();
      });
    }

    if (quickFav) {
      quickFav.addEventListener('click', function () {
        const productId = Number(quickFav.dataset.productId);
        if (!productId || !window.LightWorldStore) {
          return;
        }
        const added = window.LightWorldStore.toggleFavorite(productId);
        updateQuickViewFavoriteButton(productId);
        window.LightWorldStore.showToast(added ? 'Добавлено в избранное' : 'Удалено из избранного');
        document.dispatchEvent(new CustomEvent('favorites:changed'));
      });
    }

    quickView.addEventListener('click', function (event) {
      if (event.target === quickView) {
        quickView.close();
      }
    });
  }

  // Модальное окно быстрого заказа на главной странице (index.html)
  const orderModal = document.querySelector('#order-modal');
  const orderForm = document.querySelector('#order-form');
  const orderProductInput = document.querySelector('#order-product');
  const orderProductName = document.querySelector('#order-product-name');
  const orderError = document.querySelector('#order-error');
  const orderSuccess = document.querySelector('#order-success');
  const orderButtons = document.querySelectorAll('[data-product]');
  const closeButtons = [
    document.querySelector('#order-close'),
    document.querySelector('#order-cancel')
  ].filter(Boolean);

  if (orderModal && orderForm) {
    function openOrderModal(productName) {
      orderForm.reset();
      orderForm.hidden = false;
      if (orderSuccess) {
        orderSuccess.hidden = true;
      }
      if (orderError) {
        orderError.textContent = '';
      }
      orderForm.querySelectorAll('.form__input--invalid').forEach(function (field) {
        field.classList.remove('form__input--invalid');
      });
      orderForm.querySelectorAll('.form__field-error').forEach(function (el) {
        el.textContent = '';
      });
      if (orderProductInput) {
        orderProductInput.value = productName;
      }
      if (orderProductName) {
        orderProductName.textContent = productName;
      }
      orderModal.showModal();
    }

    function closeOrderModal() {
      orderModal.close();
    }

    orderButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        openOrderModal(button.dataset.product || 'Товар');
      });
    });

    closeButtons.forEach(function (button) {
      button.addEventListener('click', closeOrderModal);
    });

    orderModal.addEventListener('click', function (event) {
      if (event.target === orderModal) {
        closeOrderModal();
      }
    });
  }

  window.LightWorldModal = {
    openQuickView: openQuickView
  };
})();
