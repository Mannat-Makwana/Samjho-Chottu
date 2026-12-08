import type { ButtonHTMLAttributes, ReactNode } from 'react';
import type { Lang } from '../types';
import { t } from '../i18n';

type Variant = 'primary' | 'soft' | 'ghost' | 'danger';
const VARIANT: Record<Variant, string> = {
  primary: 'bg-leaf-700 text-white active:bg-leaf-800',
  soft: 'bg-leaf-100 text-leaf-900 active:bg-leaf-200',
  ghost: 'bg-white text-stone-800 border border-stone-300 active:bg-stone-100',
  danger: 'bg-red-50 text-red-800 border border-red-200 active:bg-red-100',
};

export function Button({ variant = 'primary', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...rest}
      className={`min-h-12 rounded-xl px-4 py-2.5 text-base font-semibold transition-colors disabled:opacity-40 ${VARIANT[variant]} ${className}`}
    />
  );
}

export function Sheet({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-stone-900/30" role="dialog" aria-modal="true">
      <div className="sheet-in max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl">
        {children}
      </div>
    </div>
  );
}

export function Badge({ approved, lang }: { approved: boolean; lang: Lang }) {
  return approved ? (
    <span className="shrink-0 rounded-full bg-leaf-100 px-2 py-0.5 text-xs font-semibold text-leaf-800">{t('approved', lang)}</span>
  ) : (
    <span className="shrink-0 rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">{t('draft', lang)}</span>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-stone-200 bg-white p-4 ${className}`}>{children}</div>;
}
