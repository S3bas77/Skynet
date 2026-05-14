import type { FC, ReactNode } from 'react';
import { useAppSelector } from '../../store/hooks';
import { Button } from '../ui/Button';

interface TopbarProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}

const avatarLetters = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export const Topbar: FC<TopbarProps> = ({ title, subtitle, actions }) => {
  const user = useAppSelector((state) => state.auth.user);

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-sm px-4 py-3 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-slate-500 max-w-2xl">{subtitle}</p> : null}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-3">
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            <span>👋</span>
            <span>Hola, {user?.name ? user.name.split(' ')[0] : 'Usuario'}</span>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="rounded-xl">🔍</Button>
            <Button variant="ghost" size="sm" className="rounded-xl">🔔</Button>
            <Button variant="ghost" size="sm" className="rounded-xl">🔄</Button>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 font-semibold text-sm">
              {avatarLetters(user?.name ?? 'US')}
            </div>
          </div>

          {actions ? <div className="flex items-center">{actions}</div> : null}
        </div>
      </div>
    </header>
  );
};
