/** Keeps the year in the footer up to date, however long ago the site was built. */
export function showYear() {
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
}
