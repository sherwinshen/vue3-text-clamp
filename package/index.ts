import type {
  App, Component, ComponentPublicInstance, DefineComponent, VNode, VNodeProps, AllowedComponentProps, ComponentCustomProps,
} from "vue";
import TextClampComp from "./text-clamp.vue";

export type EllipsisLocation = "start" | "middle" | "end";

export interface TextClampProps {
  text: string;
  maxHeight?: string | number;
  maxLines?: number;
  expanded?: boolean;
  location?: EllipsisLocation;
  ellipsis?: string;
  autoResize?: boolean;
}

export interface TextClampSlotState {
  expand(): void;
  collapse(): void;
  toggle(): void;
  clamped: boolean;
  expanded: boolean;
}

type PublicProps = TextClampProps & VNodeProps & AllowedComponentProps & ComponentCustomProps & {
  onClampChange?: (clamped: boolean) => void;
  "onClamp-change"?: (clamped: boolean) => void;
  "onUpdate:expanded"?: (expanded: boolean) => void;
};

// Keep generated declarations independent of compiler-specific types introduced
// in later Vue versions, since the library's runtime peer range starts at 3.2.
export type TextClampComponent = Omit<DefineComponent<TextClampProps>, never> & {
  new(): Omit<ComponentPublicInstance, "$props" | "$slots" | "$emit"> & {
    $props: PublicProps;
    $slots: { before?: (state: TextClampSlotState) => VNode[]; after?: (state: TextClampSlotState) => VNode[] };
    $emit: {
      (event: "clamp-change", clamped: boolean): void;
      (event: "update:expanded", expanded: boolean): void;
    };
    refresh(): void;
  };
};

export function withInstall<T extends Component>(component: T, name?: string, aliases: readonly string[] = []) {
  const registrationName = name ?? (component as { __name?: string }).__name ??
    (component as { name?: string }).name ?? "TextClamp";
  return Object.assign(component, {
    install(app: App) {
      app.component(registrationName, component);
      for (const alias of aliases) app.component(alias, component);
    },
  });
}

type InstallableTextClamp = TextClampComponent & { install(app: App): void };
const TextClamp: InstallableTextClamp =
  withInstall(TextClampComp, "TextClamp", ["text-clamp"]) as unknown as InstallableTextClamp;
export default TextClamp;
