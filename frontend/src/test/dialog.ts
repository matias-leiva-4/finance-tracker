/**
 * jsdom has no modal dialogs. Enough of one for the tests: open, closed, and the focus that goes in and comes back.
 * That the focus stays inside, and that the page behind is out of reach, is checked in real browsers.
 */
export function installDialog() {
  const returnTo = new WeakMap<HTMLDialogElement, Element | null>();
  HTMLDialogElement.prototype.showModal = function () {
    returnTo.set(this, document.activeElement);
    this.setAttribute("open", "");
    this.querySelector<HTMLElement>("[autofocus], input, button")?.focus();
  };
  HTMLDialogElement.prototype.close = function () {
    if (this.hasAttribute("open")) {
      this.removeAttribute("open");
      (returnTo.get(this) as HTMLElement | null)?.focus();
      this.dispatchEvent(new Event("close"));
    }
  };
}
