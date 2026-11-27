import { useState } from 'react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';

interface RoleHeroBannerProps {
  accent: 'cobalt' | 'teal' | 'indigo';
  kicker: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  fallbackIcon: ReactNode;
  primaryAction?: {
    label: string;
    icon?: ReactNode;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    icon?: ReactNode;
    onClick: () => void;
  };
}

const THEME_CLASSES = {
  cobalt: {
    container: 'bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 border-blue-900/50',
    scrim: 'bg-gradient-to-r from-indigo-900 via-indigo-900/45 to-transparent',
    kicker: 'text-sky-300',
    primaryBtn: 'bg-blue-500 hover:bg-blue-400 text-white shadow-lg shadow-blue-950/40',
    secondaryBtn: 'bg-white/10 hover:bg-white/20 text-white border border-white/20',
    fallbackBg: 'bg-gradient-to-br from-blue-800 to-indigo-950',
  },
  teal: {
    container: 'bg-gradient-to-br from-slate-900 via-teal-950 to-emerald-900 border-teal-900/50',
    scrim: 'bg-gradient-to-r from-emerald-900 via-emerald-900/45 to-transparent',
    kicker: 'text-teal-300',
    primaryBtn: 'bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold shadow-lg shadow-teal-950/40',
    secondaryBtn: 'bg-white/10 hover:bg-white/20 text-white border border-white/20',
    fallbackBg: 'bg-gradient-to-br from-teal-800 to-emerald-950',
  },
  indigo: {
    container: 'bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-900 border-indigo-900/50',
    scrim: 'bg-gradient-to-r from-violet-900 via-violet-900/45 to-transparent',
    kicker: 'text-violet-300',
    primaryBtn: 'bg-violet-500 hover:bg-violet-400 text-white shadow-lg shadow-violet-950/40',
    secondaryBtn: 'bg-white/10 hover:bg-white/20 text-white border border-white/20',
    fallbackBg: 'bg-gradient-to-br from-indigo-800 to-violet-950',
  },
};

export function RoleHeroBanner({
  accent,
  kicker,
  title,
  description,
  imageSrc,
  imageAlt,
  fallbackIcon,
  primaryAction,
  secondaryAction,
}: RoleHeroBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = THEME_CLASSES[accent];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-2xl border overflow-hidden shadow-sm ${theme.container}`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-4">
          <div className="space-y-2">
            <p className={`text-xs font-semibold tracking-wide ${theme.kicker}`}>{kicker}</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance]">
              {title}
            </h1>
            <p className="text-sm text-slate-200/90 max-w-xl leading-relaxed">{description}</p>
          </div>

          {(primaryAction || secondaryAction) && (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {primaryAction && (
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={primaryAction.onClick}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${theme.primaryBtn}`}
                >
                  {primaryAction.icon}
                  {primaryAction.label}
                </motion.button>
              )}
              {secondaryAction && (
                <motion.button
                  type="button"
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={secondaryAction.onClick}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-xl transition-colors whitespace-nowrap shrink-0 ${theme.secondaryBtn}`}
                >
                  {secondaryAction.icon}
                  {secondaryAction.label}
                </motion.button>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 relative min-h-[190px] lg:min-h-[230px] overflow-hidden">
          {!imgFailed ? (
            <>
              <img
                src={imageSrc}
                alt={imageAlt}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover lg:absolute lg:inset-0"
              />
              <div className={`hidden lg:block absolute inset-0 ${theme.scrim}`} />
              <div className="lg:hidden absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
            </>
          ) : (
            <div
              className={`w-full h-full flex flex-col items-center justify-center p-6 text-white/80 ${theme.fallbackBg}`}
            >
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm">{fallbackIcon}</div>
              <p className="text-xs font-medium mt-3 text-white/90">{kicker}</p>
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
}
