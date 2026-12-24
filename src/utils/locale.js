import { strings as ENGLISH } from '../locales/en.js'
import { get, set } from './progress.js'
//
// The words the player sees, in his own language: the one he chose himself
// (choose, kept under SAVED), else the first of the languages his browser (his
// computer) is set to that the game speaks, English when it speaks none of
// them. `?lang=de` in the address asks for one, to look at it.
// A language is one file in src/locales; only the one wanted is downloaded,
// and what it says is asked for by its key (text) as it is painted — English
// till the file is in, or if it never comes.
//
const LANG_PARAM = 'lang'
const SAVED = 'language'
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
//
// The languages the list starts with, and the one put in its middle; the
// others stand by their names.
//
const FIRST = [DEFAULT_LANGUAGE, 'uk']
const MIDDLE = 'ru'
let current = DEFAULT_LANGUAGE
let strings = ENGLISH
let loading = null
let wanted = null
let known = null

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
 * Changes the language while the game runs and remembers it. What is painted
 * already stays as it is: whoever painted it does it anew. Asked for another
 * one before this one's words are in, only the last is taken.
 * @param {string} code - One of languages()
 * @returns {Promise<boolean>} Whether the words are in this language now
 */
export async function choose(code) {
  wanted = code
  const words = await wordsOf(code)
  if (!words || wanted !== code) return false
  use(code, words)
  set(SAVED, code)
  return true
}

/**
 * Brings a language's words in ahead of its being chosen.
 * @param {string} code - One of languages()
 */
export function fetchAhead(code) {
  wordsOf(code)
}

/**
 * All the languages the game speaks, in the order the player goes through them:
 * FIRST, then by their own names (the Latin script, then the others), MIDDLE
 * halfway through them all.
 * @returns {Array<string>} 'en', 'uk', …
 */
export function languages() {
  known ??= inOrder()
  return known
}

/**
 * What a language calls itself, with a capital letter.
 * @param {string} code - One of languages()
 * @returns {string} 'Deutsch', 'Русский', …
 */
export function nameOf(code) {
  const [first, ...rest] = new Intl.DisplayNames([code], { type: 'language' }).of(code)
  return first.toLocaleUpperCase(code) + rest.join('')
}

/**
 * Which way the language is written, for a canvas's `direction`.
 * @returns {string} 'rtl' or 'ltr'
 */
export function direction() {
  return RIGHT_TO_LEFT.includes(current) ? 'rtl' : 'ltr'
}
function inOrder() {
  const byName = [...LOADERS.keys()].filter(code => !FIRST.includes(code) && code !== MIDDLE).sort((a, b) => nameOf(a).localeCompare(nameOf(b), DEFAULT_LANGUAGE))
  const order = [...FIRST, ...byName]
  order.splice(Math.floor(order.length / 2), 0, MIDDLE)
  return order
}
async function bringIn() {
  const code = chooseLanguage()
  const words = await wordsOf(code)
  words ? use(code, words) : use(DEFAULT_LANGUAGE, ENGLISH)
}
function use(code, words) {
  strings = words
  current = code
  document.documentElement.lang = code
}
//
// A language's words; null when its file does not come.
//
async function wordsOf(code) {
  if (code === DEFAULT_LANGUAGE) return ENGLISH
  const file = await LOADERS.get(code)().catch(() => null)
  return file && file.strings
}
function chooseLanguage() {
  const asked = new URLSearchParams(location.search).get(LANG_PARAM)
  const tags = [asked, get(SAVED), ...(navigator.languages ?? [navigator.language])]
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
