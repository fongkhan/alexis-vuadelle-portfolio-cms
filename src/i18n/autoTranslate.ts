import type { CollectionBeforeChangeHook, Field, GlobalBeforeChangeHook } from 'payload'

/** Un champ FR et sa version anglaise `<name>En`, remplie par DeepL si elle est vide. */
export type TranslatedField = { name: string; label: string; type: 'text' | 'textarea' | 'richText' }

type LexicalNode = { type?: string; text?: string; children?: LexicalNode[] }
type RichText = { root?: LexicalNode }

const enName = (name: string) => `${name}En`

/** Onglet/zone « English » regroupant les champs `<name>En`. */
export function englishFields(fields: TranslatedField[]): Field {
  return {
    type: 'collapsible',
    label: 'English 🇬🇧',
    admin: {
      initCollapsed: true,
      description:
        'Rempli automatiquement (DeepL) à l’enregistrement quand un champ est vide. Corrigez librement ; videz un champ pour le retraduire.',
    },
    fields: fields.map(({ name, label, type }) => ({ name: enName(name), label: `${label} (EN)`, type }) as Field),
  }
}

function textNodes(node: LexicalNode | undefined, out: LexicalNode[] = []): LexicalNode[] {
  if (!node) return out
  if (node.type === 'text' && node.text?.trim()) out.push(node)
  node.children?.forEach((c) => textNodes(c, out))
  return out
}

const isEmpty = (value: unknown, rich: boolean): boolean =>
  rich ? textNodes((value as RichText | null)?.root).length === 0 : !String(value ?? '').trim()

async function deepl(texts: string[]): Promise<string[]> {
  const key = process.env.DEEPL_API_KEY!
  // Les clés gratuites finissent par « :fx » et utilisent un autre domaine
  const url =
    process.env.DEEPL_API_URL ||
    (key.endsWith(':fx') ? 'https://api-free.deepl.com/v2/translate' : 'https://api.deepl.com/v2/translate')
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: texts, source_lang: 'FR', target_lang: 'EN-GB' }),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error(`DeepL HTTP ${res.status}: ${await res.text()}`)
  const json = (await res.json()) as { translations: { text: string }[] }
  return json.translations.map((t) => t.text)
}

/**
 * Remplit en un seul appel DeepL les champs EN vides à partir des champs FR.
 * Ne bloque jamais l'enregistrement : en cas d'erreur, les champs EN restent vides.
 */
export async function fillTranslations(
  data: Record<string, unknown>,
  originalDoc: Record<string, unknown> | undefined,
  fields: TranslatedField[],
  log: (msg: string) => void,
): Promise<Record<string, unknown>> {
  if (!process.env.DEEPL_API_KEY) return data

  const jobs: { apply: (translated: string[]) => void; texts: string[] }[] = []
  for (const { name, type } of fields) {
    const rich = type === 'richText'
    const source = data[name] ?? originalDoc?.[name]
    const target = enName(name) in data ? data[enName(name)] : originalDoc?.[enName(name)]
    if (isEmpty(source, rich) || !isEmpty(target, rich)) continue

    if (rich) {
      const copy = structuredClone(source) as RichText
      const nodes = textNodes(copy.root)
      jobs.push({
        texts: nodes.map((n) => n.text!),
        apply: (t) => {
          nodes.forEach((n, i) => (n.text = t[i]))
          data[enName(name)] = copy
        },
      })
    } else {
      jobs.push({ texts: [String(source)], apply: (t) => (data[enName(name)] = t[0]) })
    }
  }
  if (jobs.length === 0) return data

  try {
    const translated = await deepl(jobs.flatMap((j) => j.texts))
    let i = 0
    for (const job of jobs) {
      job.apply(translated.slice(i, i + job.texts.length))
      i += job.texts.length
    }
  } catch (err) {
    log(`Traduction DeepL ignorée : ${String(err)}`)
  }
  return data
}

export const autoTranslateCollection =
  (fields: TranslatedField[]): CollectionBeforeChangeHook =>
  ({ data, originalDoc, req }) =>
    fillTranslations(data, originalDoc, fields, (m) => req.payload.logger.warn(m))

export const autoTranslateGlobal =
  (fields: TranslatedField[]): GlobalBeforeChangeHook =>
  ({ data, originalDoc, req }) =>
    fillTranslations(data, originalDoc, fields, (m) => req.payload.logger.warn(m))
