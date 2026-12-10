<script setup lang="ts">
// The top bar: a small solved cube as a decorative logo (so the solved state is always quietly on screen), the Tadaroll
// title, the two thin blue lines that open the menu and turn into its ✕, and the menu, which covers everything under the
// title (spec 02-menu-button-and-menu.md in milestone 3). The app owns whether it is open; the bar reports the press, the
// new Hints setting and the close. Turning Hints on closes the menu after a moment, so the board shows. The menu is not a
// <dialog>: its ✕ is the bar's own button, which a modal would make inert, so the app makes the stage inert instead and
// focus is moved here by hand.
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import RollCube from './RollCube.vue'
import { SOLVED } from '../roll/model'
import { CLOSE_MENU, HINTS, HINTS_NOTE, MENU, MENU_LINES, TITLE } from '../text'

const props = defineProps<{ open: boolean; hints: boolean }>()
const emit = defineEmits<{ menu: []; close: []; hints: [on: boolean] }>()

const button = ref<HTMLButtonElement>()
const switchrow = ref<HTMLButtonElement>()
const nameId = useId()
const noteId = useId()

// long enough to see the switch move, then the menu steps aside
let timer: ReturnType<typeof setTimeout> | undefined
const stop = () => { clearTimeout(timer); timer = undefined }

function toggle() {
  stop()
  const on = !props.hints
  emit('hints', on)
  if (on) timer = setTimeout(() => { timer = undefined; emit('close') }, 260)
}

// the focus goes into the menu, and back to its button however it closed; a pending close dies with it
watch(() => props.open, open => {
  if (open) switchrow.value?.focus()
  else { stop(); button.value?.focus() }
}, { flush: 'post' })

onBeforeUnmount(stop)
</script>

<template>
  <header class="nav">
    <RollCube :way="SOLVED" class="logo" aria-hidden="true" />
    <h1>{{ TITLE }}</h1>
    <button ref="button" type="button" class="iconbtn burger" :aria-label="open ? CLOSE_MENU : MENU"
      :aria-expanded="open" @click="emit('menu')"><span></span><span></span></button>
    <section v-if="open" class="takeover" :aria-label="MENU">
      <div class="menubody">
        <div class="goal">
          <RollCube :way="SOLVED" class="goalcube" aria-hidden="true" />
          <p>{{ MENU_LINES[0] }}<br>{{ MENU_LINES[1] }}</p>
        </div>
        <button ref="switchrow" type="button" class="switchrow" role="switch" :aria-checked="hints"
          :aria-labelledby="nameId" :aria-describedby="noteId" @click="toggle">
          <span><b :id="nameId">{{ HINTS }}</b><small :id="noteId">{{ HINTS_NOTE }}</small></span>
          <i class="switch" aria-hidden="true"></i>
        </button>
      </div>
    </section>
  </header>
</template>

<style scoped>
/* the bar and its menu sit above the stage */
.nav { display: flex; align-items: center; gap: 10px; padding: 8px 8px 4px; min-height: 56px; position: relative; z-index: 16; }
/* the logo is fixed in size: the board sizes its cubes' corners from its width, this one can't */
.logo { width: 28px; height: 28px; flex: none; cursor: default; }
.logo :deep(.u) { border-radius: 8%; }
h1 { flex: 1; margin: 0; font-size: 24px; font-weight: 700; letter-spacing: -0.02em; user-select: none; -webkit-user-select: none; cursor: default; }
/* inside the bar the title and the button stay above the menu, which covers the screen */
.logo, h1, .burger { position: relative; z-index: 1; }
.iconbtn { appearance: none; border: 0; width: 44px; height: 44px; padding: 0; border-radius: 50%; display: grid; place-items: center; color: var(--accent); background: none; cursor: pointer; }
.iconbtn:active { background: var(--fill); }
.burger { flex: none; }
/* the lines end at 11 + 22 = 33px of the 44px button, so 16px from the screen edge, as the title's left edge starts */
.nav .burger { margin-right: -11px; }
.burger span { position: absolute; left: 11px; top: 21px; width: 22px; height: 2px; border-radius: 1px; background: currentColor; transition: transform .28s cubic-bezier(.4, 0, .2, 1); }
.burger span:first-child { transform: translateY(-4px); }
.burger span:last-child { transform: translateY(4px); }
/* the ✕: the same centre, turned */
.burger[aria-expanded="true"] span:first-child { transform: rotate(45deg); }
.burger[aria-expanded="true"] span:last-child { transform: rotate(-45deg); }
.takeover { position: fixed; inset: 0; z-index: 0; background: var(--bg); display: grid; place-items: center; padding: 72px 24px calc(40px + env(safe-area-inset-bottom, 0px)); animation: fade-in .22s ease-out; }
.menubody { width: min(360px, 100%); display: grid; gap: 28px; font-size: 15px; line-height: 1.45; animation: rise-in .3s ease-out; }
.goal { display: flex; flex-direction: column; align-items: center; gap: 22px; text-align: center; }
/* the cubes on the board size this corner from its width; this cube has a fixed size */
.goalcube { width: 120px; height: 120px; flex: none; }
.goalcube :deep(.u) { border-radius: 7px; }
.goal p { margin: 0; color: var(--muted); font-size: 17px; line-height: 1.45; }
.switchrow { appearance: none; border: 0; width: 100%; display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 14px; background: var(--card); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.switchrow span { flex: 1; display: grid; }
.switchrow small { color: var(--muted); font-size: 13px; }
.switch { width: 51px; height: 31px; border-radius: 16px; background: var(--fill-press); position: relative; transition: background-color .2s; flex: none; }
.switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #fff; box-shadow: 0 2px 4px rgba(0,0,0,.3); transition: transform .2s; }
[aria-checked="true"] .switch { background: var(--green); }
[aria-checked="true"] .switch::after { transform: translateX(20px); }
@keyframes fade-in { from { opacity: 0; } }
@keyframes rise-in { from { opacity: 0; transform: translateY(12px); } }
@media (prefers-reduced-motion: reduce) { .burger span { transition: none; } .takeover, .menubody { animation: none; } .switch, .switch::after { transition: none; } }
</style>
