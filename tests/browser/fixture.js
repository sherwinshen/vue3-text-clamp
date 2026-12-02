import { createApp, h, nextTick, reactive, ref, resolveComponent } from 'vue';
import Stock from '@stock';
import Patched from '@patched';
const C = new URLSearchParams(location.search).has('stock') ? Stock : Patched;
const delayed = () => new Promise(r=>setTimeout(r,60));
window.mount = async (props, opts={}) => {
  const Native = window.ResizeObserver, observed = new Set();
  window.ResizeObserver=class extends Native {
    observe(el, ...args){observed.add(el);return super.observe(el,...args);}
    unobserve(el){observed.delete(el);return super.unobserve(el);}
    disconnect(){observed.clear();return super.disconnect();}
  };
  const events = [], expandedEvents = [];
  const data=reactive(props);
  const component = ref();
  const slot = reactive({width:0});
  const app=createApp({render(){
    return h(opts.global ? resolveComponent(opts.global) : C, {ref:component,...data,
      onClampChange: v=>events.push(v), 'onUpdate:expanded':v=>expandedEvents.push(v)},
      opts.slotMode ? { before: ({ clamped }) =>
        (opts.slotMode === 'cycle' ? !clamped : slot.width > 0)
          ? h('span', {id:'slot',style:{display:'inline-block',width:(opts.slotMode === 'cycle' ? 95 : slot.width)+'px',height:'16px'}})
          : null,
      } : opts.after ? {after:()=>h('span',{id:'slot'},'!')} : undefined);
  }});
  if(opts.global) app.use(C);
  app.mount('#app');
  const snapshot = () => {
    const el=document.querySelector('.text-clamp'),t=[...el?.querySelectorAll(':scope > span > span:not(#slot)') ?? []][0];
    return {text:t?.textContent,aria:t?.getAttribute('aria-label'),scroll:el?.scrollHeight,height:el?.offsetHeight,clientHeight:el?.clientHeight,observed:observed.size,events:[...events],expandedEvents:[...expandedEvents],slot:el?.querySelector('#slot')?.textContent};
  };
  window.getWindowState = snapshot;
  window.patch = async (props) => { Object.assign(data, props); await nextTick(); await delayed(); return snapshot(); };
  window.refresh = async () => { component.value?.refresh(); await nextTick(); await delayed(); return snapshot(); };
  window.changeSlot = async (width, more = {}) => { slot.width = width; Object.assign(data, more); await nextTick(); await delayed(); return snapshot(); };
  window.unmount = async () => { app.unmount(); await delayed(); return snapshot(); };
  await nextTick(); await delayed(); return snapshot();
};
