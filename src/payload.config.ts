import dotenv from 'dotenv'
import fs from 'fs'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor, UploadFeature } from '@payloadcms/richtext-lexical'
import { seoPlugin } from '@payloadcms/plugin-seo'

import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Projects } from './collections/Projects'
import { Profile } from './globals/Profile'
import { HomePage } from './globals/HomePage'
import { AboutPage } from './globals/AboutPage'

let dirname = path.resolve(process.cwd(), 'src')
try {
  if (typeof import.meta?.url === 'string' && import.meta.url.startsWith('file:')) {
    dirname = path.dirname(fileURLToPath(import.meta.url))
  }
} catch {
  // Fallback to process.cwd()/src when bundled in CJS
}

// Search upward for .env and use override: true so @next/env (dotenv-expand) or stale Passenger env vars never corrupt DATABASE_URL
for (const envCandidate of [
  path.resolve(process.cwd(), '.env'),
  path.resolve(dirname, '../.env'),
  path.resolve(dirname, '../../.env'),
  path.resolve(dirname, '../../../.env'),
  path.resolve(dirname, '../../../../.env'),
  path.resolve(dirname, '../../../../../.env'),
]) {
  try {
    if (fs.existsSync(envCandidate)) {
      dotenv.config({ path: envCandidate, override: true })
      process.env.__LOADED_ENV_FILE = envCandidate
      break
    }
  } catch {
    // Ignore fs errors
  }
}

const isProdRuntime =
  process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build'
if (!process.env.PAYLOAD_SECRET && isProdRuntime) {
  // Sans ça, les sessions seraient signées avec une clé connue de tous
  throw new Error('PAYLOAD_SECRET manquant dans le .env de production')
}

const databaseUri =
  process.env.DATABASE_URL ||
  process.env.DATABASE_URI ||
  'postgresql://postgres:postgres@127.0.0.1:5432/portfolio'

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      beforeDashboard: ['/components/admin/Dashboard#Dashboard'],
    },
  },
  collections: [Users, Media, Projects],
  globals: [Profile, HomePage, AboutPage],
  editor: lexicalEditor({
    features: ({ defaultFeatures }) => [
      ...defaultFeatures.filter((f) => f.key !== 'upload'),
      UploadFeature({
        collections: {
          media: {
            fields: [
              {
                name: 'position',
                type: 'select',
                options: [
                  { label: 'Normal (Pleine largeur)', value: 'default' },
                  { label: 'Flottant à Gauche', value: 'left' },
                  { label: 'Flottant à Droite', value: 'right' },
                ],
                defaultValue: 'default',
                admin: {
                  description: "Position de l'image par rapport au texte",
                },
              },
              {
                name: 'size',
                type: 'select',
                options: [
                  { label: 'Petit (33%)', value: 'small' },
                  { label: 'Moyen (50%)', value: 'medium' },
                  { label: 'Grand (100%)', value: 'large' },
                ],
                defaultValue: 'large',
                admin: {
                  description: "Taille de l'image (important si flottante)",
                },
              },
              {
                name: 'caption',
                type: 'text',
                admin: {
                  description: "Légende optionnelle affichée sous l'image",
                },
              },
            ],
          },
        },
      }),
    ],
  }),
  secret: process.env.PAYLOAD_SECRET || 'dev-only-secret',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString: databaseUri,
    },
    disableCreateDatabase: true,
    push: false,
  }),
  sharp,
  plugins: [
    seoPlugin({
      collections: ['projects'],
      globals: ['home-page', 'about-page'],
      uploadsCollection: 'media',
      generateTitle: ({ doc }) =>
        doc?.title
          ? `${doc.title} | Alexis Vuadelle`
          : 'Alexis Vuadelle | Portfolio',
      generateDescription: ({ doc }) =>
        doc?.summary ||
        doc?.heroDescription ||
        doc?.subtitle ||
        'Portfolio of Alexis Vuadelle, Developer based in France.',
      generateImage: ({ doc }) => doc?.featuredImage || null,
      generateURL: ({ doc, collectionSlug }) => {
        const url = 'https://alexis-vuadelle.com'
        if (collectionSlug === 'projects' && doc?.slug) {
          return `${url}/projects/${doc.slug}`
        }
        return url
      },
    }),
  ],
})
