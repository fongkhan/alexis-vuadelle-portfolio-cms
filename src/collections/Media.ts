import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    // Alt optionnel à l'upload : déduit du nom de fichier si laissé vide
    beforeChange: [
      ({ data }) => {
        if (!data.alt && data.filename) {
          data.alt = String(data.filename)
            .replace(/\.[^.]+$/, '')
            .replace(/[-_]+/g, ' ')
            .trim()
        }
        return data
      },
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      admin: { description: 'Texte alternatif. Déduit du nom de fichier si vide.' },
    },
  ],
  upload: {
    adminThumbnail: 'thumbnail',
    focalPoint: true,
    formatOptions: {
      format: 'webp',
      options: {
        quality: 85,
      },
    },
    imageSizes: [
      {
        name: 'thumbnail',
        width: 400,
        height: 300,
        position: 'centre',
        formatOptions: {
          format: 'webp',
          options: { quality: 80 },
        },
      },
      {
        name: 'card',
        width: 768,
        height: 432,
        position: 'centre',
        formatOptions: {
          format: 'webp',
          options: { quality: 85 },
        },
      },
      {
        // Photo de profil : carré léger au lieu du 1920 px
        name: 'square',
        width: 900,
        height: 900,
        position: 'centre',
        formatOptions: {
          format: 'webp',
          options: { quality: 82 },
        },
      },
      {
        name: 'hero',
        width: 1920,
        height: undefined,
        position: 'centre',
        formatOptions: {
          format: 'webp',
          options: { quality: 85 },
        },
      },
    ],
  },
}
