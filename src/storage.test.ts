import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadOpeningSeen, loadPractice, saveOpeningSeen, savePractice } from './storage'

// feature 4 of milestone 1: see docs/milestones/01-opening/04-short-opening.md

/** A working localStorage, in memory. */
function memory(): Storage {
  const items = new Map<string, string>()
  return {
    get length() { return items.size },
    clear: () => items.clear(),
    getItem: (k: string) => items.get(k) ?? null,
    key: (i: number) => [...items.keys()][i] ?? null,
    removeItem: (k: string) => { items.delete(k) },
    setItem: (k: string, v: string) => { items.set(k, String(v)) },
  }
}

/** Storage that throws on every access, as with site data blocked. */
function blocked(): Storage {
  const no = () => { throw new DOMException('blocked', 'SecurityError') }
  return { length: 0, clear: no, getItem: no, key: no, removeItem: no, setItem: no }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('the opening seen flag', () => {
  it('is not set on a first visit, and is once saved', () => {
    vi.stubGlobal('localStorage', memory())
    expect(loadOpeningSeen()).toBe(false)
    saveOpeningSeen()
    expect(loadOpeningSeen()).toBe(true)
  })

  it('lives under its own key, leaving the practice memory alone', () => {
    const store = memory()
    vi.stubGlobal('localStorage', store)
    savePractice({ level: 3, seen: { undo: true } })
    saveOpeningSeen()
    expect(loadPractice()).toEqual({ level: 3, seen: { undo: true } })
    expect(JSON.parse(store.getItem('opening')!)).toEqual({ seen: true })
  })

  it('reads as not seen when storage is blocked, and saving does not throw', () => {
    vi.stubGlobal('localStorage', blocked())
    expect(loadOpeningSeen()).toBe(false)
    expect(() => saveOpeningSeen()).not.toThrow()
    expect(loadOpeningSeen()).toBe(false)
  })

  it('reads as not seen when there is no storage at all', () => {
    vi.stubGlobal('localStorage', undefined)
    expect(loadOpeningSeen()).toBe(false)
    expect(() => saveOpeningSeen()).not.toThrow()
  })

  it('reads as not seen from anything else stored under its key', () => {
    const store = memory()
    vi.stubGlobal('localStorage', store)
    for (const junk of ['not json', 'null', 'true', '{"seen":"yes"}', '[]', '{}']) {
      store.setItem('opening', junk)
      expect(loadOpeningSeen()).toBe(false)
    }
  })
})
