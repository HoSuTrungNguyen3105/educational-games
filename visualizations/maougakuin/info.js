/* Điều hướng mobile + tìm kiếm/lọc dùng chung cho 3 trang thông tin.
   Mỗi thẻ/hàng cần lọc mang data-group và data-search; bộ lọc dùng data-filter. */
(function () {
  var menuBtn = document.getElementById('menuBtn');
  var gnav = document.getElementById('gnav');
  if (menuBtn && gnav) {
    menuBtn.addEventListener('click', function () {
      var open = gnav.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', open);
    });
    gnav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { gnav.classList.remove('open'); });
    });
  }

  document.querySelectorAll('[data-filter-root]').forEach(function (root) {
    var search = root.querySelector('[data-search-input]');
    var buttons = root.querySelectorAll('[data-filter]');
    var items = root.querySelectorAll('[data-group]');
    var count = root.querySelector('[data-count]');
    var empty = root.querySelector('[data-empty]');
    var noun = root.getAttribute('data-noun') || 'mục';
    var active = 'all';

    function apply() {
      var q = search ? search.value.trim().toLowerCase() : '';
      var shown = 0;
      items.forEach(function (el) {
        var okGroup = active === 'all' || el.getAttribute('data-group') === active;
        var hay = (el.getAttribute('data-search') || el.textContent).toLowerCase();
        var ok = okGroup && (!q || hay.indexOf(q) !== -1);
        el.hidden = !ok;
        if (ok) shown += 1;
      });
      if (count) count.textContent = 'Hiển thị ' + shown + ' / ' + items.length + ' ' + noun + '.';
      if (empty) empty.hidden = shown > 0;
    }

    buttons.forEach(function (b) {
      b.addEventListener('click', function () {
        buttons.forEach(function (x) { x.classList.toggle('on', x === b); });
        active = b.getAttribute('data-filter');
        apply();
      });
    });
    if (search) search.addEventListener('input', apply);
    apply();
  });
  document.querySelectorAll('[data-spell-root]').forEach(function (root) {
    var search = root.querySelector('[data-spell-search]');
    var cards = root.querySelectorAll('.spell-card');
    var count = root.querySelector('[data-spell-count]');
    var empty = root.querySelector('[data-spell-empty]');
    function fold(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
    function applySpell() {
      var q = fold(search ? search.value.trim() : '');
      var shown = 0;
      cards.forEach(function (el) {
        var hay = fold((el.getAttribute('data-search') || '') + ' ' + el.textContent);
        var ok = !q || hay.indexOf(q) !== -1;
        el.hidden = !ok;
        if (ok) shown += 1;
      });
      root.querySelectorAll('.spell-grid').forEach(function (grid) {
        var any = grid.querySelector('.spell-card:not([hidden])');
        grid.hidden = !any;
        var head = grid.previousElementSibling;
        if (head && head.classList.contains('vol-h')) head.hidden = !any;
      });
      if (count) count.textContent = 'Hiển thị ' + shown + ' / ' + cards.length + ' ' + (root.getAttribute('data-spell-noun') || 'phép') + '.';
      if (empty) empty.hidden = shown > 0;
    }
    if (search) search.addEventListener('input', applySpell);
    applySpell();
  });
})();
