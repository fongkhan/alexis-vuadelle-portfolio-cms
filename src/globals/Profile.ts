import type { GlobalConfig } from 'payload'
import { triggerWebhook } from '../hooks/triggerWebhook'
import { autoTranslateGlobal, englishFields, type TranslatedField } from '../i18n/autoTranslate'

const TRANSLATED: TranslatedField[] = [
  { name: 'jobTitle', label: 'Métier', type: 'text' },
]

export const Profile: GlobalConfig = {
  slug: 'profile',
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [autoTranslateGlobal(TRANSLATED)],
    afterChange: [triggerWebhook],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'jobTitle',
          label: 'Métier',
          type: 'text',
          admin: { width: '50%', placeholder: 'ex : Développeur full-stack' },
        },
        {
          name: 'location',
          label: 'Ville',
          type: 'text',
          admin: { width: '50%', placeholder: 'ex : Lyon' },
        },
      ],
    },
    {
      name: 'githubLink',
      type: 'text',
    },
    {
      name: 'linkedinLink',
      type: 'text',
    },
    {
      name: 'email',
      type: 'text',
    },
    {
      name: 'twitchLink',
      type: 'text',
    },
    {
      name: 'youtubeLink',
      type: 'text',
    },
    {
      name: 'cvFile',
      label: 'CV en français (PDF)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Affiche le bouton « Télécharger mon CV » sur la page d\'accueil.',
      },
    },
    {
      name: 'cvFileEn',
      label: 'CV en anglais (PDF)',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Affiche un lien « English CV » sous les boutons.' },
    },
    {
      name: 'skillsFile',
      label: 'Dossier de compétences (PDF)',
      type: 'upload',
      relationTo: 'media',
      admin: { description: 'Affiche un lien « Dossier de compétences » sous les boutons.' },
    },
    englishFields(TRANSLATED),
  ],
}
