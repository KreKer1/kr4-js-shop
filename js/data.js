// Каталог товаров лавки LightWorld (10 товаров с единой структурой)
// У каждого товара: id, slug, title, category, price (число), oldPrice,
// isAvailable, badge, rating, icon, shortDescription, description, features, productUrl.

const CATEGORY_LABELS = {
  all: 'Все товары',
  pass: 'Проходки',
  kit: 'Наборы',
  currency: 'Люмены',
  cosmetic: 'Косметика'
};

const PROMO_CODES = {
  LIGHT10: { percent: 10, label: 'Скидка 10% по промокоду LIGHT10' },
  NEWBIE15: { percent: 15, label: 'Скидка 15% для новичков (NEWBIE15)' },
  MINECRAFT: { percent: 20, label: 'Скидка 20% по промокоду MINECRAFT' }
};

const products = [
  {
    id: 1,
    slug: 'pass-forever',
    title: 'Проходка «Навсегда»',
    category: 'pass',
    price: 399,
    oldPrice: null,
    isAvailable: true,
    badge: 'Хит',
    rating: 4.9,
    icon: 'images/icons/trial-key.png',
    shortDescription: 'Доступ ко всем режимам без срока действия.',
    description: 'Открывает все режимы сервера навсегда: выживание, анархию, мини-игры и креатив, когда они выйдут.',
    features: [
      'Действует на всех будущих режимах',
      'Не даёт предметов и игрового преимущества',
      'Привязывается к игровому нику навсегда'
    ],
    productUrl: null
  },
  {
    id: 2,
    slug: 'pass-season',
    title: 'Проходка «Сезон»',
    category: 'pass',
    price: 149,
    oldPrice: null,
    isAvailable: true,
    badge: null,
    rating: 4.7,
    icon: 'images/icons/ender-pearl.png',
    shortDescription: 'Доступ ко всем режимам до конца текущего сезона.',
    description: 'Удобный способ попробовать все режимы до конца сезона. Сезон длится около трёх месяцев.',
    features: [
      'Доступ на весь текущий сезон',
      'Можно продлить в любой момент',
      'Мгновенная активация после входа'
    ],
    productUrl: null
  },
  {
    id: 3,
    slug: 'kit-novice',
    title: 'Набор «Новичок»',
    category: 'kit',
    price: 640,
    oldPrice: 1360,
    isAvailable: true,
    badge: '-53%',
    rating: 4.9,
    icon: 'images/icons/bundle.png',
    shortDescription: 'Инструменты, еда и кровать для первого дня.',
    description: 'Всё, чтобы спокойно пережить первую ночь. Те же предметы можно добыть в игре, набор просто экономит время.',
    features: [
      'Железные кирка, топор и лопата',
      '16 жареных стейков',
      'Кровать и 32 факела'
    ],
    productUrl: 'product.html'
  },
  {
    id: 4,
    slug: 'kit-builder',
    title: 'Набор «Строитель»',
    category: 'kit',
    price: 990,
    oldPrice: null,
    isAvailable: true,
    badge: 'Новое',
    rating: 4.8,
    icon: 'images/icons/brick.png',
    shortDescription: 'Блоки и декор для первого уютного дома.',
    description: 'Стартовый запас строительных блоков для первого дома: камень, доски, стекло и декор.',
    features: [
      '128 блоков камня и 128 дубовых досок',
      '32 блока стекла',
      'Двери, люки и фонари для освещения'
    ],
    productUrl: null
  },
  {
    id: 5,
    slug: 'kit-explorer',
    title: 'Набор «Исследователь»',
    category: 'kit',
    price: 790,
    oldPrice: 950,
    isAvailable: true,
    badge: 'Выбор',
    rating: 4.8,
    icon: 'images/icons/diamond-pickaxe.png',
    shortDescription: 'Снаряжение для походов в пещеры и дальние биомы.',
    description: 'Удобный комплект для тех, кто любит путешествовать по миру: карта, компас, факелы и крепкие инструменты.',
    features: [
      'Алмазная кирка без чар',
      'Компас, подзорная труба и лодка',
      '64 факела и запас еды в дорогу'
    ],
    productUrl: null
  },
  {
    id: 6,
    slug: 'lumens-300',
    title: 'Люмены «Мешочек» (300)',
    category: 'currency',
    price: 279,
    oldPrice: null,
    isAvailable: true,
    badge: null,
    rating: 4.6,
    icon: 'images/icons/glowstone-dust.png',
    shortDescription: '300 люменов для покупки косметики прямо в игре.',
    description: 'Внутриигровая валюта для витрины косметики на спавне: шляпы, частицы, эмоции и титулы.',
    features: [
      '300 люменов зачисляются мгновенно',
      'Тратятся только на косметику',
      'Не сгорают при смене сезона'
    ],
    productUrl: null
  },
  {
    id: 7,
    slug: 'lumens-550',
    title: 'Люмены «Сундук» (550)',
    category: 'currency',
    price: 499,
    oldPrice: 550,
    isAvailable: true,
    badge: '+10%',
    rating: 4.9,
    icon: 'images/icons/emerald.png',
    shortDescription: '550 люменов с бонусом +10% к базовому пакету.',
    description: 'Выгодный пакет внутриигровой валюты для косметических коллекций и сезонных украшений.',
    features: [
      '500 основных + 50 бонусных люменов',
      'Действуют на всех режимах сервера',
      'Не сгорают при смене сезона'
    ],
    productUrl: null
  },
  {
    id: 8,
    slug: 'particles-stardust',
    title: 'Частицы «Звёздная пыль»',
    category: 'cosmetic',
    price: 249,
    oldPrice: null,
    isAvailable: true,
    badge: null,
    rating: 4.7,
    icon: 'images/icons/firework-star.png',
    shortDescription: 'Мерцающий след из звёздочек за персонажем.',
    description: 'Мерцающий след из звёздочек за персонажем при ходьбе, беге и полёте на элитрах.',
    features: [
      'Виден всем игрокам рядом',
      'Включается и выключается командой /particles',
      'Только косметика, без игровых бонусов'
    ],
    productUrl: null
  },
  {
    id: 9,
    slug: 'feather-lightworld',
    title: 'Перо LightWorld',
    category: 'cosmetic',
    price: 199,
    oldPrice: null,
    isAvailable: true,
    badge: null,
    rating: 4.6,
    icon: 'images/icons/feather.png',
    shortDescription: 'Украшение на шляпу в бирюзовых цветах сервера.',
    description: 'Пиксельное перо на шляпе персонажа в фирменных бирюзовых оттенках LightWorld.',
    features: [
      'Отображается поверх любого скина',
      'Снимается в меню косметики',
      'Только украшение, без бонусов'
    ],
    productUrl: null
  },
  {
    id: 10,
    slug: 'cape-sunset',
    title: 'Плащ «Закат»',
    category: 'cosmetic',
    price: 299,
    oldPrice: null,
    isAvailable: false,
    badge: 'Лимит',
    rating: 5.0,
    icon: 'images/icons/elytra.png',
    shortDescription: 'Сезонный плащ с тёплым градиентом и золотой каймой.',
    description: 'Лимитированный косметический плащ прошлого ивента. Вернётся в лавку в следующем сезоне.',
    features: [
      'Виден, когда элитры сняты',
      'Временно нет в наличии до нового сезона',
      'Можно добавить в избранное, чтобы не потерять'
    ],
    productUrl: null
  }
];
