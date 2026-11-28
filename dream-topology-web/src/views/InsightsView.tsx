import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, TrendingUp, Sparkles, ChevronRight, CalendarDays, X, Search, Filter } from 'lucide-react';
import SymbolDictionaryView from './SymbolDictionaryView';
import JournalDetailView from './JournalDetailView';
import DreamCalendarView from './DreamCalendarView';
import MeditationView from './MeditationView';

export default function InsightsView({ dreamData }: { dreamData?: any }) {
  const [activeTab, setActiveTab] = useState<'stats' | 'journal'>('stats');
  const [showDictionary, setShowDictionary] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showMeditation, setShowMeditation] = useState(false);
  const [selectedJournal, setSelectedJournal] = useState<any>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<any>(null);
  const [showGuide, setShowGuide] = useState(false);
  
  const [allDreams, setAllDreams] = useState<any[]>([]);
  const [isLoadingDreams, setIsLoadingDreams] = useState(true);

  const [recentSymbols, setRecentSymbols] = useState<any[]>([]);
  // Search & filter state for journal tab
  const [searchQuery, setSearchQuery] = useState('');
  const [emotionFilter, setEmotionFilter] = useState<string>('all');

  const filteredDreams = useMemo(() => {
    let result = allDreams;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(d =>
        (d.title && d.title.toLowerCase().includes(q)) ||
        (d.content && d.content.toLowerCase().includes(q)) ||
        (d.tags && d.tags.some((t: string) => t.toLowerCase().includes(q)))
      );
    }
    if (emotionFilter !== 'all') {
      result = result.filter(d => d.emotion === emotionFilter);
    }
    return result;
  }, [allDreams, searchQuery, emotionFilter]);

  const archetypeConfidence = dreamData?.analysis?.scientific_basis?.confidence;
  const archetypeConfidencePct = (() => {
    if (typeof archetypeConfidence !== 'number' || Number.isNaN(archetypeConfidence)) return undefined;
    const raw = archetypeConfidence <= 1 ? archetypeConfidence * 100 : archetypeConfidence;
    return Math.max(0, Math.min(100, Math.round(raw)));
  })();

  // Fetch all dreams for the list view
  useEffect(() => {
    async function fetchDreams() {
      try {
        setIsLoadingDreams(true);
        const { getUserDreams } = await import('../services/api');
        const dreams = await getUserDreams();
        setAllDreams(dreams);
      } catch (e) {
        console.error("Failed to fetch dreams", e);
      } finally {
        setIsLoadingDreams(false);
      }
    }
    if (activeTab === 'journal') {
      fetchDreams();
    }
  }, [activeTab]);

  // Fetch recent symbols for the stats view
  useEffect(() => {
    async function fetchSymbols() {
      try {
        const { fetchDreamSymbols } = await import('../services/api');
        const symbols = await fetchDreamSymbols();
        setRecentSymbols(symbols.slice(0, 2)); // Only take top 2 for the dashboard
      } catch (e) {
        console.error("Failed to fetch symbols", e);
      }
    }
    if (activeTab === 'stats') {
      fetchSymbols();
    }
  }, [activeTab]);

  // Dynamic meditation guide based on emotion
  const getMeditationGuide = () => {
    if (!dreamData || !dreamData.analysis || !dreamData.analysis.emotion) {
      return {
        title: "睡前 10 分钟降噪冥想",
        desc: "针对你近期的「高频应激梦境」",
        type: "relax"
      };
    }

    const emotion = dreamData.analysis.emotion.toUpperCase();
    if (['FEAR', 'ANXIETY', 'STRESS'].includes(emotion)) {
      return {
        title: "4-7-8 深度安神呼吸法",
        desc: "有效降低自主神经系统唤醒水平，缓解梦魇带来的躯体紧张。",
        type: "breathe"
      };
    } else if (['ANGER', 'FRUSTRATION'].includes(emotion)) {
      return {
        title: "情绪释放可视化冥想",
        desc: "通过意象引导，将潜意识中被压抑的愤怒转化为具象的能量流排出体外。",
        type: "release"
      };
    } else if (['SADNESS', 'GRIEF', 'MELANCHOLY'].includes(emotion)) {
      return {
        title: "内在孩童拥抱练习",
        desc: "针对梦境中展现的失落感，提供温柔的心理抚慰与自我慈悲。",
        type: "comfort"
      };
    } else {
      return {
        title: "睡前 10 分钟潜意识锚定",
        desc: "巩固你在梦境中获得的积极力量，为今晚的深度睡眠设定良好意图。",
        type: "anchor"
      };
    }
  };

  const guideData = getMeditationGuide();

  useEffect(() => {
    const saved = localStorage.getItem('dream_topology_guide_push');
    if (saved !== null) {
      setShowGuide(JSON.parse(saved));
    }
    
    // Listen for storage events in case it's changed in another tab/component
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dream_topology_guide_push' && e.newValue !== null) {
        setShowGuide(JSON.parse(e.newValue));
      }
    };
    
    // Also set up an interval to poll just in case (simple cross-component sync for hackathon)
    const interval = setInterval(() => {
      const current = localStorage.getItem('dream_topology_guide_push');
      if (current !== null && JSON.parse(current) !== showGuide) {
        setShowGuide(JSON.parse(current));
      }
    }, 1000);

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [showGuide]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col h-full gap-4 pb-16 sm:pb-10"
    >
      <header className="flex justify-between items-end mb-2">
        <div className="space-y-1">
          <div className="text-[10px] font-mono-tech uppercase tracking-[0.18em] text-indigo-500 dark:text-violet-300">
            INSIGHTS // SUBCONSCIOUS ARCHIVE
          </div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-white transition-colors">
            潜意识洞察
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm transition-colors">
            回顾你的意象词典、梦境档案与心理原型走势
          </p>
        </div>
      </header>

      {/* 顶部标签切换 */}
      <div className="relative flex p-1 glass-panel rounded-2xl">
        <motion.div
          layoutId="insightsTabIndicator"
          className="absolute inset-y-1 w-[calc(50%-4px)] bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl shadow-[0_4px_14px_rgba(99,102,241,0.3)]"
          initial={false}
          animate={{ x: activeTab === 'stats' ? 0 : '100%' }}
          transition={{ type: 'spring', stiffness: 460, damping: 36 }}
        />
        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`relative z-10 flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
            activeTab === 'stats' ? 'text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          数据统计
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('journal')}
          className={`relative z-10 flex-1 py-2 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
            activeTab === 'journal' ? 'text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
          }`}
        >
          梦境日记
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'stats' ? (
          <motion.div 
            key="stats"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col gap-4 sm:gap-6"
          >
            {/* 核心统计卡片 */}
            <section className="grid grid-cols-2 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col gap-2.5 group transition-all hover:border-violet-400/35">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/12 border border-indigo-400/20 flex items-center justify-center text-indigo-500 dark:text-sky-300 group-hover:scale-105 transition-transform">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  {recentSymbols.length === 0 && (
                    <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/8 text-slate-400">
                      示例基线
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-mono-tech text-slate-400 uppercase tracking-widest">月度高频符号</p>
                  <p className="text-base sm:text-xl font-bold text-slate-900 dark:text-white mt-1 truncate" title={recentSymbols.length > 0 ? recentSymbols.map(s => s.name).join(' / ') : '迷宫 / 坠落'}>
                    {recentSymbols.length > 0 
                      ? recentSymbols.map(s => s.name).join(' / ') 
                      : '迷宫 / 坠落'}
                  </p>
                </div>
              </div>
              <div className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-5 flex flex-col gap-2.5 group transition-all hover:border-violet-400/35">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-violet-500/12 border border-violet-400/20 flex items-center justify-center text-violet-500 dark:text-violet-300 group-hover:scale-105 transition-transform">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  {!dreamData?.analysis?.overall_archetype && (
                    <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded-full bg-slate-900/5 dark:bg-white/8 text-slate-400">
                      示例基线
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-mono-tech text-slate-400 uppercase tracking-widest">主导心理原型</p>
                  <p className="text-base sm:text-xl font-bold text-slate-900 dark:text-white mt-1 flex items-baseline">
                    <span className="truncate" title={dreamData && dreamData.analysis && dreamData.analysis.overall_archetype ? dreamData.analysis.overall_archetype : '阿尼玛'}>
                      {dreamData && dreamData.analysis && dreamData.analysis.overall_archetype
                        ? dreamData.analysis.overall_archetype.split('（')[0].split('(')[0]
                        : '阿尼玛'}
                    </span>
                    <span className="text-xs sm:text-sm font-mono-tech text-indigo-500 dark:text-violet-300 ml-2 shrink-0">{archetypeConfidencePct ?? 45}%</span>
                  </p>
                </div>
              </div>
            </section>

            {/* 符号百科列表 */}
            <section className="flex flex-col gap-3 sm:gap-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white transition-colors">最近解析的符号</h2>
                <button 
                  onClick={() => setShowDictionary(true)}
                  className="text-[10px] sm:text-xs text-apple-blue font-bold hover:opacity-80 transition-opacity"
                >
                  查看全部
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-stretch">
                {recentSymbols.length > 0 ? (
                  recentSymbols.map((symbol: any, idx: number) => (
                    <SymbolCard 
                      key={idx}
                      icon={"🔮"} // Placeholder since category isn't in db currently
                      name={symbol.name} 
                      archetype={symbol.universal_meaning.split('。')[0] || symbol.universal_meaning.substring(0, 15)} 
                      count={1} 
                      trend="up"
                      desc={symbol.universal_meaning}
                      onClick={() => setSelectedSymbol({
                        icon: "🔮",
                        name: symbol.name,
                        archetype: symbol.universal_meaning.split('。')[0] || symbol.universal_meaning.substring(0, 15),
                        desc: symbol.universal_meaning.split('。').slice(0, 2).join('。') + '。', // 基本含义取前两句话
                        count: 1,
                        trend: 'up',
                        fullAnalysis: symbol.universal_meaning, // 深度分析保留完整段落
                        cultureTag: symbol.culture_tag,
                        symbolEmotion: symbol.emotion || symbol.symbol_emotion
                      })}
                    />
                  ))
                ) : (
                  <div className="col-span-1 md:col-span-2 py-8 px-6 rounded-3xl border border-dashed border-indigo-500/20 dark:border-violet-400/20 bg-slate-900/[0.02] dark:bg-white/[0.02] flex flex-col items-center justify-center text-center gap-2">
                    <Sparkles size={18} className="text-violet-400/70" />
                    <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">暂无个人符号记录</p>
                    <p className="text-[11px] text-slate-400">前往左侧「捕梦」页输入或选择示例梦境完成一次解析，你的专属符号库会自动沉淀在这里。</p>
                  </div>
                )}
              </div>
            </section>

            {/* 自愈指南推送 */}
            {showGuide && (
              <section className="mt-1">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4 transition-colors">专属自愈指南</h2>
                <motion.div 
                  whileHover={{ scale: 1.01 }}
                  className="glass-panel rounded-2xl sm:rounded-3xl p-4 sm:p-6 relative overflow-hidden transition-colors border border-apple-purple/30 shadow-sm dark:shadow-none bg-white/90 dark:bg-transparent"
                >
                  <div className="absolute top-0 right-0 w-24 sm:w-32 h-24 sm:h-32 bg-apple-purple/20 blur-3xl rounded-full" />
                  
                  <div className="relative z-10 flex flex-col gap-3 sm:gap-4">
                    <div className="flex items-center gap-2.5 sm:gap-3">
                      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-br from-apple-purple to-apple-blue text-white flex items-center justify-center shadow-lg shadow-apple-purple/40">
                        <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-gray-900 dark:text-white transition-colors text-sm sm:text-base truncate">{guideData.title}</h3>
                        <p className="text-[10px] sm:text-xs text-gray-600 dark:text-gray-400 transition-colors font-medium mt-0.5 pr-2 truncate sm:whitespace-normal">{guideData.desc}</p>
                      </div>
                    </div>
                    
                    <button 
                      type="button"
                      onClick={() => setShowMeditation(true)}
                      className="w-full py-3 sm:py-3.5 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 hover:brightness-110 text-white rounded-xl sm:rounded-2xl font-semibold text-xs sm:text-sm tracking-wide transition-all active:scale-[0.985] flex items-center justify-center gap-2 shadow-[0_10px_24px_-6px_rgba(99,102,241,0.5)] cursor-pointer"
                    >
                      开始今日练习 <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </section>
            )}
          </motion.div>
        ) : (
          <motion.div 
            key="journal"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col gap-3 sm:gap-4"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white transition-colors">所有记录</h2>
                <button
                  onClick={() => setShowCalendar(true)}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/75 dark:bg-white/10 border border-black/10 dark:border-white/12 backdrop-blur flex items-center justify-center text-gray-700 dark:text-white/90 hover:bg-white hover:dark:bg-white/14 transition-colors"
                >
                  <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
              </div>
              {/* Search & Filter Bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="搜索梦境标题、内容或标签..."
                    className="w-full text-xs sm:text-sm font-medium text-gray-900 dark:text-white bg-white/75 dark:bg-white/8 border border-black/10 dark:border-white/12 rounded-xl pl-8 pr-3 py-2 outline-none focus:ring-2 focus:ring-apple-blue/30 transition-all placeholder:text-gray-400"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                  <select
                    value={emotionFilter}
                    onChange={e => setEmotionFilter(e.target.value)}
                    className="text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-200 bg-white/75 dark:bg-white/8 border border-black/10 dark:border-white/12 rounded-xl pl-8 pr-3 py-2 outline-none focus:ring-2 focus:ring-apple-blue/30 transition-all appearance-none cursor-pointer"
                  >
                    <option value="all">全部情绪</option>
                    <option value="anxious">焦虑</option>
                    <option value="fear">恐惧</option>
                    <option value="stress">压力</option>
                    <option value="peace">平静</option>
                    <option value="neutral">中性</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 日记列表项 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4 items-stretch">
              {isLoadingDreams ? (
                <div className="col-span-1 md:col-span-2 py-8 flex justify-center text-gray-500 text-xs sm:text-sm">
                  加载中...
                </div>
              ) : filteredDreams.length > 0 ? (
                filteredDreams.map((dream) => (
                  <JournalCard 
                    key={dream.id}
                    date={dream.date === "今天" ? "今天" : dream.date.substring(5, 10).replace('-', '月') + '日'}
                    time={dream.time}
                    title={dream.title}
                    preview={dream.content.substring(0, 40) + '...'}
                    emotion={dream.emotion}
                    tags={dream.tags}
                    onClick={() => setSelectedJournal({
                        date: dream.date === "今天" ? "今天" : dream.date.substring(5, 10).replace('-', '月') + '日', 
                        time: dream.time, 
                        title: dream.title, 
                        content: dream.content, 
                        emotion: dream.emotion, 
                        tags: dream.tags,
                        crossAnalysis: dream.crossAnalysis || dream.cross_analysis || '暂无交叉分析数据'
                      })}
                  />
                ))
              ) : (
                <div className="col-span-1 md:col-span-2 py-8 flex justify-center text-gray-500 text-xs sm:text-sm">
                  {searchQuery || emotionFilter !== 'all' ? '没有匹配的梦境记录' : '暂无梦境记录'}
                </div>
              )}
            </div>
            
            {filteredDreams.length > 0 && (
              <div className="mt-2 sm:mt-4 text-center">
                <span className="text-[11px] font-mono-tech text-slate-400">
                  共 {filteredDreams.length} 条梦境记录
                </span>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDictionary && (
          <SymbolDictionaryView onBack={() => setShowDictionary(false)} />
        )}
        {showCalendar && (
          <DreamCalendarView 
            onBack={() => setShowCalendar(false)} 
            onSelectJournal={(journal) => setSelectedJournal(journal)}
          />
        )}
        {showMeditation && (
          <MeditationView onBack={() => setShowMeditation(false)} />
        )}
        {selectedJournal && (
          <JournalDetailView 
            {...selectedJournal}
            onBack={() => setSelectedJournal(null)}
            onUpdate={(updatedData) => setSelectedJournal({ ...selectedJournal, ...updatedData })}
          />
        )}
        {selectedSymbol && (
          <SymbolDetailCard 
            symbol={selectedSymbol} 
            onClose={() => setSelectedSymbol(null)} 
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function SymbolCard({ name, archetype, count, trend, desc, onClick }: { icon?: string, name: string, archetype: string, count: number, trend: 'up' | 'down', desc: string, onClick?: () => void }) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{ y: -2 }}
      className="glass-panel rounded-3xl p-5 flex flex-col gap-3 transition-all cursor-pointer h-full hover:border-violet-400/35"
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500/15 to-indigo-500/15 border border-violet-400/20 flex items-center justify-center text-indigo-600 dark:text-violet-300 shrink-0">
            <Sparkles size={18} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 dark:text-white transition-colors text-base">{name}</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 transition-colors font-medium mt-0.5 max-w-[140px] truncate" title={archetype}>
              原型：{archetype}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-mono-tech text-slate-400 uppercase tracking-widest mb-1">频次</span>
          <div className="flex items-center gap-1">
            <span className="text-xl font-bold font-mono-tech text-slate-900 dark:text-white">{count}</span>
            <span className="text-xs text-slate-400">次</span>
            {trend === 'up' ? (
              <TrendingUp size={13} className="text-rose-400 ml-0.5" />
            ) : (
              <TrendingUp size={13} className="text-emerald-400 ml-0.5 transform rotate-180 scale-y-[-1]" />
            )}
          </div>
        </div>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/5 dark:border-white/6 p-3.5 rounded-2xl line-clamp-3">
        {desc}
      </p>
    </motion.div>
  );
}

function SymbolDetailCard({ symbol, onClose }: { symbol: any, onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: '100%' }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: '100%' }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="fixed inset-0 z-[70] bg-apple-gray-light dark:bg-apple-black overflow-y-auto"
    >
      <div className="max-w-md mx-auto min-h-screen px-6 pt-12 pb-24 flex flex-col gap-6 relative">
        <header className="flex justify-between items-center sticky top-0 bg-apple-gray-light/80 dark:bg-apple-black/80 backdrop-blur-xl z-10 py-4 -mx-6 px-6">
          <button 
            onClick={onClose}
            className="w-10 h-10 rounded-full glass-panel flex items-center justify-center text-gray-600 dark:text-gray-300 transition-colors shadow-sm"
          >
            <X size={20} />
          </button>
          <h2 className="text-sm font-bold text-gray-900 dark:text-white">符号解析</h2>
          <div className="w-10 h-10"></div> {/* Placeholder for balance */}
        </header>

        <article className="flex flex-col gap-6 mt-4">
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="w-24 h-24 rounded-[2rem] bg-white dark:bg-black/40 flex items-center justify-center text-5xl shadow-sm border border-black/5 dark:border-white/5">
              {symbol.icon}
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">{symbol.name}</h1>
              <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-apple-purple/10 text-apple-purple text-sm font-bold">
                <Sparkles size={16} />
                <span>原型：{symbol.archetype}</span>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-[2rem] p-6 bg-white/60 dark:bg-white/5 border border-black/5 dark:border-white/5 shadow-sm mt-4">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4">基本含义</h3>
            <p className="text-base text-gray-700 dark:text-gray-200 leading-relaxed font-medium whitespace-pre-wrap">
              {symbol.desc}
            </p>
            
            {(symbol.cultureTag || symbol.symbolEmotion) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {symbol.cultureTag && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-apple-blue/10 text-apple-blue text-xs font-bold">
                    文化标签: {symbol.cultureTag}
                  </span>
                )}
                {symbol.symbolEmotion && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-red-500/10 text-red-500 text-xs font-bold">
                    潜在情绪: {symbol.symbolEmotion}
                  </span>
                )}
              </div>
            )}
          </div>

          {symbol.fullAnalysis && (
            <div className="glass-panel rounded-[2rem] p-6 bg-white/60 dark:bg-white/5 border border-black/5 dark:border-white/5 shadow-sm">
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-4">深度荣格分析</h3>
              <p className="text-base text-gray-700 dark:text-gray-200 leading-relaxed font-medium whitespace-pre-wrap">
                {symbol.fullAnalysis}
              </p>
            </div>
          )}

          <div className="glass-panel rounded-[2rem] p-6 bg-apple-blue/5 border border-apple-blue/20 shadow-sm flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-apple-blue/20 flex items-center justify-center text-apple-blue shrink-0">
              <TrendingUp size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-1">近期频次分析</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium leading-relaxed">
                本月该符号已出现 <span className="text-black dark:text-white font-bold">{symbol.count}</span> 次，呈上升趋势。这通常是一个明确的信号，表明相关的心理议题目前在你的潜意识中占据了主导地位，需要你分配更多的意识能量去关注和整合。
              </p>
            </div>
          </div>
        </article>
      </div>
    </motion.div>
  );
}

function JournalCard({ date, time, title, preview, emotion, tags, onClick }: { date: string, time: string, title: string, preview: string, emotion: string, tags: string[], onClick?: () => void }) {
  const emotionColors: Record<string, string> = {
    anxious: 'bg-purple-500',
    fear: 'bg-red-500',
    stress: 'bg-orange-500',
    peace: 'bg-blue-500'
  };

  const bgGradient: Record<string, string> = {
    anxious: 'from-purple-500/10 to-transparent',
    fear: 'from-red-500/10 to-transparent',
    stress: 'from-orange-500/10 to-transparent',
    peace: 'from-blue-500/10 to-transparent'
  };

  return (
    <motion.div 
      onClick={onClick}
      whileHover={{ scale: 1.01 }}
      className={`glass-panel rounded-3xl p-5 flex flex-col gap-3 transition-all shadow-sm dark:shadow-none bg-white/90 dark:bg-transparent border border-black/5 dark:border-white/5 cursor-pointer relative overflow-hidden h-full`}
    >
      <div className={`absolute top-0 left-0 w-full h-24 bg-gradient-to-b ${bgGradient[emotion]} opacity-50 pointer-events-none`} />
      
      <div className="flex justify-between items-start relative z-10">
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-center justify-center w-12 h-12 rounded-2xl bg-white dark:bg-black/40 shadow-sm border border-black/5 dark:border-white/5">
            <span className="text-[10px] font-bold text-gray-500 uppercase">{date}</span>
            <span className="text-sm font-black text-gray-900 dark:text-white">{time}</span>
          </div>
          <div>
            <h3 className="font-bold text-gray-900 dark:text-white transition-colors text-base flex items-center gap-2">
              {title}
              <span className={`w-2 h-2 rounded-full ${emotionColors[emotion]}`} />
            </h3>
            <div className="flex gap-2 mt-1">
              {tags.map(tag => (
                <span key={tag} className="text-[10px] font-bold text-gray-600 dark:text-gray-400 bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded-md">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>
        <button className="text-gray-400 hover:text-apple-blue transition-colors">
          <ChevronRight size={20} />
        </button>
      </div>
      
      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed font-medium line-clamp-2 mt-1 relative z-10">
        {preview}
      </p>
    </motion.div>
  );
}
