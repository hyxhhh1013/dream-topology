import { useMemo, useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, Sparkles, Loader2, Share2, Heart, History, BookMarked } from 'lucide-react';
import { toPng } from 'html-to-image';
import {
  drawTarot,
  getTarotFavorites,
  getTarotHistory,
  toggleTarotFavorite,
  type TarotFavorite,
  type TarotReading,
  type TarotReadingCard
} from '../services/api';

type TarotViewProps = {
  onBack: () => void;
  dreamText?: string;
  emotion?: string;
};

const QUICK_QUESTIONS = [
  '这段梦境最想提醒我什么？',
  '近期压力与焦虑的破局点在哪里？',
  '接下来一周的情绪与行动指引？',
];

const SPREAD_SLOTS = [
  { roman: 'I', label: '过去 · 潜因', en: 'PAST' },
  { roman: 'II', label: '现在 · 觉察', en: 'PRESENT' },
  { roman: 'III', label: '未来 · 指引', en: 'FUTURE' },
];

// Sub-component for individual card with flip animation
function TarotCardItem({ card, favorited, onToggleFavorite, index }: { card: TarotReadingCard, favorited: boolean, onToggleFavorite: (card: TarotReadingCard) => void, index: number }) {
  const [isFlipped, setIsFlipped] = useState(false);
  const slot = SPREAD_SLOTS[index] || { roman: `P${card.position}`, label: `牌位 ${card.position}`, en: 'CARD' };

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFlipped(true);
    }, 450 + index * 380);
    return () => clearTimeout(timer);
  }, [index]);

  return (
    <div className="perspective-1000 w-full aspect-[2/3] max-h-[260px] sm:max-h-[340px]">
      <motion.div
        className="relative w-full h-full transition-all duration-700 preserve-3d"
        initial={false}
        animate={{ rotateY: isFlipped ? 180 : 0 }}
      >
        {/* Card Back */}
        <div className="absolute inset-0 w-full h-full backface-hidden rounded-2xl border border-violet-400/35 bg-gradient-to-b from-[#171B36] via-[#10142A] to-[#0A0D1D] flex flex-col items-center justify-center p-2.5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
          <div className="w-full h-full rounded-xl border border-violet-300/20 flex flex-col items-center justify-center relative overflow-hidden">
            <div className="w-14 h-14 rounded-full border border-dashed border-violet-300/30 flex items-center justify-center">
              <Sparkles size={18} className="text-violet-300/75" />
            </div>
            <span className="mt-3 text-[9px] font-mono-tech uppercase tracking-[0.22em] text-violet-300/60">
              {slot.roman}
            </span>
          </div>
        </div>

        {/* Card Front */}
        <div
          className="absolute inset-0 w-full h-full backface-hidden rounded-2xl border border-indigo-400/25 bg-white/95 dark:bg-gradient-to-b dark:from-[#191E3A] dark:to-[#10142A] flex flex-col p-3 sm:p-4 shadow-xl overflow-hidden"
          style={{ transform: 'rotateY(180deg)' }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-[9px] font-mono-tech font-semibold text-indigo-600 dark:text-violet-300 uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/10 dark:bg-violet-500/20">
              {slot.roman} · {slot.en}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite(card);
              }}
              className={`${favorited ? 'text-rose-500' : 'text-slate-300 dark:text-slate-600 hover:text-rose-400'} transition-colors cursor-pointer`}
              aria-label="收藏此牌"
            >
              <Heart size={14} fill={favorited ? 'currentColor' : 'none'} />
            </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <p className="text-3xl sm:text-5xl mb-1.5 drop-shadow-sm">{card.card_emoji || '✦'}</p>
            <h3 className="font-editorial text-sm sm:text-lg font-semibold text-slate-900 dark:text-white tracking-tight leading-tight truncate w-full">
              {card.card_name}
            </h3>
            <span
              className={`mt-1.5 text-[9px] font-mono-tech font-semibold uppercase px-2 py-0.5 rounded-full ${
                card.is_reversed
                  ? 'text-amber-600 dark:text-amber-300 bg-amber-500/12 border border-amber-400/25'
                  : 'text-emerald-600 dark:text-emerald-300 bg-emerald-500/12 border border-emerald-400/25'
              }`}
            >
              {card.is_reversed ? '逆位 · REV' : '正位 · UP'}
            </span>
          </div>

          <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-white/10 hidden sm:block">
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2">
              {card.is_reversed ? card.reversed_meaning : card.upright_meaning}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default function TarotView({ onBack, dreamText, emotion }: TarotViewProps) {
  const [question, setQuestion] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [activeTab, setActiveTab] = useState<'draw' | 'history' | 'favorites'>('draw');
  const [reading, setReading] = useState<TarotReading | null>(null);
  const [history, setHistory] = useState<TarotReading[]>([]);
  const [favorites, setFavorites] = useState<TarotFavorite[]>([]);
  const exportRef = useRef<HTMLDivElement>(null);

  const favoriteCodes = useMemo(() => new Set(favorites.map((f) => f.card_code)), [favorites]);

  const handleDraw = async () => {
    setIsDrawing(true);
    setReading(null); // Clear previous result to trigger animations
    try {
      const result = await drawTarot({
        dreamText,
        emotion,
        question: question.trim() || undefined,
        spreadType: 'three_card',
      });
      // Add a slight delay to let the shuffling animation feel substantial
      setTimeout(() => {
        setReading(result);
        setIsDrawing(false);
      }, 1500);
    } catch (error) {
      console.error(error);
      alert('抽牌失败，请确认后端是否正常运行。');
      setIsDrawing(false);
    }
  };

  const loadHistory = async () => {
    try {
      const list = await getTarotHistory();
      setHistory(list);
      setActiveTab('history');
    } catch (error) {
      console.error(error);
      alert('读取历史失败。');
    }
  };

  const loadFavorites = async () => {
    try {
      const list = await getTarotFavorites();
      setFavorites(list);
      setActiveTab('favorites');
    } catch (error) {
      console.error(error);
      alert('读取收藏失败。');
    }
  };

  const handleToggleFavorite = async (card: TarotReadingCard) => {
    try {
      const res = await toggleTarotFavorite({
        cardCode: card.card_code,
        cardName: card.card_name,
        cardEmoji: card.card_emoji || undefined,
      });
      if (res.favorited) {
        setFavorites((prev) => [
          {
            id: `temp-${card.card_code}`,
            card_code: card.card_code,
            card_name: card.card_name,
            card_emoji: card.card_emoji || null,
            created_at: new Date().toISOString(),
          },
          ...prev.filter((f) => f.card_code !== card.card_code),
        ]);
      } else {
        setFavorites((prev) => prev.filter((f) => f.card_code !== card.card_code));
      }
    } catch (error) {
      console.error(error);
      alert('收藏操作失败。');
    }
  };

  const shareImage = async () => {
    if (!exportRef.current || !reading) return;
    setIsSharing(true);
    try {
      const image = await toPng(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#F6F8FF',
      });
      const link = document.createElement('a');
      link.download = `塔罗解读-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = image;
      link.click();
    } catch (error) {
      console.error(error);
      alert('分享图生成失败。');
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 220 }}
      className="fixed inset-0 z-[80] bg-[#F5F4FB] dark:bg-[#070913] overflow-y-auto"
    >
      {/* Seamless Nocturnal Astral Backdrop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-0 astral-grid opacity-70 dark:opacity-100" />
        <div className="absolute top-[-12%] left-[-8%] w-[52%] h-[52%] bg-violet-600/20 blur-[130px] rounded-full animate-blob" />
        <div className="absolute bottom-[-12%] right-[-8%] w-[52%] h-[52%] bg-indigo-500/18 blur-[130px] rounded-full animate-blob animation-delay-2000" />
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-8 pt-4 sm:pt-8 pb-16 relative z-10">
        <header className="flex items-center justify-between sticky top-0 py-3 bg-[#F5F4FB]/85 dark:bg-[#070913]/85 backdrop-blur-xl z-20 -mx-4 px-4 sm:-mx-8 sm:px-8 border-b border-indigo-500/10 dark:border-white/6">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-violet-300 active:scale-90 transition-all cursor-pointer"
            aria-label="返回拓扑解析"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex flex-col items-center">
            <h2 className="font-editorial font-semibold tracking-wider text-slate-900 dark:text-white text-base sm:text-lg">
              梦境塔罗
            </h2>
            <span className="text-[9px] font-mono-tech text-indigo-500 dark:text-violet-300/80 uppercase tracking-[0.22em]">
              THREE-CARD DIVINATION
            </span>
          </div>
          <button
            type="button"
            onClick={shareImage}
            disabled={!reading || isSharing}
            className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-indigo-600 dark:text-violet-300 disabled:opacity-40 active:scale-90 transition-all cursor-pointer"
            aria-label="导出塔罗解读长图"
          >
            {isSharing ? <Loader2 size={15} className="animate-spin" /> : <Share2 size={15} />}
          </button>
        </header>

        <nav className="grid grid-cols-3 gap-1 p-1 glass-panel rounded-2xl mt-5">
          <button
            type="button"
            onClick={() => setActiveTab('draw')}
            className={`py-2 rounded-xl text-xs font-semibold tracking-wide transition-all cursor-pointer ${
              activeTab === 'draw'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_4px_14px_rgba(99,102,241,0.35)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            抽牌解读
          </button>
          <button
            type="button"
            onClick={loadHistory}
            className={`py-2 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'history'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_4px_14px_rgba(99,102,241,0.35)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <History size={13} /> 历史记录
          </button>
          <button
            type="button"
            onClick={loadFavorites}
            className={`py-2 rounded-xl text-xs font-semibold tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'favorites'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-[0_4px_14px_rgba(99,102,241,0.35)]'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <BookMarked size={13} /> 收藏牌库
          </button>
        </nav>

        {activeTab === 'draw' && (
          <section className="mt-5 flex flex-col gap-5">
            <div className="glass-panel rounded-3xl p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles size={14} className="text-violet-400" />
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-wide">潜意识提问（可选）</p>
                </div>
                {dreamText && (
                  <span className="text-[10px] font-mono-tech px-2 py-0.5 rounded-full bg-violet-500/12 border border-violet-400/25 text-indigo-600 dark:text-violet-300">
                    已联动当前梦境上下文
                  </span>
                )}
              </div>

              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="默念你想问潜意识的问题，例如：这段梦境想提醒我面对什么？留空则默认围绕最近梦境抽牌……"
                className="w-full min-h-[76px] rounded-2xl bg-slate-900/[0.03] dark:bg-[#080B18]/70 border border-indigo-500/15 dark:border-indigo-400/18 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/15 p-3.5 text-xs sm:text-sm leading-relaxed text-slate-800 dark:text-slate-100 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-slate-500 resize-none"
              />

              <div className="flex flex-wrap gap-2 mt-3">
                {QUICK_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuestion(q)}
                    className="px-3 py-1 rounded-full text-[11px] font-medium bg-indigo-500/8 hover:bg-indigo-500/16 dark:bg-white/[0.05] dark:hover:bg-violet-500/20 text-slate-600 dark:text-slate-300 border border-indigo-500/12 dark:border-white/10 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!isDrawing && !reading && (
                <motion.div
                  key="tarot-deck-idle"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="glass-panel rounded-[2rem] p-6 sm:p-8 flex flex-col items-center gap-6"
                >
                  <div className="text-center space-y-1">
                    <p className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-indigo-500 dark:text-violet-300">
                      MAJOR ARCANA · THREE-CARD SPREAD
                    </p>
                    <h3 className="font-editorial text-lg sm:text-xl font-semibold text-slate-900 dark:text-white">
                      静心片刻，翻开你的三张潜意识牌阵
                    </h3>
                  </div>

                  {/* 三张待翻开的暗夜星轨卡背 */}
                  <div className="grid grid-cols-3 gap-3 sm:gap-5 w-full max-w-2xl">
                    {SPREAD_SLOTS.map((slot, i) => (
                      <motion.button
                        key={slot.roman}
                        type="button"
                        onClick={handleDraw}
                        whileHover={{ y: -8, scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                        className="group relative aspect-[2/3] max-h-[240px] sm:max-h-[280px] rounded-2xl border border-violet-400/30 bg-gradient-to-b from-[#171C3A] via-[#10142C] to-[#090C1C] p-2.5 sm:p-3 shadow-[0_14px_34px_rgba(15,23,42,0.35)] hover:border-violet-300/70 hover:shadow-[0_18px_44px_rgba(124,58,237,0.4)] transition-all cursor-pointer"
                      >
                        <div className="w-full h-full rounded-xl border border-violet-300/20 flex flex-col items-center justify-between py-4 px-2 relative overflow-hidden">
                          <span className="text-[10px] font-mono-tech tracking-[0.2em] text-violet-300/75">{slot.roman}</span>
                          <div className="relative w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-dashed border-violet-300/35 flex items-center justify-center group-hover:rotate-45 transition-transform duration-700">
                            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-violet-500/15 border border-violet-300/35 flex items-center justify-center">
                              <Sparkles size={15} className="text-violet-200" />
                            </div>
                          </div>
                          <div className="text-center">
                            <p className="text-[11px] sm:text-xs font-semibold text-violet-100">{slot.label}</p>
                            <p className="text-[9px] font-mono-tech tracking-[0.18em] text-violet-300/55 mt-0.5">
                              {i === 1 ? 'CLICK TO DRAW' : slot.en}
                            </p>
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleDraw}
                    className="group relative w-full max-w-md h-12 rounded-2xl overflow-hidden shadow-[0_12px_28px_-6px_rgba(99,102,241,0.5)] hover:shadow-[0_16px_36px_-6px_rgba(139,92,246,0.65)] active:scale-[0.985] transition-all cursor-pointer"
                  >
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-[length:200%_auto] animate-gradient-x" />
                    <div className="relative flex items-center justify-center gap-2 text-white font-semibold text-xs sm:text-sm tracking-[0.12em]">
                      <Sparkles size={16} />
                      <span>抽取三张潜意识塔罗牌</span>
                    </div>
                  </button>
                </motion.div>
              )}

              {isDrawing && !reading && (
                <motion.div
                  key="tarot-shuffling"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-panel rounded-[2rem] flex flex-col items-center justify-center py-16 gap-6"
                >
                  <div className="relative w-24 h-36 flex items-center justify-center">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="absolute w-full h-full rounded-2xl border border-violet-400/40 bg-gradient-to-b from-[#171C3A] to-[#0B0E1D] shadow-xl flex items-center justify-center"
                        animate={{
                          x: [0, (i - 1) * 34, 0],
                          rotate: [0, (i - 1) * 10, 0],
                        }}
                        transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.12 }}
                      >
                        <Sparkles size={18} className="text-violet-300/70" />
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-xs font-mono-tech text-violet-400 animate-pulse tracking-[0.2em] uppercase">
                    Shuffling Major Arcana...
                  </p>
                </motion.div>
              )}

              {reading && (
                <motion.div
                  key="tarot-reading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col gap-5"
                >
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                    {reading.cards.map((card, idx) => (
                      <TarotCardItem
                        key={card.id}
                        card={card}
                        index={idx}
                        favorited={favoriteCodes.has(card.card_code)}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>

                  <div className="glass-panel rounded-3xl p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-400/25 flex items-center justify-center shrink-0">
                          <Sparkles size={16} className="text-violet-400" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-editorial text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                            {reading.ai_summary}
                          </h4>
                          <p className="text-[10px] font-mono-tech text-indigo-500 dark:text-violet-300 uppercase tracking-[0.16em]">
                            AI DIVINATION INSIGHT
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDraw}
                        className="shrink-0 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-indigo-500/12 hover:bg-indigo-500/20 text-indigo-600 dark:text-violet-200 border border-indigo-400/25 transition-colors cursor-pointer"
                      >
                        重新抽牌
                      </button>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-200 leading-7 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/6 dark:border-white/8 p-4 rounded-2xl">
                      {reading.ai_interpretation}
                    </p>

                    {!!reading.advice?.length && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {reading.advice.map((a, i) => (
                          <div
                            key={i}
                            className="px-3 py-1.5 rounded-xl bg-violet-500/10 border border-violet-400/20 text-indigo-700 dark:text-violet-200 text-xs font-medium flex items-center gap-1.5"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                            <span>{a}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        )}

        {activeTab === 'history' && (
          <section className="mt-8 space-y-4">
            {history.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-3">
                <History size={40} className="opacity-20" />
                <p className="text-sm font-bold tracking-widest uppercase">暂无历史记录</p>
              </div>
            )}
            {history.map((item) => (
              <button key={item.id} onClick={() => { setReading(item); setActiveTab('draw'); }} className="w-full text-left rounded-3xl p-5 glass-panel bg-white/80 dark:bg-white/5 border border-black/5 dark:border-white/10 group hover:border-apple-blue/30 transition-all active:scale-[0.98]">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{new Date(item.created_at).toLocaleString()}</p>
                  <div className="flex gap-1">
                    {item.cards.map(c => (
                      <span key={c.id} className="text-sm grayscale group-hover:grayscale-0 transition-all">{c.card_emoji}</span>
                    ))}
                  </div>
                </div>
                <p className="text-base font-black text-gray-900 dark:text-white tracking-tight">{item.ai_summary}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {item.cards.map(c => (
                    <span key={c.id} className="text-[10px] font-bold text-gray-500 dark:text-gray-400 bg-black/5 dark:bg-white/5 px-2 py-1 rounded-md">
                      {c.card_name}{c.is_reversed ? '(逆)' : ''}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </section>
        )}

        {activeTab === 'favorites' && (
          <section className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-4">
            {favorites.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-20 text-gray-400 gap-3">
                <BookMarked size={40} className="opacity-20" />
                <p className="text-sm font-bold tracking-widest uppercase">暂无收藏牌</p>
              </div>
            )}
            {favorites.map((f) => (
              <div key={f.id} className="rounded-3xl p-5 glass-panel bg-white dark:bg-[#1C1D26] border border-black/5 dark:border-white/10 flex flex-col items-center text-center gap-2">
                <p className="text-4xl mb-1">{f.card_emoji || '🔮'}</p>
                <p className="text-sm font-black text-gray-900 dark:text-white tracking-tight">{f.card_name}</p>
                <p className="text-[9px] font-black text-apple-blue uppercase tracking-widest bg-apple-blue/5 px-2 py-0.5 rounded-full">{f.card_code}</p>
              </div>
            ))}
          </section>
        )}
      </div>

      {/* Share Export Hidden Area - Refined for better image generation */}
      <div className="fixed -left-[99999px] top-0 pointer-events-none">
        <div ref={exportRef} className="w-[1080px] p-16 bg-[#F6F8FF] text-[#1D2333] font-sans">
          <div className="rounded-[40px] bg-white border border-[#DEE6FF] p-12 shadow-[0_30px_80px_rgba(71,89,162,0.12)] relative overflow-hidden">
            {/* Background pattern */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-[#E3E9FF] blur-[100px] rounded-full opacity-50 -translate-y-1/2 translate-x-1/2" />
            
            <div className="relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[14px] tracking-[0.3em] font-black text-[#6D78A8] uppercase">Dream Divination Report</p>
                  <h1 className="text-[52px] font-black mt-3 tracking-tighter text-[#1A1D2E]">塔罗牌阵解读</h1>
                </div>
                <div className="w-20 h-20 rounded-3xl bg-[#F0F4FF] flex items-center justify-center border border-[#DEE6FF]">
                  <span className="text-4xl">🌌</span>
                </div>
              </div>

              {reading && (
                <>
                  <div className="grid grid-cols-3 gap-6 mt-12">
                    {reading.cards.map((card) => (
                      <div key={`share-${card.id}`} className="rounded-[2rem] border-2 border-[#E3E9FF] bg-white p-6 shadow-sm flex flex-col items-center text-center">
                        <p className="text-6xl mb-4">{card.card_emoji || '🔮'}</p>
                        <p className="text-2xl font-black text-[#1A1D2E]">{card.card_name}</p>
                        <p className={`text-sm mt-2 font-black uppercase tracking-widest ${card.is_reversed ? 'text-orange-500' : 'text-emerald-500'}`}>
                          {card.is_reversed ? '逆位 (Reversed)' : '正位 (Upright)'}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-12 space-y-8">
                    <div className="p-8 rounded-[2.5rem] bg-[#F9FBFF] border border-[#E3E9FF]">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-2 h-6 bg-apple-blue rounded-full" />
                        <p className="text-lg font-black text-[#68749A] uppercase tracking-widest">潜意识洞察结论</p>
                      </div>
                      <p className="text-3xl font-black text-[#2C3B77] leading-tight">{reading.ai_summary}</p>
                      <p className="text-[20px] leading-relaxed mt-6 text-[#4A5578] font-medium border-l-4 border-[#DEE6FF] pl-6 py-2">
                        {reading.ai_interpretation}
                      </p>
                    </div>

                    {!!reading.evidence?.length && (
                      <div className="grid grid-cols-1 gap-4">
                        <p className="text-sm font-black text-[#68749A] uppercase tracking-[0.3em] ml-2">Evidence Map / 解读依据</p>
                        {reading.evidence.slice(0, 3).map((e, idx) => (
                          <div key={`share-evidence-${idx}`} className="rounded-3xl border border-[#E9EEFF] bg-white p-6 flex flex-col gap-4">
                            <p className="text-[18px] font-black text-[#1A1D2E] flex items-center gap-3">
                              <span className="w-7 h-7 rounded-full bg-[#DEE6FF] text-[#2C3B77] flex items-center justify-center text-xs">{idx + 1}</span>
                              {e.point}
                            </p>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="bg-[#F9FBFF] p-4 rounded-2xl">
                                <p className="text-[11px] font-black text-[#6D78A8] uppercase tracking-widest mb-2">牌面依据</p>
                                <p className="text-[14px] text-[#4A5578] leading-normal">{e.card_basis}</p>
                              </div>
                              <div className="bg-[#F9FBFF] p-4 rounded-2xl">
                                <p className="text-[11px] font-black text-[#6D78A8] uppercase tracking-widest mb-2">梦境依据</p>
                                <p className="text-[14px] text-[#4A5578] leading-normal">{e.dream_basis}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {!!reading.advice?.length && (
                      <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-[#2C3B77] to-[#1A1D2E] text-white">
                        <p className="text-sm font-black text-white/50 uppercase tracking-[0.3em] mb-6">Advice / 行动建议</p>
                        <div className="flex flex-wrap gap-3">
                          {reading.advice.map((advice, idx) => (
                            <div key={`share-advice-${idx}`} className="px-6 py-3 rounded-2xl bg-white/10 border border-white/10 text-lg font-bold flex items-center gap-3">
                              <div className="w-2 h-2 rounded-full bg-apple-blue" />
                              {advice}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div className="mt-16 pt-8 border-t border-[#DEE6FF] flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-apple-blue flex items-center justify-center">
                    <span className="text-2xl">🌌</span>
                  </div>
                  <div>
                    <p className="text-lg font-black text-[#1A1D2E] leading-none">梦境拓卜</p>
                    <p className="text-[11px] font-black text-[#6D78A8] uppercase tracking-widest mt-1">Dream Topology v1.0</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-black text-[#6D78A8] uppercase tracking-[0.2em]">Captured on</p>
                  <p className="text-sm font-bold text-[#1A1D2E] mt-1">{new Date().toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .perspective-1000 {
          perspective: 1000px;
        }
        .preserve-3d {
          transform-style: preserve-3d;
        }
        .backface-hidden {
          backface-visibility: hidden;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </motion.div>
  );
}
