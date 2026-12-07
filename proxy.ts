import { createI18nMiddleware } from "fumadocs-core/i18n/middleware";
import { i18n } from "@/lib/i18n";

// Detects the visitor's language and hides the default (/en) prefix.
export default createI18nMiddleware(i18n);

export const config = {
  // skip API routes, Next.js internals and static files (anything with a dot)
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
