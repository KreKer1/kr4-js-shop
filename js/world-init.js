// Выбираем мир (тему) ДО отрисовки страницы, чтобы не было мигания.
// Подключается в <head> без defer. Порядок: ?world= в адресе → сохранённый выбор → тема системы.
(function () {
  var world = new URLSearchParams(location.search).get('world');
  if (!world) {
    try {
      world = localStorage.getItem('lightworld-world');
    } catch (e) {
      // localStorage недоступен — берём тему системы
    }
  }
  if (world !== 'overworld' && world !== 'nether') {
    world = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'nether' : 'overworld';
  }
  document.documentElement.dataset.world = world;
})();
