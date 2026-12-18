(() => {
  const demo = window.LensDemo;
  window.LensDemoCharts.wireThemeToggle(document.getElementById('theme-toggle'));
  demo.draw('column2d', 'chart-revenue', demo.revenue(105000));
  demo.draw('bar2d', 'chart-queues', demo.queues);

  const button = document.getElementById('load-lens');
  const status = document.getElementById('load-status');
  button.addEventListener('click', () => {
    button.disabled = true;
    const script = document.createElement('script');
    script.src = '/vendor/fusionlens/0.1.0/auto.js';
    script.addEventListener('load', () => {
      status.textContent = 'Lens loaded after the charts. Both now have a toolbar.';
    });
    document.head.append(script);
  });
})();
