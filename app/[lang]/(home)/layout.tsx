import { HomeLayout } from "fumadocs-ui/layouts/home";
import { baseOptions } from "@/lib/layout.shared";
import { AccountHeader } from "@/components/account-header";
import GradientWaves from "@/components/GradientWaves";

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
            githubUrl={options.githubUrl ?? "https://github.com"}
          />
        ),
      }}
    >
      <GradientWaves
        horizonColor="#000000"
        waveColor="#ffffff"
        crestColor="#FFFFFF"
        speed={0.4}
        amplitude={2.5}
        relief={1}
        lightAngle={120}
        mouseInteraction
        swellOnClick
        lightMode={false}
        waveScale={0.6}
        waveRatio={0.9}
        swell={35}
        turbulence={20}
        tilt={64}
        zoom={1}
        height={5.5}
        fogDepth={15}
        sheen={0}
        brightness={1}
        opacity={1}
        grain={0.2}
        quality="medium"
        intro
        parallaxStrength={0.5}
        mouseStrength={0.6}
        paused={false}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          width: "100vw",
          height: "100dvh",
          pointerEvents: "none",
        }}
      />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
    </HomeLayout>
  );
}
