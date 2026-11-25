import GUI from 'lil-gui'
import { defaults, definitions, params, type Definition } from './params'

const STORAGE_KEY = 'scrolling.params'

export function loadParams() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    for (const key of Object.keys(definitions) as (keyof typeof params)[]) {
      if (typeof saved[key] === typeof params[key]) Object.assign(params, { [key]: saved[key] })
    }
  } catch {
    // Corrupt storage just means defaults.
  }
}

function saveParams() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(params))
}

// A lil-gui panel hidden behind a corner button.
export function createTuningPanel() {
  const gui = new GUI({ title: 'Tuning' })
  const folders = new Map<string, GUI>()
  for (const [key, def] of Object.entries(definitions) as [keyof typeof params, Definition][]) {
    let folder = folders.get(def.folder)
    if (!folder) {
      folder = gui.addFolder(def.folder)
      folders.set(def.folder, folder)
    }
    if ('min' in def) folder.add(params, key, def.min, def.max)
    else folder.add(params, key)
  }
  gui.add(
    {
      reset() {
        Object.assign(params, defaults())
        gui.controllersRecursive().forEach((c) => c.updateDisplay())
        saveParams()
      },
    },
    'reset',
  ).name('Reset to defaults')
  gui.onChange(saveParams)
  gui.hide()

  const button = document.createElement('button')
  button.textContent = '⚙'
  button.setAttribute('aria-label', 'Tuning')
  Object.assign(button.style, {
    position: 'fixed',
    top: '8px',
    right: '8px',
    width: '36px',
    height: '36px',
    fontSize: '20px',
    border: 'none',
    borderRadius: '18px',
    background: 'rgba(255,255,255,0.15)',
    color: '#fff',
    zIndex: '1001',
  })
  button.addEventListener('click', () => (gui._hidden ? gui.show() : gui.hide()))
  document.body.appendChild(button)
  Object.assign(gui.domElement.style, {
    top: '52px',
    maxHeight: 'calc(100vh - 60px)',
    overflowY: 'auto',
  })
}
