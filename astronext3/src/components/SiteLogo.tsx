import logoHeaderLockup from '@/assets/logos/logo-header-lockup.svg';
import logoOnDark from '@/assets/logos/logo-on-dark.svg';
import { SITE_HEADING } from '@/content/siteCopy';
import type { LogoTheme } from '@/content/logoThemes';
import { imageSrc } from '@/lib/imageSrc';

/** Header: horizontal lockup. Footer: full brand lockup. On-dark nav: white mark. */
const LOGO_SRC: Record<LogoTheme, string> = {
  light: imageSrc(logoHeaderLockup),
  'on-dark': imageSrc(logoOnDark),
  purple: imageSrc(logoHeaderLockup),
  gold: imageSrc(logoHeaderLockup),
  footer: imageSrc(logoHeaderLockup),
};

type SiteLogoProps = {
  compact?: boolean;
  variant?: 'default' | 'phone' | 'footer' | 'compact';
  theme?: LogoTheme;
  priority?: boolean;
};

export default function SiteLogo({
  compact = false,
  variant = 'default',
  theme = 'light',
  priority = false,
}: SiteLogoProps) {
  const isFooter = variant === 'footer';
  const resolvedTheme = isFooter ? (theme ?? 'footer') : theme;
  const src = LOGO_SRC[resolvedTheme];
  const isHeader = !isFooter && variant !== 'phone';

  return (
    <div
      className={[
        'site-logo',
        `site-logo--${variant}`,
        `site-logo--theme-${resolvedTheme}`,
        isHeader ? 'site-logo--header' : '',
        compact ? 'site-logo--compact' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <img
        src={src}
        alt={`Astronext.ai — ${SITE_HEADING}`}
        className="site-logo-img"
        width={isFooter ? 216 : 280}
        height={isFooter ? 108 : 72}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
      />
    </div>
  );
}
