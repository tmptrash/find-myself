import { strings as ENGLISH } from '../locales/en.js'
//
// The words the player sees, in his own language: the first of the languages
// his browser (his computer) is set to that the game speaks, English when it
// speaks none of them. `?lang=de` in the address asks for one, to look at it.
// A language is one file in src/locales; only the one wanted is downloaded,
// and what it says is asked for by its key (text) as it is painted — English
// till the file is in, or if it never comes.
//
const LANG_PARAM = 'lang'
const DEFAULT_LANGUAGE = 'en'
const FILES = import.meta.glob(['../locales/*.js', '!../locales/en.js'])
const LANGUAGE_OF_FILE = /([^/]+)\.js$/
const LOADERS = new Map(Object.entries(FILES).map(([path, load]) => [LANGUAGE_OF_FILE.exec(path)[1], load]))
//
// Chinese is told apart by its script (zh-TW is written in the traditional
// one), Norwegian goes by two more codes.
//
const CHINESE = 'zh'
const NORWEGIAN = 'no'
const NORWEGIAN_CODES = ['nb', 'nn']
const RIGHT_TO_LEFT = ['ar']
let current = DEFAULT_LANGUAGE
let strings = ENGLISH
let loading = null

/**
 * Chooses the language, tells the page (its fonts for Chinese and Japanese go
 * by it) and brings the language's words in. Asked again, the same.
 * @returns {Promise<void>} Resolves once they are in, or have failed to come
 */
export function create() {
  loading ??= bringIn()
  return loading
}

/**
 * What the game says under a key (see src/locales/en.js), in the language chosen.
 * @param {string} key - The key
 * @returns {string}
 */
export function text(key) {
  return strings[key] ?? ENGLISH[key]
}

/**
 * The language the words are in now: a part of the name of every kept bake
 * with words in it.
 * @returns {string} 'en', 'zh-Hans', …
 */
export function language() {
  return current
}

/**
 * Which way the language is written, for a canvas's `direction`.
 * @returns {string} 'rtl' or 'ltr'
 */
export function direction() {
  return RIGHT_TO_LEFT.includes(current) ? 'rtl' : 'ltr'
}
async function bringIn() {
  const wanted = chooseLanguage()
  if (wanted !== DEFAULT_LANGUAGE) {
    const file = await LOADERS.get(wanted)().catch(() => null)
    if (file) {
      strings = file.strings
      current = wanted
    }
  }
  document.documentElement.lang = current
}
function chooseLanguage() {
  const asked = new URLSearchParams(location.search).get(LANG_PARAM)
  const tags = [asked, ...(navigator.languages ?? [navigator.language])]
  return tags.map(spokenAs).find(Boolean) ?? DEFAULT_LANGUAGE
}
//
// The game's language for a browser's tag ('pt-BR' → 'pt'), null: none.
//
function spokenAs(tag) {
  if (!tag) return null
  const locale = parseTag(tag)
  if (!locale) return null
  const { language: code, script } = locale
  const name = code === CHINESE ? `${CHINESE}-${script}` : NORWEGIAN_CODES.includes(code) ? NORWEGIAN : code
  return name === DEFAULT_LANGUAGE || LOADERS.has(name) ? name : null
}
//
// A tag's parts, its script worked out; null for one that is no tag.
//
function parseTag(tag) {
  try {
    return new Intl.Locale(tag).maximize()
  } catch {
    return null
  }
}
