<template>
  <div
    ref="textClampRef"
    class="text-clamp"
    :style="{
      overflow: 'hidden',
      maxHeight: realMaxHeight,
    }"
  >
    <span ref="contentRef">
      <slot
        name="before"
        :expand="expand"
        :collapse="collapse"
        :toggle="toggle"
        :clamped="isClamped"
        :expanded="state.localExpanded"
      ></slot>
      <span ref="textRef" :aria-label="text">{{ initialText }}</span>
      <slot
        name="after"
        :expand="expand"
        :collapse="collapse"
        :toggle="toggle"
        :clamped="isClamped"
        :expanded="state.localExpanded"
      ></slot>
    </span>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref, reactive, onMounted, onBeforeUnmount, onUpdated, useSlots, watch, nextTick } from "vue";
import * as resizeDetector from "resize-detector";
import { splitGraphemes } from "unicode-segmenter/grapheme";
import type { TextClampProps, TextClampSlotState } from "./index";

// Node exposes this legacy CommonJS dependency through namespace.default;
// browser bundlers can resolve its native named ESM exports instead.
const { addListener, removeListener } = Reflect.get(resizeDetector, "default") ?? resizeDetector;

const props = withDefaults(
  defineProps<TextClampProps>(),
  {
    expanded: false,
    location: "end",
    ellipsis: "…",
    autoResize: false,
  }
);
defineSlots<{ before?: (state: TextClampSlotState) => any; after?: (state: TextClampSlotState) => any }>();
const slots = useSlots();

const emits = defineEmits<{
  (e: "clamp-change", data: boolean): void;
  (e: "update:expanded", data: boolean): void;
}>();

// Render meaningful markup on the server and keep Vue from overwriting the
// browser-measured text on unrelated render updates.
// In untyped clients an async source can briefly be null or absent even
// though the public prop contract is string. Keep the legacy empty state.
const inputText = computed(() => props.text == null ? "" : String(props.text));
const initialText = inputText.value;
const boundaries = computed(() => {
  if (!/[^ -~]/.test(inputText.value)) return undefined;
  const offsets = [0];
  for (const part of splitGraphemes(inputText.value)) offsets.push(offsets[offsets.length - 1] + part.length);
  return offsets;
});
const textLength = computed(() => boundaries.value ? boundaries.value.length - 1 : inputText.value.length);
const at = (offset: number) => boundaries.value ? boundaries.value[offset] : offset;

const textClampRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const textRef = ref<HTMLElement | null>(null);
const state = reactive({
  offset: textLength.value,
  localExpanded: !!props.expanded,
});

const realMaxHeight = computed(() => {
  if (state.localExpanded) return undefined;
  if (!props.maxHeight) return undefined;
  return typeof props?.maxHeight === "number" ? `${props?.maxHeight}px` : props?.maxHeight;
});

const applyChange = () => {
  textRef.value && (textRef.value.textContent = realText.value);
};
const update = () => {
  if (state.localExpanded) return;
  applyChange();
  if (isOverflow() || isClamped.value) {
    search();
  }
};
let observed: HTMLElement | null = null;
const cleanUp = () => {
  if (observed) removeListener(observed, onResize);
  observed = null;
};
const syncResize = () => {
  const root = props.autoResize && inputText.value ? textClampRef.value : null;
  if (root === observed) return;
  cleanUp();
  if (root) {
    addListener(root, onResize);
    observed = root;
  }
};
const init = () => {
  syncResize();
  if (state.localExpanded || !inputText.value) {
    clampAt(textLength.value);
  } else {
    state.offset = textLength.value;
    syncLayout(true);
  }
};

const isOverflow = () => {
  if (!props.maxLines && !props.maxHeight) return false;
  if (!textClampRef.value) return false;
  if (props.maxLines && getLines() > props.maxLines) return true;
  if (props.maxHeight && textClampRef.value.scrollHeight > textClampRef.value.clientHeight) return true;
  return false;
};
const getLines = () => {
  if (!contentRef.value) return 0;
  // see https://developer.mozilla.org/zh-CN/docs/Web/API/Element/getClientRects
  return Object.keys(
    Array.prototype.slice.call(contentRef.value.getClientRects()).reduce((prev, { top, bottom }) => {
      const key = `${top}/${bottom}`;
      if (!prev[key]) {
        prev[key] = true;
      }
      return prev;
    }, {})
  ).length;
};
const search = (...range: number[]) => {
  const [from = 0, to = state.offset] = range;
  if (to - from <= 3) {
    stepToFit();
    return;
  }
  const target = Math.floor((to + from) / 2);
  clampAt(target);
  if (isOverflow()) {
    search(from, target);
  } else {
    search(target, to);
  }
};
const clampAt = (offset: number) => {
  state.offset = offset;
  applyChange();
};
const stepToFit = () => {
  fill();
  clamp();
};
const fill = () => {
  while ((!isOverflow() || getLines() < 2) && state.offset < textLength.value) {
    moveEdge(1);
  }
};
const clamp = () => {
  while (isOverflow() && (getLines() > 1 || Boolean(props.maxHeight)) && state.offset > 0) {
    moveEdge(-1);
  }
};
const moveEdge = (steps: number) => {
  clampAt(state.offset + steps);
};

const isClamped = computed(() => {
  if (!inputText.value) return false;
  return state.offset !== textLength.value;
});
let clampEvent: ReturnType<typeof setTimeout> | undefined;
let lastClampState: boolean | undefined;
const scheduleClampEvent = () => {
  if (clampEvent !== undefined) clearTimeout(clampEvent);
  clampEvent = setTimeout(() => {
    clampEvent = undefined;
    if (lastClampState !== isClamped.value) {
      lastClampState = isClamped.value;
      emits("clamp-change", lastClampState);
    }
  }, 0);
};
watch(isClamped, scheduleClampEvent);
const realText = computed(() => {
  return isClamped.value ? clampedText.value : inputText.value;
});
const clampedText = computed(() => {
  const count = Math.min(state.offset, textLength.value);
  const length = textLength.value;
  if (count <= 0) return props.ellipsis;
  if (props.location === "start") {
    return props.ellipsis + inputText.value.slice(at(length - count)).trim();
  }
  if (props.location === "middle") {
    const split = Math.floor(count / 2);
    return inputText.value.slice(0, at(split)).trim() + props.ellipsis +
      (split ? inputText.value.slice(at(length - split)).trim() : "");
  }
  return inputText.value.slice(0, at(count)).trim() + props.ellipsis;
});

const expand = () => {
  state.localExpanded = true;
};
const collapse = () => {
  state.localExpanded = false;
};
const toggle = () => {
  state.localExpanded = !state.localExpanded;
};
watch(
  () => props.expanded,
  (val: boolean) => {
    state.localExpanded = val;
  }
);
watch(
  () => state.localExpanded,
  (val: boolean) => {
    if (val) {
      clampAt(textLength.value);
    } else {
      syncLayout(true);
    }
    if (props.expanded !== val) {
      emits("update:expanded", val);
    }
  },
  { flush: "post" }
);

watch(
  [() => props.maxLines, () => props.maxHeight, () => props.ellipsis, () => props.location],
  () => {
    nextTick(() => {
      if (mounted) syncLayout(true);
    });
  }
);
watch(
  [inputText, () => props.autoResize],
  () => {
    nextTick(() => {
      if (mounted) init();
    });
  }
);
function onResize() {
  syncLayout();
}

let mounted = false;
let slotObserver: MutationObserver | undefined;
let watchingSlots = false;
let reconciling = false;
let rerun = false;
let cycleSignature: string | undefined;
const hasSlots = () => !!(slots.before || slots.after);

function slotSignature() {
  const root = textClampRef.value;
  const content = contentRef.value;
  if (!root || !content) return "";
  return JSON.stringify([
    root.getBoundingClientRect().width, root.parentElement?.getBoundingClientRect().width,
    root.getBoundingClientRect().height,
    Array.from(content.childNodes, node => node === textRef.value ? null :
      node instanceof Element ? node.outerHTML : node.textContent),
  ]);
}

function syncLayout(invalidate = false) {
  if (!mounted) return;
  if (!hasSlots()) {
    update();
    return;
  }
  if (invalidate) {
    cycleSignature = undefined;
    if (reconciling) rerun = true;
  }
  if (reconciling || (cycleSignature !== undefined && cycleSignature === slotSignature())) return;
  cycleSignature = undefined;
  reconciling = true;
  void reconcileSlots();
}

async function reconcileSlots() {
  try {
    if (state.localExpanded || !inputText.value) return;
    // Scope reconciliation to actual named slots; the no-slot resize path remains
    // synchronous. If the slot alternates with clamped, retain the measured cut.
    await nextTick();
    if (!mounted || state.localExpanded || rerun) return;
    const displayedAsClamped = isClamped.value;
    update();
    if (displayedAsClamped === isClamped.value) return;
    const firstOffset = state.offset;
    await nextTick();
    if (!mounted || state.localExpanded || rerun) return;
    update();
    if (displayedAsClamped === isClamped.value) {
      if (!displayedAsClamped) clampAt(firstOffset);
      await nextTick();
      if (mounted && !rerun) cycleSignature = slotSignature();
    }
  } finally {
    reconciling = false;
    if (rerun) {
      rerun = false;
      syncLayout(true);
    }
  }
}

function syncSlotObserver() {
  const active = hasSlots();
  if (watchingSlots === active) return;
  watchingSlots = active;
  slotObserver?.disconnect();
  if (!active || typeof MutationObserver === "undefined" || !contentRef.value) return;
  slotObserver ??= new MutationObserver(records => {
    const text = textRef.value;
    if (records.some(({ target }) => !text?.contains(target))) syncLayout();
  });
  slotObserver.observe(contentRef.value, { subtree: true, childList: true, attributes: true, characterData: true });
}

function refresh() {
  if (!mounted) return;
  void nextTick(() => syncLayout(true));
}
defineExpose({ refresh });

onUpdated(() => {
  if (watchingSlots === hasSlots()) return;
  syncSlotObserver();
  syncLayout(true);
});
onBeforeUnmount(() => {
  mounted = false;
  slotObserver?.disconnect();
  cleanUp();
  if (clampEvent !== undefined) clearTimeout(clampEvent);
});
onMounted(() => {
  mounted = true;
  syncSlotObserver();
  init();
  scheduleClampEvent();
});
</script>
