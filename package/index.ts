import type { App, Component, Plugin } from "vue";
import TextClampComp from "./text-clamp.vue";

type SFCWithInstall<T> = T & Plugin;
export const withInstall = <T>(comp: T) => {
  (comp as SFCWithInstall<T>).install = function (app: App) {
    const component = comp as Component & { __name: string };
    app.component(component.__name, component);
  };
  return comp;
};

const TextClamp = withInstall(TextClampComp);
const installLegacyName = (TextClamp as typeof TextClamp & { install: (app: App) => void }).install;
Object.assign(TextClamp, { install(app: App) {
  installLegacyName(app);
  app.component("TextClamp", TextClamp);
} });

export default TextClamp;
