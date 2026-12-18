// Shows the lab in a frame of a given size, so narrow layouts can be checked in a wide window.
//   /lab-frame.html?w=375&h=812&q=theme%3Ddark%26at%3Dviews
(() => {
  const params = new URLSearchParams(window.location.search);
  const frame = document.getElementById('lab-frame');
  frame.width = String(Number(params.get('w')) || 375);
  frame.height = String(Number(params.get('h')) || 812);
  frame.src = `/lab.html?${params.get('q') ?? ''}`;
})();
