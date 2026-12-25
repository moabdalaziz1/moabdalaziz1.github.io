/** The next page comes out of this drawer: the picture of this one zooms in there (see `into-drawer` in app.css). */
export function enterDrawer(drawer: Element) {
  const { left, top, width, height } = drawer.getBoundingClientRect();
  const { style } = document.documentElement;
  style.setProperty('--into-x', `${left + width / 2}px`);
  style.setProperty('--into-y', `${top + height / 2}px`);
}
