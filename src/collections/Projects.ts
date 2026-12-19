import type { CollectionConfig } from 'payload'
import { triggerWebhook } from '../hooks/triggerWebhook'
import { autoTranslateCollection, englishFields, type TranslatedField } from '../i18n/autoTranslate'

/** "Été 2024 – Café" -> "ete-2024-cafe" (accents normalisés, pas de tirets en bord) */
const TRANSLATED: TranslatedField[] = [
  { name: 'title', label: 'Titre', type: 'text' },
  { name: 'role', label: 'Rôle', type: 'text' },
  { name: 'summary', label: 'Résumé court', type: 'textarea' },
  { name: 'content', label: 'Contenu', type: 'richText' },
]

export const slugify = (input: string): string =>
  input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')

const isMission = (data: Record<string, unknown> | undefined) => data?.type === 'mission'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: {
    singular: 'Projet / Mission',
    plural: 'Projets & Missions',
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'type', 'client', 'featured', 'hidden', 'order', 'updatedAt'],
    listSearchableFields: ['title', 'client', 'summary'],
    // Bouton « Aperçu » : page publiée (visible après le rebuild du site)
    preview: (doc) => (doc?.slug ? `https://alexis-vuadelle.com/projects/${doc.slug}` : null),
    description:
      'Seul le titre est obligatoire. Astuce : utilisez « Dupliquer » sur un projet existant pour aller plus vite.',
  },
  defaultSort: 'order',
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [
      autoTranslateCollection(TRANSLATED),
      // Nouveau projet sans ordre -> placé automatiquement en dernier
      async ({ data, operation, req }) => {
        if (operation !== 'create' || (data.order != null && data.order !== 0)) return data
        const { docs } = await req.payload.find({
          collection: 'projects',
          sort: '-order',
          limit: 1,
          depth: 0,
          req,
        })
        return { ...data, order: (docs[0]?.order ?? 0) + 1 }
      },
    ],
    afterChange: [triggerWebhook],
    afterDelete: [triggerWebhook],
  },
  fields: [
    // ---- Sidebar ----
    {
      name: 'type',
      type: 'select',
      required: true,
      defaultValue: 'project',
      options: [
        { label: 'Projet', value: 'project' },
        { label: 'Mission (client / pro)', value: 'mission' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'featured',
      label: 'Mettre en avant',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Affiché en premier sur le site.' },
    },
    {
      name: 'hidden',
      label: 'Masquer du site',
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar', description: 'Garde le projet dans le CMS sans le publier.' },
    },
    {
      name: 'order',
      type: 'number',
      admin: {
        position: 'sidebar',
        description: 'Ordre d’affichage (1 = en premier). Laissez vide : ajouté à la fin.',
      },
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Généré depuis le titre si vide.',
      },
      hooks: {
        beforeValidate: [
          ({ value, data }) => (value ? slugify(value) : data?.title ? slugify(data.title) : value),
        ],
      },
    },

    // ---- Main ----
    {
      name: 'title',
      type: 'text',
      required: true,
    },
    {
      type: 'row',
      admin: { condition: (data) => isMission(data) },
      fields: [
        { name: 'client', type: 'text', admin: { width: '33%' } },
        {
          name: 'role',
          label: 'Rôle',
          type: 'text',
          admin: { width: '33%', placeholder: 'ex : Lead dev' },
        },
        {
          name: 'period',
          label: 'Période',
          type: 'text',
          admin: { width: '33%', placeholder: 'ex : 2023 – 2024' },
        },
      ],
    },
    {
      name: 'summary',
      label: 'Résumé court',
      type: 'textarea',
      maxLength: 200,
      admin: {
        description: '1-2 phrases affichées sur la carte et utilisées pour le SEO.',
      },
    },
    {
      name: 'techStack',
      label: 'Technologies',
      type: 'array',
      labels: { singular: 'Technologie', plural: 'Technologies' },
      fields: [{ name: 'technology', type: 'text', required: true }],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Contenu',
          fields: [{ name: 'content', type: 'richText' }],
        },
        {
          label: 'Image & liens',
          fields: [
            {
              name: 'featuredImage',
              type: 'upload',
              relationTo: 'media',
            },
            {
              name: 'gallery',
              label: 'Galerie',
              type: 'upload',
              relationTo: 'media',
              hasMany: true,
              admin: { description: 'Images supplémentaires affichées sur la page du projet.' },
            },
            {
              name: 'imageDisplayMode',
              type: 'select',
              options: [
                { label: 'Cover (remplit la zone, peut rogner)', value: 'cover' },
                { label: 'Contain (image entière)', value: 'contain' },
              ],
              defaultValue: 'cover',
              admin: {
                condition: (data) => Boolean(data?.featuredImage),
              },
            },
            {
              type: 'row',
              fields: [
                { name: 'liveUrl', type: 'text', admin: { width: '50%' } },
                { name: 'githubUrl', type: 'text', admin: { width: '50%' } },
              ],
            },
          ],
        },
      ],
    },
    englishFields(TRANSLATED),
  ],
}
