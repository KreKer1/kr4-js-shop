// Общая инициализация интерфейса LightWorld:
// бургер-меню, копирование IP сервера, фильтрация новостей по тегам и плавное появление блоков.

(function () {
  // 1. Бургер-меню
  const burgerButton = document.querySelector('#burger');
  const siteNav = document.querySelector('#site-nav');

  if (burgerButton && siteNav) {
    function closeMenu() {
      siteNav.classList.remove('nav--open');
      burgerButton.classList.remove('burger--open');
      burgerButton.setAttribute('aria-expanded', 'false');
      burgerButton.setAttribute('aria-label', 'Открыть меню');
    }

    burgerButton.addEventListener('click', function () {
      const isOpen = siteNav.classList.toggle('nav--open');
      burgerButton.classList.toggle('burger--open', isOpen);
      burgerButton.setAttribute('aria-expanded', String(isOpen));
      burgerButton.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    });

    siteNav.addEventListener('click', function (event) {
      if (event.target.closest('.nav__link')) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && siteNav.classList.contains('nav--open')) {
        closeMenu();
        burgerButton.focus();
      }
    });
  }

  // 2. Копирование IP сервера на главной странице
  const ipButton = document.querySelector('#ip-copy');
  if (ipButton) {
    ipButton.addEventListener('click', function () {
      const hint = ipButton.querySelector('.ip-copy__hint');
      if (!navigator.clipboard) {
        if (hint) {
          hint.textContent = 'play.lightworld.su';
        }
        return;
      }
      navigator.clipboard.writeText('play.lightworld.su').then(function () {
        if (hint) {
          hint.textContent = 'Скопировано';
        }
        if (window.LightWorldStore) {
          window.LightWorldStore.showToast('IP play.lightworld.su скопирован', 'success');
        }
      }).catch(function () {
        if (hint) {
          hint.textContent = 'Ошибка';
        }
      });
    });
  }

  // 3. Фильтрация новостей по тегам (news.html)
  const tagButtons = document.querySelectorAll('.tags__button');
  if (tagButtons.length > 0) {
    const posts = document.querySelectorAll('.post');

    tagButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        const tag = button.dataset.tag;

        tagButtons.forEach(function (item) {
          const isActive = item === button;
          item.classList.toggle('tags__button--active', isActive);
          item.setAttribute('aria-pressed', String(isActive));
        });

        posts.forEach(function (post) {
          post.hidden = tag !== 'all' && post.dataset.tag !== tag;
        });
      });
    });
  }

  // 4. Плавное появление секций при прокрутке
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (revealItems.length > 0 && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal--visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });

    revealItems.forEach(function (item) {
      item.classList.add('reveal');
      revealObserver.observe(item);
    });
  }
})();
