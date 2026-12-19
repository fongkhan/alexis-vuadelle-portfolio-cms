// Remplit les champs anglais vides de tout le contenu existant (via le hook DeepL).
import { getPayload } from 'payload'
import config from '../payload.config'

const payload = await getPayload({ config })
if (!process.env.DEEPL_API_KEY) {
  console.error('❌ DEEPL_API_KEY manquant dans le .env')
  process.exit(1)
}
for (const slug of ['home-page', 'about-page', 'profile'] as const) {
  await payload.updateGlobal({ slug, data: {} })
  console.log(`✅ ${slug}`)
}
const { docs } = await payload.find({ collection: 'projects', limit: 0, depth: 0 })
for (const doc of docs) {
  await payload.update({ collection: 'projects', id: doc.id, data: {} })
  console.log(`✅ projet : ${doc.title}`)
}
process.exit(0)
