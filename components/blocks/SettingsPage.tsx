'use client'

import * as React from 'react'
import Link from 'next/link'
import { Camera, Check, Monitor, Moon, Palette, Sun, Trash2, User } from 'lucide-react'
import { useTheme } from 'fumadocs-ui/provider/base'
import { cn } from '@/lib/cn'
import { authClient } from '@/lib/auth-client'
import { localePath } from '@/lib/i18n'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SectionCard } from '@/components/ui/section-card/section-card'

type SectionId = 'profile' | 'appearance'
type Lang = 'en' | 'km'

const copy = {
  en: {
    nav: 'Settings sections',
    profile: 'Profile',
    appearance: 'Appearance',
    loading: 'Loading…',
    signedOut: 'Log in to change your settings.',
    logIn: 'Log in',
    back: 'Back to my account',
    photoTitle: 'Profile photo',
    photoDescription: 'Shown in the header and on your account page.',
    upload: 'Upload photo',
    change: 'Change photo',
    remove: 'Remove',
    photoHint: 'PNG, JPEG or WebP. It is cropped to a square.',
    photoSaved: 'Photo updated.',
    photoRemoved: 'Photo removed.',
    photoError: 'Could not update your photo. Try another image.',
    photoTooBig: 'That file is too large. Choose an image under 10 MB.',
    detailsTitle: 'Personal details',
    detailsDescription: 'Your name appears on your profile and in the menu.',
    name: 'Display name',
    nameHint: 'Up to 64 characters.',
    nameRequired: 'Enter a name.',
    email: 'Email',
    emailHint: 'Your email is used to log in and cannot be changed here.',
    discard: 'Discard',
    save: 'Save changes',
    saving: 'Saving…',
    saved: 'Changes saved.',
    saveError: 'Could not save your changes. Try again.',
    themeTitle: 'Theme',
    themeDescription: 'Theme follows your device by default.',
    light: 'Light',
    dark: 'Dark',
    system: 'System',
    lightHint: 'Bright surfaces',
    darkHint: 'Low-light friendly',
    systemHint: 'Match device',
  },
  km: {
    nav: 'ផ្នែកការកំណត់',
    profile: 'ប្រវត្តិរូប',
    appearance: 'រូបរាង',
    loading: 'កំពុងផ្ទុក…',
    signedOut: 'ចូលគណនីដើម្បីផ្លាស់ប្តូរការកំណត់របស់អ្នក។',
    logIn: 'ចូលគណនី',
    back: 'ត្រឡប់ទៅគណនីរបស់ខ្ញុំ',
    photoTitle: 'រូបភាពប្រវត្តិរូប',
    photoDescription: 'បង្ហាញនៅលើក្បាលទំព័រ និងទំព័រគណនីរបស់អ្នក។',
    upload: 'បង្ហោះរូបភាព',
    change: 'ប្តូររូបភាព',
    remove: 'លុបចេញ',
    photoHint: 'PNG, JPEG ឬ WebP។ រូបភាពនឹងត្រូវកាត់ជាការ៉េ។',
    photoSaved: 'បានធ្វើបច្ចុប្បន្នភាពរូបភាព។',
    photoRemoved: 'បានលុបរូបភាព។',
    photoError: 'មិនអាចធ្វើបច្ចុប្បន្នភាពរូបភាពបានទេ។ សូមសាកល្បងរូបភាពផ្សេង។',
    photoTooBig: 'ឯកសារធំពេក។ សូមជ្រើសរើសរូបភាពតូចជាង 10 MB។',
    detailsTitle: 'ព័ត៌មានផ្ទាល់ខ្លួន',
    detailsDescription: 'ឈ្មោះរបស់អ្នកបង្ហាញនៅលើប្រវត្តិរូប និងក្នុងម៉ឺនុយ។',
    name: 'ឈ្មោះបង្ហាញ',
    nameHint: 'រហូតដល់ 64 តួអក្សរ។',
    nameRequired: 'សូមបញ្ចូលឈ្មោះ។',
    email: 'អ៊ីមែល',
    emailHint: 'អ៊ីមែលរបស់អ្នកប្រើសម្រាប់ចូលគណនី ហើយមិនអាចប្តូរនៅទីនេះបានទេ។',
    discard: 'បោះបង់',
    save: 'រក្សាទុកការផ្លាស់ប្តូរ',
    saving: 'កំពុងរក្សាទុក…',
    saved: 'បានរក្សាទុកការផ្លាស់ប្តូរ។',
    saveError: 'មិនអាចរក្សាទុកការផ្លាស់ប្តូរបានទេ។ សូមសាកល្បងម្តងទៀត។',
    themeTitle: 'រចនាប័ទ្ម',
    themeDescription: 'រចនាប័ទ្មតាមឧបករណ៍របស់អ្នកតាមលំនាំដើម។',
    light: 'ភ្លឺ',
    dark: 'ងងឹត',
    system: 'តាមប្រព័ន្ធ',
    lightHint: 'ផ្ទៃភ្លឺ',
    darkHint: 'ស្រួលភ្នែកពេលងងឹត',
    systemHint: 'តាមឧបករណ៍',
  },
}
type Copy = (typeof copy)[Lang]

const MAX_NAME = 64
const MAX_SOURCE_BYTES = 10 * 1024 * 1024

export interface SettingsPageProps {
  lang: Lang
  /** Initially active section id. */
  initialSection?: SectionId
  className?: string
}

function initialsOf(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'U'
  )
}

/** Centre-crop and scale an image to a small square so uploads stay tiny. */
async function toSquareImage(file: File, size = 256): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()
  // Browsers without WebP encoding fall back to PNG, which the server also accepts.
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86))
  if (!blob) throw new Error('Could not encode image')
  return blob
}

function Notice({ tone, children }: { tone: 'ok' | 'error'; children: React.ReactNode }) {
  return (
    <p
      role={tone === 'ok' ? 'status' : 'alert'}
      className={cn('flex items-center gap-1.5 text-sm', tone === 'ok' ? 'text-fd-success' : 'text-destructive')}
    >
      {tone === 'ok' && <Check className="size-4" aria-hidden />}
      {children}
    </p>
  )
}

export function SettingsPage({ lang, initialSection = 'profile', className }: SettingsPageProps) {
  const text = copy[lang]
  const session = authClient.useSession()
  const user = session.data?.user
  const [active, setActive] = React.useState<SectionId>(initialSection)

  const sections: { id: SectionId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: text.profile, icon: User },
    { id: 'appearance', label: text.appearance, icon: Palette },
  ]

  if (session.isPending) {
    return (
      <p role="status" className="text-fd-muted-foreground text-sm">
        {text.loading}
      </p>
    )
  }

  if (!user) {
    return (
      <div className="bg-fd-card flex flex-col items-start gap-4 rounded-2xl border p-6">
        <p>{text.signedOut}</p>
        <Button asChild>
          <Link href={localePath(lang, '/account')}>{text.logIn}</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className={cn('bg-fd-card flex min-h-[28rem] flex-col overflow-hidden rounded-2xl border lg:flex-row', className)}>
      {/* Nav rail */}
      <nav className="shrink-0 border-b p-3 lg:w-56 lg:border-r lg:border-b-0" aria-label={text.nav}>
        <div className="flex [scrollbar-width:none] gap-1 overflow-x-auto lg:flex-col lg:overflow-visible [&::-webkit-scrollbar]:hidden">
          {sections.map((section) => {
            const Icon = section.icon
            const isActive = active === section.id
            return (
              <button
                key={section.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActive(section.id)}
                className={cn(
                  'flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                )}
              >
                <Icon className="size-4" />
                {section.label}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Content pane */}
      <div className="flex min-w-0 flex-1 flex-col">
        {active === 'profile' && (
          <ProfileSection
            key={user.id}
            text={text}
            user={{ name: user.name, email: user.email, image: user.image ?? undefined }}
            refetch={() => session.refetch()}
          />
        )}
        {active === 'appearance' && <AppearanceSection text={text} />}
      </div>
    </div>
  )
}

function ProfileSection({
  text,
  user,
  refetch,
}: {
  text: Copy
  user: { name: string; email: string; image?: string }
  refetch: () => unknown
}) {
  const fileInput = React.useRef<HTMLInputElement>(null)
  const [name, setName] = React.useState(user.name)
  const [saving, setSaving] = React.useState(false)
  const [nameNotice, setNameNotice] = React.useState<{ tone: 'ok' | 'error'; message: string }>()
  const [photoBusy, setPhotoBusy] = React.useState(false)
  const [photoNotice, setPhotoNotice] = React.useState<{ tone: 'ok' | 'error'; message: string }>()

  const trimmed = name.trim()
  const dirty = trimmed !== user.name
  const nameError = name.length > 0 && !trimmed ? text.nameRequired : undefined

  async function saveName(event: React.FormEvent) {
    event.preventDefault()
    if (!trimmed) return setNameNotice({ tone: 'error', message: text.nameRequired })
    setSaving(true)
    setNameNotice(undefined)
    try {
      const result = await authClient.updateUser({ name: trimmed })
      if (result.error) throw new Error()
      await refetch()
      setName(trimmed)
      setNameNotice({ tone: 'ok', message: text.saved })
    } catch {
      setNameNotice({ tone: 'error', message: text.saveError })
    } finally {
      setSaving(false)
    }
  }

  async function uploadPhoto(file: File) {
    setPhotoNotice(undefined)
    if (file.size > MAX_SOURCE_BYTES) return setPhotoNotice({ tone: 'error', message: text.photoTooBig })
    setPhotoBusy(true)
    try {
      const blob = await toSquareImage(file)
      const response = await fetch('/api/avatar', {
        method: 'POST',
        headers: { 'Content-Type': blob.type },
        body: blob,
      })
      if (!response.ok) throw new Error()
      await refetch()
      setPhotoNotice({ tone: 'ok', message: text.photoSaved })
    } catch {
      setPhotoNotice({ tone: 'error', message: text.photoError })
    } finally {
      setPhotoBusy(false)
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  async function removePhoto() {
    setPhotoNotice(undefined)
    setPhotoBusy(true)
    try {
      const response = await fetch('/api/avatar', { method: 'DELETE' })
      if (!response.ok) throw new Error()
      await refetch()
      setPhotoNotice({ tone: 'ok', message: text.photoRemoved })
    } catch {
      setPhotoNotice({ tone: 'error', message: text.photoError })
    } finally {
      setPhotoBusy(false)
    }
  }

  return (
    <section className="flex flex-1 flex-col">
      <div className="flex-1 space-y-6 p-6">
        <SectionCard title={text.photoTitle} description={text.photoDescription}>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={photoBusy}
              className="group relative rounded-full disabled:opacity-60"
              aria-label={user.image ? text.change : text.upload}
            >
              <Avatar className="size-20">
                {user.image ? <AvatarImage src={user.image} alt="" /> : null}
                <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">
                  {initialsOf(user.name)}
                </AvatarFallback>
              </Avatar>
              <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <Camera className="size-5" aria-hidden />
              </span>
            </button>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={photoBusy} onClick={() => fileInput.current?.click()}>
                  <Camera />
                  {photoBusy ? text.saving : user.image ? text.change : text.upload}
                </Button>
                {user.image && (
                  <Button size="sm" variant="ghost" disabled={photoBusy} onClick={() => void removePhoto()}>
                    <Trash2 />
                    {text.remove}
                  </Button>
                )}
              </div>
              <p className="text-muted-foreground text-xs">{text.photoHint}</p>
              {photoNotice && <Notice tone={photoNotice.tone}>{photoNotice.message}</Notice>}
            </div>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) void uploadPhoto(file)
              }}
            />
          </div>
        </SectionCard>

        <form id="settings-profile" onSubmit={saveName}>
          <SectionCard title={text.detailsTitle} description={text.detailsDescription}>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="sp-name">{text.name}</Label>
                <Input
                  id="sp-name"
                  value={name}
                  maxLength={MAX_NAME}
                  autoComplete="name"
                  required
                  status={nameError ? 'error' : undefined}
                  aria-describedby="sp-name-hint"
                  onChange={(e) => {
                    setName(e.target.value)
                    setNameNotice(undefined)
                  }}
                />
                <p id="sp-name-hint" className={cn('text-xs', nameError ? 'text-destructive' : 'text-muted-foreground')}>
                  {nameError ?? text.nameHint}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="sp-email">{text.email}</Label>
                <Input id="sp-email" value={user.email} type="email" readOnly disabled aria-describedby="sp-email-hint" />
                <p id="sp-email-hint" className="text-muted-foreground text-xs">
                  {text.emailHint}
                </p>
              </div>
            </div>
          </SectionCard>
        </form>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t p-4">
        {nameNotice && (
          <div className="me-auto">
            <Notice tone={nameNotice.tone}>{nameNotice.message}</Notice>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          type="button"
          disabled={!dirty || saving}
          onClick={() => {
            setName(user.name)
            setNameNotice(undefined)
          }}
        >
          {text.discard}
        </Button>
        <Button size="sm" type="submit" form="settings-profile" disabled={!dirty || !trimmed || saving}>
          {saving ? text.saving : text.save}
        </Button>
      </div>
    </section>
  )
}

function AppearanceSection({ text }: { text: Copy }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const options = [
    { id: 'light', label: text.light, hint: text.lightHint, icon: Sun },
    { id: 'dark', label: text.dark, hint: text.darkHint, icon: Moon },
    { id: 'system', label: text.system, hint: text.systemHint, icon: Monitor },
  ] as const

  return (
    <section className="flex-1 p-6">
      <SectionCard title={text.themeTitle} description={text.themeDescription}>
        <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label={text.themeTitle}>
          {options.map((option) => {
            const selected = mounted && theme === option.id
            const Icon = option.icon
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setTheme(option.id)}
                className={cn(
                  'rounded-xl border p-4 text-left transition-colors',
                  selected ? 'border-primary ring-primary/20 ring-2' : 'hover:bg-accent/60',
                )}
              >
                <Icon className="text-muted-foreground mb-2 size-5" aria-hidden />
                <span className="block text-sm font-medium">{option.label}</span>
                <span className="text-muted-foreground block text-xs">{option.hint}</span>
              </button>
            )
          })}
        </div>
      </SectionCard>
    </section>
  )
}
