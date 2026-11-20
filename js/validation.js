// Валидация формы заявки на страницах order.html и index.html.
// Ошибки и успешные сообщения выводятся в DOM через textContent (без alert и innerHTML).

(function () {
  const orderForm = document.querySelector('#order-form');
  if (!orderForm) {
    return;
  }

  const orderError = document.querySelector('#order-error');
  const orderSuccess = document.querySelector('#order-success');
  const isCartPage = Boolean(document.querySelector('#cart-list'));

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const NICK_REGEX = /^[A-Za-z0-9_]{3,16}$/;

  function getFieldErrorElement(field) {
    if (!field || !field.name) {
      return null;
    }
    const existing = orderForm.querySelector('[data-error-for="' + field.name + '"]');
    if (existing) {
      return existing;
    }
    const container = field.closest('.form__field') || field.closest('.form__check');
    if (!container) {
      return null;
    }
    const errorEl = document.createElement('span');
    errorEl.classList.add('form__field-error');
    errorEl.dataset.errorFor = field.name;
    errorEl.setAttribute('aria-live', 'polite');
    container.append(errorEl);
    return errorEl;
  }

  function setFieldError(field, message) {
    const errorEl = getFieldErrorElement(field);
    if (message) {
      field.classList.add('form__input--invalid');
      field.setAttribute('aria-invalid', 'true');
      if (errorEl) {
        errorEl.textContent = message;
      }
    } else {
      field.classList.remove('form__input--invalid');
      field.removeAttribute('aria-invalid');
      if (errorEl) {
        errorEl.textContent = '';
      }
    }
  }

  function validatePhone(value) {
    const cleaned = value.replace(/[\s\-()]/g, '');
    return /^(\+7|8)\d{10}$/.test(cleaned);
  }

  function validateField(field) {
    if (!field || !field.name || field.type === 'hidden') {
      return '';
    }

    const value = typeof field.value === 'string' ? field.value.trim() : '';

    switch (field.name) {
      case 'name':
        if (!value) {
          return 'Укажите ваше имя.';
        }
        if (value.length < 2) {
          return 'Имя должно содержать не менее 2 символов.';
        }
        return '';

      case 'nick':
        if (!value) {
          return 'Укажите игровой ник.';
        }
        if (!NICK_REGEX.test(value)) {
          return 'Ник: от 3 до 16 символов (латиница, цифры, _).';
        }
        return '';

      case 'email':
        if (!value) {
          return 'Укажите e-mail для подтверждения заказа.';
        }
        if (!EMAIL_REGEX.test(value)) {
          return 'Введите корректный e-mail, например steve@mail.ru.';
        }
        return '';

      case 'phone':
        if (!value) {
          return 'Укажите номер телефона.';
        }
        if (!validatePhone(value)) {
          return 'Телефон должен быть в формате +79001234567 или 89001234567.';
        }
        return '';

      case 'date':
        if (!value) {
          return 'Выберите дату активации.';
        }
        return '';

      case 'mode':
        if (!value) {
          return 'Выберите игровой режим.';
        }
        return '';

      case 'agree':
        if (!field.checked) {
          return 'Необходимо подтвердить согласие с правилами сервера.';
        }
        return '';

      default:
        return '';
    }
  }

  function renderSuccessMessage(formData, cartSummary) {
    if (!orderSuccess) {
      return;
    }

    const orderNumber = 'LW-' + Math.floor(1000 + Math.random() * 9000);
    orderSuccess.replaceChildren();

    const heading = document.createElement('strong');
    heading.classList.add('form-success__title');
    heading.textContent = 'Заявка #' + orderNumber + ' успешно подготовлена!';

    const details = document.createElement('p');
    details.classList.add('form-success__text');
    let summaryText = 'Игрок: ' + formData.nick + ' · Подтверждение отправлено на ' + formData.email + '.';
    if (isCartPage && cartSummary && cartSummary.count > 0) {
      summaryText += ' Товаров: ' + cartSummary.count + ', к оплате: ' + cartSummary.total + ' руб.';
      if (cartSummary.discountAmount > 0) {
        summaryText += ' (с учётом скидки ' + cartSummary.discountAmount + ' руб.)';
      }
    }
    details.textContent = summaryText;

    const actions = document.createElement('div');
    actions.classList.add('form-success__actions');

    const newOrderBtn = document.createElement('button');
    newOrderBtn.classList.add('button', 'button--ghost');
    newOrderBtn.type = 'button';
    newOrderBtn.textContent = 'Оформить ещё одну заявку';
    newOrderBtn.addEventListener('click', function () {
      orderSuccess.hidden = true;
      orderForm.hidden = false;
      orderForm.reset();
    });

    actions.append(newOrderBtn);
    orderSuccess.append(heading, details, actions);
    orderSuccess.hidden = false;
  }

  // Сбрасываем ошибку поля при вводе/изменении
  orderForm.addEventListener('input', function (event) {
    const field = event.target;
    if (field && field.name) {
      const errorMsg = validateField(field);
      if (!errorMsg) {
        setFieldError(field, '');
      }
    }
    if (orderError) {
      orderError.textContent = '';
    }
  });

  orderForm.addEventListener('change', function (event) {
    const field = event.target;
    if (field && field.name) {
      const errorMsg = validateField(field);
      setFieldError(field, errorMsg);
    }
    if (orderError) {
      orderError.textContent = '';
    }
  });

  orderForm.addEventListener('submit', function (event) {
    event.preventDefault();

    const fieldsToCheck = ['name', 'nick', 'email', 'phone', 'date', 'mode', 'agree'];
    let firstInvalidField = null;
    let errorCount = 0;

    fieldsToCheck.forEach(function (fieldName) {
      const field = orderForm.elements[fieldName];
      if (!field) {
        return;
      }
      const errorMessage = validateField(field);
      setFieldError(field, errorMessage);
      if (errorMessage) {
        errorCount += 1;
        if (!firstInvalidField) {
          firstInvalidField = field;
        }
      }
    });

    if (firstInvalidField) {
      if (orderError) {
        orderError.textContent = 'Найдено ошибок в форме: ' + errorCount + '. Исправьте выделенные поля и попробуйте снова.';
      }
      firstInvalidField.focus();
      return;
    }

    const cartSummary = window.LightWorldStore ? window.LightWorldStore.getCartSummary() : null;
    const formData = {
      name: orderForm.elements.name ? orderForm.elements.name.value.trim() : '',
      nick: orderForm.elements.nick ? orderForm.elements.nick.value.trim() : '',
      email: orderForm.elements.email ? orderForm.elements.email.value.trim() : '',
      phone: orderForm.elements.phone ? orderForm.elements.phone.value.trim() : ''
    };

    orderForm.hidden = true;
    if (orderError) {
      orderError.textContent = '';
    }

    renderSuccessMessage(formData, cartSummary);
    orderForm.reset();

    if (isCartPage && window.LightWorldStore) {
      window.LightWorldStore.clearCart();
      window.LightWorldStore.showToast('Заявка оформлена! Корзина очищена.', 'success');
    } else if (window.LightWorldStore) {
      window.LightWorldStore.showToast('Заявка успешно подготовлена!', 'success');
    }
  });
})();
