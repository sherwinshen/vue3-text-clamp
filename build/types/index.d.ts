import type { App, Component, ComponentPublicInstance, DefineComponent, VNode, VNodeProps, AllowedComponentProps, ComponentCustomProps } from "vue";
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
export type TextClampComponent = Omit<DefineComponent<TextClampProps>, never> & {
    new (): Omit<ComponentPublicInstance, "$props" | "$slots" | "$emit"> & {
        $props: PublicProps;
        $slots: {
            before?: (state: TextClampSlotState) => VNode[];
            after?: (state: TextClampSlotState) => VNode[];
        };
        $emit: {
            (event: "clamp-change", clamped: boolean): void;
            (event: "update:expanded", expanded: boolean): void;
        };
        refresh(): void;
    };
};
export declare function withInstall<T extends Component>(component: T, name?: string, aliases?: readonly string[]): T & {
    install(app: App): void;
};
type InstallableTextClamp = TextClampComponent & {
    install(app: App): void;
};
declare const TextClamp: InstallableTextClamp;
export default TextClamp;
