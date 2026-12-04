"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { localePath } from "@/lib/i18n";
import { ProfileMenu, type ProfileMenuKey } from "@/components/blocks/ProfileMenu";

const copy = {
  en: {
    account: "My account",
    courses: "My courses",
    settings: "Settings",
    logout: "Log out",
    open: "Open profile menu",
  },
  km: {
    account: "គណនី",
    courses: "វគ្គសិក្សារបស់ខ្ញុំ",
    settings: "ការកំណត់",
    logout: "ចាកចេញពីគណនី",
    open: "បើកម៉ឺនុយប្រវត្តិរូប",
  },
};

function useLang(lang: string) {
  return lang === "km" ? copy.km : copy.en;
}

/** Nav link shown only to signed-out visitors. */
export function HeaderAccountLink({ lang }: { lang: string }) {
  const session = authClient.useSession();
  const text = useLang(lang);
  if (session.isPending || session.data?.user) return null;

  return (
    <Link
      href={localePath(lang, "/account")}
      className="inline-flex items-center gap-1 p-2 text-sm text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground"
    >
      {text.account}
    </Link>
  );
}

/** Avatar + dropdown shown next to the GitHub icon once signed in. */
export function HeaderProfileMenu({ lang }: { lang: string }) {
  const session = authClient.useSession();
  const router = useRouter();
  const text = useLang(lang);
  const user = session.data?.user;
  if (!user) return null;

  async function onSelect(key: ProfileMenuKey) {
    if (key === "account") router.push(localePath(lang, "/account"));
    else if (key === "courses") router.push(localePath(lang, "/account#courses"));
    else if (key === "settings") router.push(localePath(lang, "/account/settings"));
    else {
      await authClient.signOut();
      router.refresh();
    }
  }

  return (
    <ProfileMenu
      user={{ name: user.name, email: user.email, avatar: user.image ?? undefined }}
      labels={text}
      onSelect={(key) => void onSelect(key)}
    />
  );
}
