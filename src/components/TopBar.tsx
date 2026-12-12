import {BookOpen, History, RefreshCw, Server, ShoppingBag} from 'lucide-react';

export type AppTab = 'kitchen' | 'shopping' | 'history' | 'catalog';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onRefreshCatalog: () => void;
  isRefreshing: boolean;
  shoppingCount: number;
}

const NAV_ITEMS: {id: AppTab; labelGu: string; icon: typeof BookOpen}[] = [
  {id: 'kitchen', labelGu: 'રસોઈ અને સામગ્રી', icon: BookOpen},
  {id: 'shopping', labelGu: 'ખરીદીની યાદી', icon: ShoppingBag},
  {id: 'history', labelGu: 'વાનગી ઇતિહાસ', icon: History},
  {id: 'catalog', labelGu: 'કૅટેલોગ અને GitHub', icon: Server},
];

export function TopBar({
  activeTab,
  onSelectTab,
  onRefreshCatalog,
  isRefreshing,
  shoppingCount,
}: TopBarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-[#F9F9F8]/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('kitchen')}
            className="font-display text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
          >
            ઘરની રસોઈ
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav
            aria-label="મુખ્ય વિભાગો"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-2 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded ${
                    isActive
                      ? 'text-zinc-950 font-semibold'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  <span>{item.labelGu}</span>
                  {item.id === 'shopping' && shoppingCount > 0 && (
                    <span className="ml-1.5 font-mono-tabular text-xs text-emerald-800">
                      ({shoppingCount})
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-emerald-700"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action Button */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onRefreshCatalog}
              disabled={isRefreshing}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 active:scale-[0.98] transition-all inline-flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isRefreshing ? 'તપાસે છે...' : 'યાદી refresh કરો'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="મોબાઇલ નેવિગેશન"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-stone-200"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-emerald-800 font-semibold' : 'text-zinc-500'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">
                  {item.id === 'kitchen'
                    ? 'રસોઈ'
                    : item.id === 'shopping'
                    ? `ખરીદી (${shoppingCount})`
                    : item.id === 'history'
                    ? 'ઇતિહાસ'
                    : 'કૅટેલોગ'}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
