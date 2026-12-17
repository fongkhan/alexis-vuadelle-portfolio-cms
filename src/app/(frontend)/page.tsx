import { redirect } from 'next/navigation'

// Le site public est servi par Astro : la racine du CMS renvoie vers l'admin.
export default function HomePage() {
  redirect('/admin')
}
