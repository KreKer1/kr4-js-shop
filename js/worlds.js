// Концепт: переключение между Верхним миром (светлая тема) и Нижним миром (тёмная тема)
// с «полётом» сквозь всю страницу и толщу земли.
const worldSwitch = document.getElementById('world-switch');
const worldLabel = document.getElementById('world-switch-label');
const motionBlur = document.getElementById('motion-blur-amount');
const WORLD_KEY = 'lightworld-world';
const root = document.documentElement;

const SHUTTER_MS = 20; // «выдержка»: сколько мс движения смазывается в один кадр
const MAX_BLUR = 60;   // потолок размытия
let travelling = false;

function applyWorld(world) {
  root.dataset.world = world;
  // На кнопке пишем, КУДА она переместит
  worldLabel.textContent = world === 'nether' ? 'В Верхний мир' : 'В Нижний мир';
}

function saveWorld(world) {
  try {
    localStorage.setItem(WORLD_KEY, world);
  } catch (error) {
    // localStorage может быть недоступен — тема просто не запомнится
  }
}

function setBlur(value) {
  motionBlur.setAttribute('stdDeviation', '0 ' + Math.min(MAX_BLUR, value).toFixed(1));
}

// Плавный разгон и торможение (easeInOutCubic)
function ease(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/* ---------- Текстуры блоков из Minecraft ----------
   Оригинальные PNG 16×16 из игры (assets/minecraft/textures/block).
   Холст рисуется в масштабе 1 пиксель = 1 тексель, а CSS растягивает его
   в 3 раза с image-rendering: pixelated — блок на экране 48×48 px. */
const BLOCK_PX = 48;
const TEXELS = 16;

const TEXTURE_NAMES = [
  'dirt', 'grass_block_side', 'gravel',
  'stone', 'andesite', 'granite', 'diorite', 'coal_ore', 'iron_ore', 'gold_ore',
  'deepslate', 'tuff', 'deepslate_iron_ore', 'deepslate_gold_ore', 'deepslate_diamond_ore', 'deepslate_redstone_ore',
  'bedrock',
  'netherrack', 'crimson_nylium_side', 'nether_quartz_ore', 'nether_gold_ore', 'ancient_debris_side', 'magma', 'lava_still',
];
const textureBase = new URL('../images/blocks/', document.currentScript.src);
const textures = {};
let texturesLoaded = false;

const texturesReady = Promise.all(TEXTURE_NAMES.map(function (name) {
  return new Promise(function (resolve) {
    const image = new Image();
    image.onload = function () {
      textures[name] = image;
      resolve();
    };
    image.onerror = resolve; // без текстуры блок станет серым, но всё продолжит работать
    image.src = new URL(name + '.png', textureBase).href;
  });
})).then(function () {
  texturesLoaded = true;
});

// Детерминированный генератор случайных чисел — шахта всегда одинаковая
function createRandom(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Граница слоя по колонкам: «случайное блуждание» — соседние колонки
// отличаются максимум на блок, поэтому граница ступенчатая, как в игре
function wavyBorder(cols, base, spread, random) {
  const border = [];
  let offset = 0;
  for (let x = 0; x < cols; x++) {
    offset += Math.floor(random() * 3) - 1; // -1, 0 или +1 блок
    offset = Math.max(-spread, Math.min(spread, offset));
    border.push(base + offset);
  }
  return border;
}

// Как в игре: у земли, адского камня и бедрока текстура случайно повёрнута,
// поэтому одинаковые блоки рядом не складываются в заметный узор
const ROTATED = { dirt: true, netherrack: true, bedrock: true };

// Рисует один блок. darkness: 1 — как есть, 0 — полная темнота
function drawBlock(context, name, bx, by, random, darkness) {
  const x = bx * TEXELS;
  const y = by * TEXELS;
  const texture = textures[name];
  if (!texture) {
    context.fillStyle = '#555';
    context.fillRect(x, y, TEXELS, TEXELS);
  } else if (ROTATED[name]) {
    context.save();
    context.translate(x + TEXELS / 2, y + TEXELS / 2);
    context.rotate(Math.floor(random() * 4) * Math.PI / 2);
    context.drawImage(texture, 0, 0, TEXELS, TEXELS, -TEXELS / 2, -TEXELS / 2, TEXELS, TEXELS);
    context.restore();
  } else {
    // у лавы и магмы в файле лента кадров анимации — берём первый кадр
    context.drawImage(texture, 0, 0, TEXELS, TEXELS, x, y, TEXELS, TEXELS);
  }
  if (darkness < 1) {
    context.fillStyle = 'rgba(0, 0, 0, ' + (1 - darkness).toFixed(3) + ')';
    context.fillRect(x, y, TEXELS, TEXELS);
  }
}

function createGroundCanvas(className, cols, rows) {
  const canvas = document.createElement('canvas');
  canvas.className = className;
  canvas.width = cols * TEXELS;
  canvas.height = rows * TEXELS;
  canvas.style.width = cols * BLOCK_PX + 'px';
  canvas.style.height = rows * BLOCK_PX + 'px';
  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  return { canvas: canvas, context: context };
}

// Руда выпадает с заданными шансами, иначе остаётся основной блок
function pickOre(random, base, ores) {
  for (let i = 0; i < ores.length; i++) {
    if (random() < ores[i][1]) {
      return ores[i][0];
    }
  }
  return base;
}

// «Пятна» породы (андезит, гранит, туф…): гладкий шум из двух синусов
function blob(x, y, phase) {
  return Math.sin(x * 0.45 + y * 0.31 + phase) + Math.sin(x * 0.21 - y * 0.57 + phase * 2.3);
}

/* ---------- Шахта: разрез земли ---------- */
function createShaft(height, width) {
  const cols = Math.ceil(width / BLOCK_PX);
  const rows = Math.ceil(height / BLOCK_PX);
  const random = createRandom(2026);

  // границы слоёв (в блоках от верха шахты). Трава уже есть в футере,
  // поэтому шахта начинается сразу с земли — продолжение футера.
  const stoneTop = wavyBorder(cols, Math.round(rows * 0.08), 2, random);
  const deepTop = wavyBorder(cols, Math.round(rows * 0.42), 3, random);
  const bedrockTop = wavyBorder(cols, Math.round(rows * 0.62), 2, random);
  const netherTop = wavyBorder(cols, Math.round(rows * 0.7), 2, random);

  const ground = createGroundCanvas('world-shaft__canvas', cols, rows);
  const fadeStart = rows * 0.86;

  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      let block;
      if (y < stoneTop[x]) {
        block = random() < 0.05 ? 'gravel' : 'dirt';
      } else if (y < deepTop[x]) {
        if (blob(x, y, 1) > 1.45) {
          block = 'andesite';
        } else if (blob(x, y, 4) > 1.55) {
          block = 'granite';
        } else if (blob(x, y, 7) > 1.6) {
          block = 'diorite';
        } else {
          block = pickOre(random, 'stone', [['coal_ore', 0.06], ['iron_ore', 0.04], ['gold_ore', y > rows * 0.25 ? 0.015 : 0]]);
        }
      } else if (y < bedrockTop[x]) {
        if (y >= bedrockTop[x] - 2 && random() < 0.3) {
          block = 'bedrock'; // в переходной зоне сланец перемешан с бедроком
        } else if (blob(x, y, 2) > 1.5) {
          block = 'tuff';
        } else {
          block = pickOre(random, 'deepslate', [['deepslate_diamond_ore', 0.02], ['deepslate_redstone_ore', 0.035], ['deepslate_gold_ore', 0.012], ['deepslate_iron_ore', 0.02]]);
        }
      } else if (y < netherTop[x]) {
        block = random() < 0.85 ? 'bedrock' : 'deepslate';
      } else if (y < netherTop[x] + 2 && random() < 0.35) {
        block = 'bedrock';
      } else {
        block = pickOre(random, 'netherrack', [['nether_quartz_ore', 0.045], ['nether_gold_ore', 0.025], ['ancient_debris_side', 0.004]]);
        // лавовые карманы, по краям — магма
        if (y > rows * 0.76 && y < rows * 0.9) {
          const pocket = Math.sin(x * 0.9 + y * 0.35) + Math.sin(x * 0.37 - y * 0.8);
          if (pocket > 1.25) {
            block = 'lava_still';
          } else if (pocket > 1.0 && random() < 0.5) {
            block = 'magma';
          }
        }
      }

      // внизу всё уходит во мрак Нижнего мира; лава светится и в темноте
      let darkness = y > fadeStart ? Math.max(0.15, 1 - (y - fadeStart) / (rows - fadeStart)) : 1;
      if (block === 'lava_still' || block === 'magma') {
        darkness = Math.max(0.6, darkness);
      }
      drawBlock(ground.context, block, x, y, random, darkness);
    }
  }

  const shaft = document.createElement('div');
  shaft.className = 'world-shaft';
  shaft.setAttribute('aria-hidden', 'true');
  shaft.style.setProperty('--shaft-height', rows * BLOCK_PX + 'px');
  shaft.appendChild(ground.canvas);

  // отметки глубины (как координата Y на экране F3) — по средней глубине слоёв
  function averageRow(border) {
    return border.reduce(function (sum, value) { return sum + value; }, 0) / border.length;
  }
  const marks = [
    [averageRow(stoneTop) + 3, 'Y 0 · камень'],
    [averageRow(deepTop) + 3, 'Y −64 · глубинный сланец'],
    [averageRow(bedrockTop) + 2, 'Бедрок'],
    [averageRow(netherTop) + 4, 'Y −∞ · Нижний мир'],
  ];
  marks.forEach(function (mark) {
    const label = document.createElement('p');
    label.className = 'world-shaft__mark';
    label.style.top = mark[0] * BLOCK_PX + 'px';
    label.textContent = mark[1];
    shaft.appendChild(label);
  });
  return shaft;
}

/* ---------- Футер — поверхность земли ----------
   Сверху неровный ряд травы (в Нижнем мире — багровый нилий), ниже земля
   или адский камень. Намёк, что под страницей что-то есть, — туда и уходит спуск. */
const FOOTER_ROWS = 4;

function drawFooterGround(context, world, cols) {
  const random = createRandom(world === 'nether' ? 666 : 64);
  const surface = wavyBorder(cols, 1, 1, random); // поверхность на 0–2 блоке
  const top = world === 'nether' ? 'crimson_nylium_side' : 'grass_block_side';
  const below = world === 'nether' ? 'netherrack' : 'dirt';
  for (let x = 0; x < cols; x++) {
    for (let y = surface[x]; y < FOOTER_ROWS; y++) { // выше поверхности — воздух, виден фон страницы
      drawBlock(context, y === surface[x] ? top : below, x, y, random, 1);
    }
  }
}

function decorateFooter() {
  const footer = document.querySelector('.footer');
  if (!footer) {
    return;
  }
  const cols = Math.ceil(Math.max(window.screen.width, 1920) / BLOCK_PX); // с запасом под широкие экраны
  footer.classList.add('footer--ground');
  ['overworld', 'nether'].forEach(function (world) {
    const ground = createGroundCanvas('footer__ground world-only world-only--' + world, cols, FOOTER_ROWS);
    ground.canvas.setAttribute('aria-hidden', 'true');
    footer.prepend(ground.canvas);
    texturesReady.then(function () {
      drawFooterGround(ground.context, world, cols);
    });
  });
}

decorateFooter();

// Блокируем колесо/тач/клавиши, пока летим, чтобы пользователь не «перетянул» прокрутку
function blockInput(event) {
  event.preventDefault();
}

function lockInput(lock) {
  const method = lock ? 'addEventListener' : 'removeEventListener';
  ['wheel', 'touchmove', 'keydown'].forEach(function (type) {
    window[method](type, blockInput, { passive: false });
  });
}

function simpleSwitch(next) {
  root.classList.add('world-changing');
  applyWorld(next);
  setTimeout(function () {
    root.classList.remove('world-changing');
  }, 400);
}

function documentTop(element) {
  return element.getBoundingClientRect().top + window.scrollY;
}

/* Полёт — от начала до конца настоящая прокрутка, без снимков экрана.
   Верхний мир: [страница][шахта]   Нижний мир: [шахта][страница]
   Вниз:  листаем страницу → входим в шахту → пока на экране только шахта,
          меняем тему и переносим шахту НАД страницей, сдвигая прокрутку так,
          что картинка не меняется → летим дальше, снизу выезжает Нижний мир.
   Вверх: то же зеркально — из шахты выходим к футеру-земле Верхнего мира
          и пролетаем всю страницу до шапки.
   Каждый кадр: позиция по кривой → скорость → размытие ровно по скорости. */
function travel(next) {
  const down = next === 'nether';
  const vh = window.innerHeight;
  const pageHeight = root.scrollHeight; // высота страницы без шахты (от темы не зависит)
  // высота шахты — целое число блоков
  const shaftHeight = Math.ceil(Math.max(2200, vh * 3.4) / BLOCK_PX) * BLOCK_PX;
  const shaft = createShaft(shaftHeight, root.clientWidth);

  travelling = true;
  lockInput(true);
  root.classList.add('world-travel', 'world-blur');

  let startScroll;
  if (down) {
    document.body.append(shaft);
    startScroll = window.scrollY;
  } else {
    // шахта над страницей: сразу сдвигаем прокрутку, чтобы картинка не прыгнула
    const before = window.scrollY;
    document.body.prepend(shaft);
    window.scrollTo(0, before + shaftHeight);
    startScroll = window.scrollY;
  }
  const shaftTop = documentTop(shaft);

  // Финиш в координатах ДО переноса шахты:
  //   вниз  — верх страницы, которая окажется сразу под шахтой;
  //   вверх — верх страницы над шахтой: после переноса шахта уедет вниз на pageHeight.
  const endScroll = down ? shaftTop + shaftHeight : shaftTop - pageHeight;
  const total = Math.abs(endScroll - startScroll);
  const duration = Math.min(1600, 600 + total * 0.08); // обычно ~1.1–1.2 с на весь путь
  const sign = down ? 1 : -1;

  let startTime = null;
  let lastPos = 0;
  let lastNow = null;
  let offset = 0;       // на сколько сдвинулась прокрутка после переноса шахты
  let swapped = false;

  // Тема меняется, только когда экран целиком внутри шахты: шахта нарисована
  // на холсте и от темы не зависит, поэтому подмену не видно
  function swapWorlds(scroll) {
    applyWorld(next);
    if (down) {
      document.body.prepend(shaft);
    } else {
      document.body.append(shaft);
    }
    offset = documentTop(shaft) - shaftTop;
    swapped = true;
    return scroll + offset;
  }

  function finish() {
    shaft.remove();
    window.scrollTo(0, 0); // до снятия класса, иначе сработает scroll-behavior: smooth
    setBlur(0);
    root.classList.remove('world-travel', 'world-blur');
    lockInput(false);
    travelling = false;
  }

  function frame(now) {
    if (startTime === null) {
      startTime = now;
    }
    const t = Math.min(1, (now - startTime) / duration);
    const pos = total * ease(t); // сколько пикселей пути уже пройдено

    // размытие — из реальной скорости за этот кадр
    if (lastNow !== null && now > lastNow) {
      setBlur(Math.abs(pos - lastPos) / (now - lastNow) * SHUTTER_MS * 0.4);
    }
    lastPos = pos;
    lastNow = now;

    let scroll = startScroll + sign * pos;
    if (!swapped && scroll >= shaftTop && scroll + vh <= shaftTop + shaftHeight) {
      scroll = swapWorlds(scroll);
    } else {
      scroll += offset;
    }
    window.scrollTo(0, scroll);

    if (t >= 1) {
      if (!swapped) {
        applyWorld(next); // на всякий случай: кадры прошли мимо шахты (очень низкий FPS)
      }
      finish();
      return;
    }
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

if (worldSwitch) {
  applyWorld(root.dataset.world);

  worldSwitch.addEventListener('click', function () {
    if (travelling) {
      return;
    }
    const next = root.dataset.world === 'nether' ? 'overworld' : 'nether';
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    saveWorld(next);

    if (reduceMotion) {
      simpleSwitch(next);
    } else if (texturesLoaded) {
      travel(next);
    } else {
      travelling = true;
      texturesReady.then(function () {
        travelling = false;
        travel(next);
      });
    }
  });
}
