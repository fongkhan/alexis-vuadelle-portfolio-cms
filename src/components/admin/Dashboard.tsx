import fs from 'fs'
import path from 'path'
import type { Payload, TypedUser } from 'payload'
import React from 'react'

const SITE_URL = 'https://alexis-vuadelle.com'

const shortcuts = [
  { href: '/admin/collections/projects/create', icon: '＋', label: 'Ajouter un projet / une mission' },
  { href: '/admin/globals/home-page', icon: '🏠', label: 'Modifier la page d’accueil' },
  { href: '/admin/globals/about-page', icon: '👤', label: 'Modifier « À propos »' },
  { href: '/admin/globals/profile', icon: '🔗', label: 'Profil, liens & CV' },
  { href: '/admin/collections/media/create', icon: '🖼️', label: 'Ajouter une image' },
]

/** Dernière ligne du journal du webhook (état du dernier rebuild du site). */
function lastRebuild(): string | null {
  try {
    const lines = fs
      .readFileSync(path.resolve(process.cwd(), 'webhook.log'), 'utf8')
      .trim()
      .split('\n')
    return lines.at(-1) || null
  } catch {
    return null
  }
}

function greeting(): string {
  const h = Number(
    new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Paris' }).format(
      new Date(),
    ),
  )
  return h < 6 || h >= 18 ? 'Bonsoir' : 'Bonjour'
}

export async function Dashboard({ payload, user }: { payload: Payload; user?: TypedUser | null }) {
  const [projects, missions, recent, untranslated] = await Promise.all([
    // « en ligne » = non masqués
    payload.count({
      collection: 'projects',
      where: { and: [{ type: { not_equals: 'mission' } }, { hidden: { not_equals: true } }] },
    }),
    payload.count({
      collection: 'projects',
      where: { and: [{ type: { equals: 'mission' } }, { hidden: { not_equals: true } }] },
    }),
    payload.find({ collection: 'projects', sort: '-updatedAt', limit: 5, depth: 0 }),
    // Projets publiés sans titre anglais : la traduction DeepL n'a pas eu lieu
    payload.count({
      collection: 'projects',
      where: {
        and: [
          { hidden: { not_equals: true } },
          { or: [{ titleEn: { exists: false } }, { titleEn: { equals: '' } }] },
        ],
      },
    }),
  ]).catch(() => [{ totalDocs: 0 }, { totalDocs: 0 }, { docs: [] }, { totalDocs: 0 }] as const)
  const hasDeepl = Boolean(process.env.DEEPL_API_KEY)

  const rebuild = lastRebuild()
  const rebuildFailed = rebuild ? /échec|erreur|error/i.test(rebuild) : false
  const firstName = user?.email?.split('@')[0]

  return (
    <div className="pf-dash">
      <section className="pf-dash__hero">
        <div>
          <h1>
            {greeting()}
            {firstName ? `, ${firstName}` : ''} 👋
          </h1>
          <p>
            {projects.totalDocs} projet{projects.totalDocs > 1 ? 's' : ''} · {missions.totalDocs} mission
            {missions.totalDocs > 1 ? 's' : ''} en ligne. Chaque enregistrement relance automatiquement le
            site (~1 min).
          </p>
        </div>
        <a className="pf-dash__site" href={SITE_URL} target="_blank" rel="noopener noreferrer">
          Voir le site ↗
        </a>
      </section>

      <section className="pf-dash__grid">
        {shortcuts.map((s) => (
          <a key={s.href} href={s.href} className="pf-dash__card">
            <span className="pf-dash__icon" aria-hidden="true">
              {s.icon}
            </span>
            {s.label}
          </a>
        ))}
      </section>

      <section className="pf-dash__row">
        <div className="pf-dash__panel">
          <h3>Derniers projets modifiés</h3>
          {recent.docs.length === 0 ? (
            <p className="pf-dash__muted">Aucun projet pour l’instant.</p>
          ) : (
            <ul>
              {recent.docs.map((p) => (
                <li key={p.id}>
                  <a href={`/admin/collections/projects/${p.id}`}>{p.title}</a>
                  {p.type === 'mission' && <span className="pf-dash__tag">Mission</span>}
                  {p.hidden && <span className="pf-dash__tag pf-dash__tag--muted">Masqué</span>}
                  <span className="pf-dash__muted">
                    {new Date(p.updatedAt).toLocaleDateString('fr-FR')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="pf-dash__panel">
          <h3>Dernier rebuild du site</h3>
          <p className={rebuildFailed ? 'pf-dash__error' : 'pf-dash__muted'}>
            {rebuild ?? 'Aucun rebuild enregistré pour l’instant.'}
          </p>
        </div>
        <div className="pf-dash__panel">
          <h3>Version anglaise</h3>
          {!hasDeepl ? (
            <p className="pf-dash__error">
              Traduction automatique désactivée : ajoutez DEEPL_API_KEY dans le .env du CMS.
            </p>
          ) : untranslated.totalDocs > 0 ? (
            <p className="pf-dash__error">
              {untranslated.totalDocs} projet{untranslated.totalDocs > 1 ? 's' : ''} sans titre anglais. Lancez{' '}
              <code>npm run translate:all</code> ou réenregistrez-les.
            </p>
          ) : (
            <p className="pf-dash__muted">Traduction DeepL active, tous les projets ont leur version anglaise.</p>
          )}
        </div>
      </section>
    </div>
  )
}
