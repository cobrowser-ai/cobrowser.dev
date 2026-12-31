// Light, dark, or what the device says (the default). In the head, so that a
// choice made earlier is there before the page shows. Only a choice is kept,
// in this browser.
window.THEME = {
  get() {
    try {
      const kept = localStorage.getItem('theme');
      return kept === 'light' || kept === 'dark' ? kept : 'system';
    } catch {
      return 'system'; // storage is off
    }
  },
  /** What shows: light or dark. */
  now() {
    const choice = document.documentElement.dataset.theme;
    return choice ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  },
  apply(choice) {
    if (choice === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = choice;
    document.querySelector('meta[name=theme-color]').content = this.now() === 'dark' ? '#1f50c8' : '#2563eb';
    document.dispatchEvent(new Event('theme'));
  },
  set(choice) {
    try {
      if (choice === 'system') localStorage.removeItem('theme');
      else localStorage.setItem('theme', choice);
    } catch {} // it then lasts until the page closes
    this.apply(choice);
  },
};
window.THEME.apply(window.THEME.get());
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.THEME.apply(document.documentElement.dataset.theme ?? 'system'));
