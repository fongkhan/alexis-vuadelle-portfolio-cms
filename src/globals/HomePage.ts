import type { GlobalConfig } from 'payload'
import { triggerWebhook } from '../hooks/triggerWebhook'
import { autoTranslateGlobal, englishFields, type TranslatedField } from '../i18n/autoTranslate'
import { createBackgroundParallaxFields } from '../fields/backgroundParallaxFields'

const TRANSLATED: TranslatedField[] = [
  { name: 'heroHeadline', label: 'Accroche', type: 'text' },
  { name: 'heroDescription', label: 'Description', type: 'textarea' },
  { name: 'availabilityBadge', label: 'Badge de disponibilité', type: 'text' },
  { name: 'projectsTitle', label: 'Titre des projets', type: 'text' },
  { name: 'projectsSubtitle', label: 'Sous-titre des projets', type: 'text' },
  { name: 'contactTitle', label: 'Titre du contact', type: 'text' },
  { name: 'contactText', label: 'Texte du contact', type: 'textarea' },
]

export const HomePage: GlobalConfig = {
  slug: 'home-page',
  label: 'Home Page',
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [autoTranslateGlobal(TRANSLATED)],
    afterChange: [triggerWebhook],
  },
  fields: [
    {
      name: 'heroHeadline',
      type: 'text',
      required: true,
      defaultValue: 'Créons des projets ensemble',
    },
    {
      name: 'heroDescription',
      type: 'textarea',
      required: true,
      defaultValue:
        "Je suis développeur spécialisé dans la création d'applications web interactives et performantes, ainsi que dans le développement de projets personnels qui résolvent des problèmes concrets.",
    },
    {
      type: 'row',
      fields: [
        {
          name: 'showAvailabilityBadge',
          label: 'Afficher le badge de disponibilité',
          type: 'checkbox',
          defaultValue: true,
          admin: { width: '40%' },
        },
        {
          name: 'availabilityBadge',
          label: 'Texte du badge',
          type: 'text',
          defaultValue: 'Disponible pour des opportunités de freelance',
          admin: {
            width: '60%',
            condition: (data) => data?.showAvailabilityBadge !== false,
          },
        },
      ],
    },
    {
      name: 'profilePicture',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'logo',
      label: 'Logo du menu',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Remplace le texte « Prénom.dev » en haut du site. Format horizontal, fond transparent (SVG ou PNG). Vide = texte.',
      },
    },
    {
      name: 'favicon',
      label: 'Favicon (icône de l’onglet)',
      type: 'upload',
      relationTo: 'media',
      admin: {
        description: 'Image carrée (SVG, PNG). Vide = icône par défaut du site.',
      },
    },
    {
      name: 'projectsTitle',
      type: 'text',
      required: true,
      defaultValue: 'Projets',
    },
    {
      name: 'projectsSubtitle',
      type: 'text',
      required: true,
      defaultValue: 'Mes récents projets et réalisations.',
    },
    {
      type: 'collapsible',
      label: 'Section Contact',
      fields: [
        {
          name: 'contactTitle',
          label: 'Titre',
          type: 'text',
          defaultValue: 'Contactez-moi',
        },
        {
          name: 'contactText',
          label: 'Texte',
          type: 'textarea',
          defaultValue:
            "Je suis actuellement disponible pour des projets freelance en one-shot. Je suis apte à vous conseiller sur vos projets et à vous aider à les réaliser. N'hésitez pas à me contacter.",
        },
      ],
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Arrière-plan du site',
          fields: createBackgroundParallaxFields({
            imageFieldName: 'siteBackgroundImage',
            imageLabel: "Image d'arrière-plan globale",
            imageDescription:
              "Remplace les formes floues (blobs) par une image d'arrière-plan sur tout le site.",
            parallaxFieldName: 'siteEnableParallax',
            parallaxLabel: 'Activer le Parallaxe global',
            rateFieldName: 'siteParallaxRate',
            opacityFieldName: 'siteBackgroundOverlayOpacity',
            defaultOpacity: 80,
          }),
        },
        {
          label: 'Navigation',
          fields: [
            {
              name: 'navLinks',
              label: 'Liens supplémentaires du menu',
              labels: { singular: 'Lien', plural: 'Liens' },
              type: 'array',
              admin: {
                description:
                  'Ajoutés au menu après « À propos » (sous-domaines, autres sites…). Les liens externes s’ouvrent dans un nouvel onglet.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', label: 'Texte', type: 'text', required: true, admin: { width: '25%' } },
                    { name: 'labelEn', label: 'Texte (EN)', type: 'text', admin: { width: '25%', placeholder: 'vide = même texte' } },
                    {
                      name: 'url',
                      label: 'Adresse',
                      type: 'text',
                      required: true,
                      admin: { width: '50%', placeholder: 'https://blog.alexis-vuadelle.com' },
                      validate: (v: string | null | undefined) =>
                        !v || /^(https?:\/\/|\/|#|mailto:)/.test(v) || 'Doit commencer par https://, / ou #',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: 'Animations & Effets',
          fields: [
            {
              name: 'animationPreset',
              label: "Style d'animations au défilement",
              type: 'select',
              defaultValue: 'dynamic',
              options: [
                {
                  label: 'Dynamique (Flou + Zoom + Glissement fluide)',
                  value: 'dynamic',
                },
                {
                  label: 'Classique (Fondu et glissement doux)',
                  value: 'smooth',
                },
                {
                  label: 'Énergique (Effet rebond / Spring + 3D)',
                  value: 'playful',
                },
                {
                  label: 'Minimal (Animations très subtiles)',
                  value: 'minimal',
                },
              ],
              admin: {
                description:
                  "Définit le style global des animations d'apparition des sections et des cartes sur le site.",
              },
            },
            {
              name: 'enableCardTilt',
              label: 'Effet 3D Tilt & Halo lumineux sur les cartes projets',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  "Incline légèrement les cartes en 3D et affiche un halo lumineux suivant le curseur de la souris.",
              },
            },
            {
              name: 'enableScrollProgress',
              label: 'Barre de progression de lecture en haut de page',
              type: 'checkbox',
              defaultValue: true,
              admin: {
                description:
                  'Affiche une fine barre dégradée tout en haut de la fenêtre indiquant la progression du scroll.',
              },
            },
          ],
        },
      ],
    },
    englishFields(TRANSLATED),
  ],
}
