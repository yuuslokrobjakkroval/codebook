import { HomeLayout } from "fumadocs-ui/layouts/home";
import { baseOptions, githubUrl } from "@/lib/layout.shared";
import { AccountHeader } from "@/components/account-header";

export default async function Layout({
  params,
  children,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const options = baseOptions(lang);
  return (
    <HomeLayout
      {...options}
      nav={{
        ...options.nav,
        component: (
          <AccountHeader
            githubUrl={githubUrl}
          />
        ),
      }}
    >
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        {children}
      </div>
    </HomeLayout>
  );
}
