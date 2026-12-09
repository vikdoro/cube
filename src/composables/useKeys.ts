import { computed, ref, type Ref } from 'vue'
import type { RollPlayer } from './useRoll'
import { attachKeys, type KeyAction, type KeyTarget } from '../roll/keys'

/*
 * The keyboard on screen: the outline's state and what each key does to the game and the menu. It holds no lifecycle
 * hooks, so it can be tested without mounting; the app attaches it. The outline is a cell, not a cube: it stays put
 * when its row or column rolls, like a cursor on a grid, so a run of Shift+arrows acts on lines the player chose.
 * Spec: docs/milestones/02-tadaroll/09-keyboard.md, docs/milestones/03-menu-and-plainer-hints/03-esc-for-the-menu.md.
 */

export interface Keys {
  /** The outlined cell, or null while the outline is hidden (until a key is used, and after a touch or click). */
  selected: Readonly<Ref<number | null>>
  /** Starts listening (the document by default); returns the function that stops. */
  attach: (target?: KeyTarget) => () => void
}

export function createKeys(player: Pick<RollPlayer, 'roll' | 'stepBack' | 'next' | 'scramble'>, menu: Ref<boolean>): Keys {
  const cell = ref(0)
  const shown = ref(false)
  const selected = computed(() => (shown.value ? cell.value : null))

  const act = (a: KeyAction) => {
    switch (a.type) {
      case 'select': cell.value = a.cell; shown.value = true; break
      case 'roll': player.roll(a.id); break
      case 'back': player.stepBack(); break
      case 'next': player.next(); break
      case 'scramble': player.scramble(); break
      case 'menu': menu.value = !menu.value; break
    }
  }

  const attach = (target?: KeyTarget) => attachKeys({
    target,
    state: () => ({ selected: cell.value, shown: shown.value, menu: menu.value }),
    onAction: act,
    onPointer: () => { shown.value = false },
  })

  return { selected, attach }
}
