'use client'

import * as React from 'react'
import { BookOpen, LogOut, Settings, UserRound } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu'

interface User {
  name: string
  email: string
  avatar?: string
}

export type ProfileMenuKey = 'account' | 'courses' | 'settings' | 'logout'

export interface ProfileMenuProps {
  user: User
  /** Visible text for each item, so the menu can be translated. */
  labels?: Partial<Record<ProfileMenuKey | 'open', string>>
  /** Custom trigger. Receives the resolved user + computed initials. When
   *  omitted, a default avatar button is rendered. */
  trigger?: (ctx: { user: User; initials: string }) => React.ReactNode
  onSelect?: (key: ProfileMenuKey) => void
}

const defaultLabels = {
  open: 'Open profile menu',
  account: 'My account',
  courses: 'My courses',
  settings: 'Settings',
  logout: 'Log out',
}

export function ProfileMenu({ user, labels, trigger, onSelect }: ProfileMenuProps) {
  const text = { ...defaultLabels, ...labels }
  const initials = React.useMemo(() => {
    const parts = user.name.trim().split(/\s+/).slice(0, 2)
    return parts.map((p) => p[0]?.toUpperCase()).join('') || 'U'
  }, [user.name])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {trigger ? (
          trigger({ user, initials })
        ) : (
          <button
            type="button"
            className="hover:bg-fd-accent flex size-9 items-center justify-center rounded-full transition-colors"
            aria-label={text.open}
          >
            <Avatar className="size-8">
              {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback>
            </Avatar>
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60" align="end" sideOffset={8}>
        <DropdownMenuLabel className="p-0 font-normal">
          <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
            <Avatar className="size-9">
              {user.avatar ? <AvatarImage src={user.avatar} alt={user.name} /> : null}
              <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left leading-tight">
              <span className="truncate text-sm font-semibold">{user.name}</span>
              <span className="text-muted-foreground truncate text-xs">{user.email}</span>
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onSelect={() => onSelect?.('account')}>
            <UserRound className="size-4" />
            {text.account}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect?.('courses')}>
            <BookOpen className="size-4" />
            {text.courses}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onSelect?.('settings')}>
            <Settings className="size-4" />
            {text.settings}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onSelect?.('logout')}>
          <LogOut className="size-4" />
          {text.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
