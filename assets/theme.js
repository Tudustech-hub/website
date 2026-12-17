// Applies the saved (or system) Material You theme before the page paints.
(function () {
  var root = document.documentElement;
  var seeds = ['violet', 'teal', 'rose', 'amber'];
  var theme = 'light';
  var seed = 'violet';
  try {
    var savedTheme = localStorage.getItem('tudus-theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      theme = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      theme = 'dark';
    }
    var savedSeed = localStorage.getItem('tudus-seed');
    if (seeds.indexOf(savedSeed) !== -1) seed = savedSeed;
  } catch (error) {
    // Private mode or blocked storage: fall back to the system theme.
  }
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-seed', seed);
  root.classList.add('js');
})();
