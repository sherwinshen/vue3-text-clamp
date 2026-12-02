declare module "resize-detector" {
  export function addListener(el: HTMLElement, callback: () => void): void;
  export function removeListener(el: HTMLElement, callback: () => void): void;
}
