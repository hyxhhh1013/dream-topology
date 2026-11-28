import { useState, useEffect, lazy, Suspense } from 'react';
import { Mic, Network, BookOpen, Settings, Sun, Moon, Sparkles, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import CaptureView from './views/CaptureView';
import './App.css';

const TopologyView = lazy(() => import('./views/TopologyView'));
const InsightsView = lazy(() => import('./views/InsightsView'));
const SettingsView = lazy(() => import('./views/SettingsView'));
const TarotView = lazy(() => import('./views/TarotView'));

const THEME_STORAGE_KEY = 'dreamtop_theme_v2';

function ViewLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3.5 text-xs font-mono-tech uppercase tracking-[0.18em] text-indigo-500/80 dark:text-violet-300/75">
      <div className="relative w-10 h-10 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-indigo-400/25 border-t-indigo-400 animate-spin" />
        <Sparkles size={14} className="text-violet-400" />
      </div>
      <span>Syncing Dream Canvas...</span>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('capture');
  // Default to Nocturnal Astral dark mode — the native mood for dream exploration
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const [toast, setToast] = useState<{ message: string; visible: boolean }>({ message: '', visible: false });
  const [dreamData, setDreamData] = useState<any>(null);
  const [showTarot, setShowTarot] = useState(false);
  const [isMobileNavVisible, setIsMobileNavVisible] = useState(true);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDarkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDarkMode]);

  useEffect(() => {
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const isMobile = () => window.innerWidth < 768;
    const isTouchDevice = () => window.matchMedia('(hover: none) and (pointer: coarse)').matches;

    const showAndScheduleHide = () => {
      if (!isMobile() || !isTouchDevice()) {
        setIsMobileNavVisible(true);
        return;
      }
      setIsMobileNavVisible(true);
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setIsMobileNavVisible(false), 2600);
    };

    const handleResize = () => {
      if (!isMobile() || !isTouchDevice()) setIsMobileNavVisible(true);
      else showAndScheduleHide();
    };

    showAndScheduleHide();
    window.addEventListener('scroll', showAndScheduleHide, { passive: true });
    window.addEventListener('touchstart', showAndScheduleHide, { passive: true });
    window.addEventListener('touchmove', showAndScheduleHide, { passive: true });
    window.addEventListener('click', showAndScheduleHide);
    window.addEventListener('resize', handleResize);

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      window.removeEventListener('scroll', showAndScheduleHide);
      window.removeEventListener('touchstart', showAndScheduleHide);
      window.removeEventListener('touchmove', showAndScheduleHide);
      window.removeEventListener('click', showAndScheduleHide);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  const showToast = (message: string) => {
    setToast({ message, visible: true });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, visible: false }));
    }, 2800);
  };

  return (
    <div
      className={`relative min-h-screen transition-colors duration-500 ${
        isDarkMode ? 'bg-[#070913] text-slate-100' : 'bg-[#F5F4FB] text-[#161829]'
      } overflow-x-hidden pb-24 md:pb-0 selection:bg-violet-500/30`}
    >
      {/* 全局 Toast 提示 */}
      <AnimatePresence>
        {toast.visible && (
          <motion.div
            initial={{ opacity: 0, y: -32, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            className="fixed top-6 left-0 right-0 z-[100] flex justify-center px-4 pointer-events-none"
          >
            <div className="flex items-center gap-2 bg-[#121526]/92 dark:bg-white/95 text-white dark:text-[#0B0D18] backdrop-blur-xl px-5 py-2.5 rounded-full shadow-[0_12px_36px_rgba(0,0,0,0.28)] font-semibold text-xs sm:text-sm border border-violet-400/25 dark:border-black/10">
              <Sparkles size={14} className="text-violet-400 dark:text-indigo-600 shrink-0" />
              <span>{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showTarot && (
          <Suspense fallback={<ViewLoader />}>
            <TarotView
              onBack={() => setShowTarot(false)}
              dreamText={dreamData?.dreamText}
              emotion={dreamData?.analysis?.emotion}
            />
          </Suspense>
        )}
      </AnimatePresence>

      {/* 沉浸式星轨极光背景 */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute inset-0 astral-grid opacity-70 dark:opacity-100" />
        <div
          className={`absolute top-[-14%] left-[-8%] w-[52vw] h-[52vw] max-w-[680px] max-h-[680px] ${
            isDarkMode ? 'bg-violet-600/22' : 'bg-violet-400/18'
          } blur-[130px] rounded-full animate-blob`}
        />
        <div
          className={`absolute top-[18%] right-[-14%] w-[48vw] h-[48vw] max-w-[640px] max-h-[640px] ${
            isDarkMode ? 'bg-indigo-500/20' : 'bg-sky-400/16'
          } blur-[140px] rounded-full animate-blob animation-delay-2000`}
        />
        <div
          className={`absolute bottom-[-18%] left-[18%] w-[44vw] h-[44vw] max-w-[560px] max-h-[560px] ${
            isDarkMode ? 'bg-fuchsia-500/12' : 'bg-rose-300/14'
          } blur-[140px] rounded-full animate-blob animation-delay-4000`}
        />
      </div>

      {/* 移动端顶部快捷区（桌面端收归左侧导航栏底部，彻底消除右上角拥挤） */}
      <div className="fixed top-4 right-4 z-50 flex md:hidden items-center gap-2">
        <a
          href="https://hyxhhh.site/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 h-9 px-3 rounded-full glass-panel text-[11px] font-mono-tech tracking-wider text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-violet-300 transition-colors"
          title="访问作者个人门户 hyxhhh.site"
        >
          <span>奕轩.Dev</span>
          <ArrowUpRight size={11} className="opacity-75" />
        </a>
        <motion.button
          whileTap={{ scale: 0.94 }}
          onClick={toggleTheme}
          className="w-9 h-9 rounded-full glass-panel flex items-center justify-center transition-colors cursor-pointer"
          aria-label={isDarkMode ? '切换浅色晨雾主题' : '切换暗夜星轨主题'}
        >
          {isDarkMode ? <Sun size={16} className="text-amber-300" /> : <Moon size={16} className="text-indigo-600" />}
        </motion.button>
      </div>

      {/* 主视图区域 */}
      <div className="md:pl-24 w-full min-h-screen flex justify-center">
        <main className="relative z-10 w-full max-w-md md:max-w-3xl lg:max-w-5xl pt-16 md:pt-10 px-4 sm:px-6 pb-8 md:pb-10">
          <AnimatePresence mode="wait">
            {activeTab === 'capture' && (
              <motion.div
                key="capture"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <CaptureView
                  onGenerate={(data) => {
                    if (data) setDreamData(data);
                    setActiveTab('topology');
                    showToast('解析完成，已绘制潜意识拓扑网络');
                  }}
                />
              </motion.div>
            )}
            {activeTab === 'topology' && (
              <motion.div
                key="topology"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <Suspense fallback={<ViewLoader />}>
                  <TopologyView
                    onBack={() => setActiveTab('capture')}
                    analysisData={dreamData?.analysis}
                    onOpenTarot={() => setShowTarot(true)}
                  />
                </Suspense>
              </motion.div>
            )}
            {activeTab === 'insights' && (
              <motion.div
                key="insights"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <Suspense fallback={<ViewLoader />}>
                  <InsightsView dreamData={dreamData} />
                </Suspense>
              </motion.div>
            )}
            {activeTab === 'settings' && (
              <motion.div
                key="settings"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <Suspense fallback={<ViewLoader />}>
                  <SettingsView />
                </Suspense>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* 极简星轨导航栏（移动端底部悬浮 Dock · 桌面端左侧轨道） */}
      <nav
        aria-label="主导航"
        className={`fixed z-50 transition-all duration-300 glass-panel
          bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md py-2 px-3 rounded-2xl
          md:rounded-none md:top-0 md:bottom-0 md:left-0 md:translate-x-0 md:w-24 md:h-screen md:py-7 md:px-0 md:border-t-0 md:border-b-0 md:border-l-0 md:flex md:flex-col md:items-center md:justify-between
          ${isMobileNavVisible ? 'translate-y-0 opacity-100' : 'translate-y-[115%] opacity-0 pointer-events-none'}
          md:translate-y-0 md:opacity-100 md:pointer-events-auto`}
      >
        {/* 桌面端顶部品牌徽标 */}
        <button
          type="button"
          onClick={() => setActiveTab('capture')}
          className="hidden md:flex flex-col items-center gap-1.5 group cursor-pointer"
          title="梦境拓扑 DreamTop"
        >
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-sky-400 p-[1px] shadow-[0_8px_24px_rgba(99,102,241,0.35)] group-hover:scale-105 transition-transform">
            <div className="w-full h-full rounded-[15px] bg-[#0B0E1D] flex items-center justify-center">
              <Sparkles size={18} className="text-violet-300" />
            </div>
          </div>
          <span className="text-[9px] font-mono-tech tracking-[0.2em] text-slate-400 uppercase">DREAM</span>
        </button>

        {/* 四个主导航按钮 */}
        <div className="w-full max-w-md mx-auto md:max-w-none md:mx-0 flex md:flex-col justify-between md:justify-center items-center relative gap-1 md:gap-5">
          <NavItem
            icon={<Mic size={20} />}
            label="捕梦"
            isActive={activeTab === 'capture'}
            onClick={() => setActiveTab('capture')}
          />
          <NavItem
            icon={<Network size={20} />}
            label="拓扑"
            isActive={activeTab === 'topology'}
            onClick={() => setActiveTab('topology')}
          />
          <NavItem
            icon={<BookOpen size={20} />}
            label="洞察"
            isActive={activeTab === 'insights'}
            onClick={() => setActiveTab('insights')}
          />
          <NavItem
            icon={<Settings size={20} />}
            label="设置"
            isActive={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
          />
        </div>

        {/* 桌面端底部控制区（主题切换 + 作者主站回链） */}
        <div className="hidden md:flex flex-col items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] hover:bg-indigo-500/12 dark:hover:bg-violet-500/20 border border-slate-900/8 dark:border-white/10 flex items-center justify-center transition-colors cursor-pointer"
            aria-label={isDarkMode ? '切换浅色晨雾主题' : '切换暗夜星轨主题'}
            title={isDarkMode ? '切换晨雾模式' : '切换暗夜模式'}
          >
            {isDarkMode ? <Sun size={16} className="text-amber-300" /> : <Moon size={16} className="text-indigo-600" />}
          </motion.button>
          <a
            href="https://hyxhhh.site/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex flex-col items-center gap-0.5 text-[9px] font-mono-tech tracking-wider text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-violet-300 transition-colors"
            title="访问作者个人门户 hyxhhh.site"
          >
            <ArrowUpRight size={12} />
            <span>奕轩</span>
          </a>
        </div>
      </nav>
    </div>
  );
}

function NavItem({
  icon,
  label,
  isActive,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center w-16 py-1.5 rounded-xl transition-all duration-300 cursor-pointer group ${
        isActive
          ? 'text-indigo-600 dark:text-violet-300'
          : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
      }`}
    >
      {isActive && (
        <motion.div
          layoutId="nav-pill"
          className="absolute inset-0 rounded-xl bg-indigo-500/10 dark:bg-violet-500/18 border border-indigo-500/20 dark:border-violet-400/25"
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        />
      )}
      <div className={`relative z-10 mb-0.5 transition-transform duration-300 ${isActive ? 'scale-105' : 'group-hover:scale-105'}`}>
        {icon}
      </div>
      <span className={`relative z-10 text-[10px] font-semibold tracking-wider ${isActive ? 'opacity-100' : 'opacity-75'}`}>
        {label}
      </span>
    </button>
  );
}

export default App;
