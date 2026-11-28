import { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Share,
  ChevronLeft,
  Sparkles,
  BrainCircuit,
  Activity,
  Droplets,
  Loader2,
  WandSparkles,
  Orbit,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import type { AnalyzeResponse } from '../services/api';
import { toBlob } from 'html-to-image';

interface GraphNodeData {
  id: string;
  label: string;
  category: string;
  meaning: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  accent: string;
  glow: string;
}

const NODE_SLOTS = [
  { x: 24, y: 24, accent: 'bg-violet-400', glow: 'shadow-[0_0_20px_rgba(167,139,250,0.45)]' },
  { x: 76, y: 28, accent: 'bg-sky-400', glow: 'shadow-[0_0_20px_rgba(56,189,248,0.45)]' },
  { x: 26, y: 76, accent: 'bg-indigo-400', glow: 'shadow-[0_0_20px_rgba(129,140,248,0.45)]' },
  { x: 74, y: 74, accent: 'bg-pink-400', glow: 'shadow-[0_0_20px_rgba(244,114,182,0.45)]' },
  { x: 52, y: 15, accent: 'bg-emerald-400', glow: 'shadow-[0_0_20px_rgba(52,211,153,0.45)]' },
];

export default function TopologyView({
  onBack,
  analysisData,
  onOpenTarot,
}: {
  onBack?: () => void;
  analysisData?: AnalyzeResponse | null;
  onOpenTarot?: () => void;
}) {
  const [isSharing, setIsSharing] = useState(false);
  const [shareTip, setShareTip] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);
  const exportRef = useRef<HTMLDivElement>(null);

  const generateInsights = () => {
    if (analysisData?.insights) {
      return {
        coreInsight: analysisData.insights.coreTheme || '潜意识信号已捕获',
        interpretation: analysisData.insights.interpretation || analysisData.cross_analysis || '暂无解析说明',
        actionItems:
          analysisData.insights.actionableAdvice && analysisData.insights.actionableAdvice.length > 0
            ? analysisData.insights.actionableAdvice
            : ['请结合梦境与近期压力源，记录 1 条最核心触发因素。'],
      };
    }

    if (!analysisData || !analysisData.symbols || analysisData.symbols.length === 0) {
      return {
        coreInsight: '高应激与边界探索',
        interpretation:
          '示例图谱中的「迷宫」与「倒影」指向身份认同与阶段性压力。结合睡眠体感数据，常见于高强度学习/工作周期或关键选择前夕。你可以返回「捕梦」页输入自己的梦境实时生成专属拓扑。',
        actionItems: [
          '环境调节：睡前保持卧室通风与舒适室温（约 24°C），降低闷热引发的浅睡惊醒。',
          '神经降噪：尝试 4-7-8 节律呼吸法或 10 分钟身体扫描冥想，平复自主神经唤醒。',
          '意象重写：在清醒状态回想梦境画面，主动为自己画出一扇出口，打破无力感暗示。',
        ],
      };
    }

    const emotionMap: Record<string, { theme: string; action: string }> = {
      FEAR: { theme: '潜意识恐惧与防御唤醒', action: '直面练习：在安全清醒的环境中写下你最担心的三件事及可控预案。' },
      ANXIETY: { theme: '高压过载与控制感寻回', action: '降噪减压：睡前 1 小时远离高频信息流，进行 15 分钟白噪音正念呼吸。' },
      SADNESS: { theme: '未消化的失落与情绪回响', action: '情感释放：允许自己接纳低落，通过自由书写或音乐给情绪留出出口。' },
      ANGER: { theme: '被压抑的边界与能量张力', action: '界限重建：练习清晰表达拒绝，并通过适度有氧运动释放躯体紧张。' },
      JOY: { theme: '内在整合与积极能量重置', action: '积极锚定：记录今天让你产生掌控感与松弛感的小事，稳固正向记忆。' },
    };

    const mainEmotion = analysisData.emotion?.toUpperCase() || 'ANXIETY';
    const emotionConfig = emotionMap[mainEmotion] || emotionMap['ANXIETY'];
    const symbolNames = analysisData.symbols
      .slice(0, 2)
      .map((s) => s.name)
      .join('」与「');
    const overallArchetype = analysisData.overall_archetype || '集体潜意识';

    return {
      coreInsight: emotionConfig.theme,
      interpretation: `梦境中反复浮现的「${symbolNames}」指向了【${overallArchetype}】原型的激活。这表明你的心理能量正在重新分配，当前处于${
        mainEmotion === 'FEAR' || mainEmotion === 'ANXIETY' ? '较高的心理防御状态' : '深层的情感整合期'
      }。`,
      actionItems: [
        emotionConfig.action,
        `意象对话：在安静时回想「${analysisData.symbols[0]?.name || '梦中关键意象'}」，记录它带给你的第一直觉。`,
        '作息锚定：保持规律入睡节律，为 REM 睡眠期的情绪加工留足缓冲空间。',
      ],
    };
  };

  const { coreInsight, interpretation, actionItems } = generateInsights();

  const graphNodes: GraphNodeData[] = useMemo(() => {
    if (!analysisData || !analysisData.symbols || analysisData.symbols.length === 0) {
      return [
        { id: '1', label: '迷宫', category: '空间原型', meaning: '象征复杂选择、路径焦虑与探索未知边界的心理张力。', ...NODE_SLOTS[0] },
        { id: '2', label: '焦虑', category: '情绪载荷', meaning: '潜意识对高负荷任务的预警信号，提示需要心理减压。', ...NODE_SLOTS[1] },
        { id: '3', label: '倒影', category: '自我投射', meaning: '对应荣格「阴影/自我」原型，反映内在自我觉察与审视。', ...NODE_SLOTS[2] },
        { id: '4', label: '逃避', category: '行为响应', meaning: '面对不确定压力时的自动防御机制，可通过清醒复盘化解。', ...NODE_SLOTS[3] },
      ];
    }

    return analysisData.symbols.slice(0, 5).map((symbol, index) => {
      const slot = NODE_SLOTS[index % NODE_SLOTS.length];
      return {
        id: String(index),
        label: symbol.name,
        category: symbol.category || '梦境意象',
        meaning: symbol.archetype_meaning || `「${symbol.name}」在你的梦境拓扑中承担核心情绪联结节点。`,
        ...slot,
      };
    });
  }, [analysisData]);

  const activeNode = useMemo(
    () => graphNodes.find((n) => n.id === selectedNodeId) || null,
    [graphNodes, selectedNodeId],
  );

  const metrics = useMemo(() => {
    if (!analysisData || !analysisData.symbols || analysisData.symbols.length === 0) {
      return { activity: '87%', emotionExtreme: 'High', lucidity: 'Lv.4', matchRate: '92%' };
    }
    const symbolCount = analysisData.symbols.length;
    const activityValue = Math.min(65 + symbolCount * 8, 98);
    let emotionExtreme = 'Medium';
    if (['FEAR', 'ANGER', 'SADNESS'].includes(analysisData.emotion?.toUpperCase() || '')) {
      emotionExtreme = 'High';
    } else if (['JOY', 'SURPRISE'].includes(analysisData.emotion?.toUpperCase() || '')) {
      emotionExtreme = 'Low';
    }
    const lucidityLevel = Math.min(Math.max(Math.ceil(symbolCount / 1.5) + 1, 2), 5);
    const conf = analysisData.scientific_basis?.confidence;
    const matchRateVal =
      typeof conf === 'number' && !Number.isNaN(conf)
        ? Math.round(conf <= 1 ? conf * 100 : conf)
        : Math.min(78 + symbolCount * 4, 96);

    return {
      activity: `${activityValue}%`,
      emotionExtreme,
      lucidity: `Lv.${lucidityLevel}`,
      matchRate: `${matchRateVal}%`,
    };
  }, [analysisData]);

  const shareSymbols = graphNodes.map((n) => `${n.label}（${n.category}）`);
  const evidenceMap = analysisData?.scientific_basis?.evidenceMap || [];
  const confidence = analysisData?.scientific_basis?.confidence;
  const limitations = analysisData?.scientific_basis?.limitations || [];
  const immersiveReflection = analysisData?.immersive_reflection;

  const handleShare = async () => {
    if (!exportRef.current || isSharing) return;
    setShareTip(null);
    try {
      setIsSharing(true);
      await new Promise((resolve) => setTimeout(resolve, 100));

      const blob = await toBlob(exportRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: '#0B0E1D',
      });
      if (!blob) throw new Error('Failed to create image blob');

      const file = new File([blob], 'dream-topology-report.png', { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: '梦境拓扑 · 我的潜意识解析报告',
          text: `核心洞察：${coreInsight}`,
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'dream-topology-report.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setShareTip('高清拓扑报告图已保存到本地');
        setTimeout(() => setShareTip(null), 3000);
      }
    } catch (error) {
      console.error('Error sharing report:', error);
      setShareTip('生成分享图片失败，请稍后重试');
      setTimeout(() => setShareTip(null), 3000);
    } finally {
      setIsSharing(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col h-full gap-5 pb-12"
        ref={reportRef}
      >
        {/* 顶栏 */}
        <header className="flex justify-between items-center gap-2">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-indigo-500 dark:hover:text-violet-300 transition-colors cursor-pointer"
              aria-label="返回捕梦页"
            >
              <ChevronLeft size={18} />
            </button>
            <div>
              <h1 className="font-editorial text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
                拓扑解析报告
              </h1>
              <p className="text-[10px] font-mono-tech uppercase tracking-[0.16em] text-slate-400">
                {analysisData ? 'LIVE AI GRAPH' : 'DEMO CONSTELLATION'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenTarot}
              className="h-9 px-3.5 rounded-full bg-gradient-to-r from-violet-600/90 to-indigo-600/90 hover:from-violet-500 hover:to-indigo-500 text-white flex items-center gap-1.5 shadow-[0_6px_20px_rgba(124,58,237,0.35)] transition-all cursor-pointer"
            >
              <WandSparkles size={14} />
              <span className="text-xs font-semibold tracking-wide">三牌塔罗</span>
            </button>
            <button
              type="button"
              onClick={handleShare}
              disabled={isSharing}
              className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-indigo-600 dark:text-violet-300 hover:scale-105 transition-all disabled:opacity-50 cursor-pointer"
              aria-label="导出分享报告"
              title="导出高清分享长图"
            >
              {isSharing ? <Loader2 size={15} className="animate-spin" /> : <Share size={15} />}
            </button>
          </div>
        </header>

        {shareTip && (
          <div className="px-4 py-2 rounded-xl bg-indigo-500/12 border border-indigo-400/25 text-xs text-indigo-600 dark:text-violet-200 text-center">
            {shareTip}
          </div>
        )}

        {/* 交互式星轨拓扑观测台 */}
        <section className="relative w-full h-[340px] sm:h-[400px] lg:h-[460px] flex items-center justify-center rounded-[2rem] bg-gradient-to-b from-[#ECEBFF] via-[#E5E8FF] to-[#DDDFF9] dark:from-[#121630] dark:via-[#0B0E20] dark:to-[#070914] border border-indigo-500/15 dark:border-violet-400/20 shadow-[0_20px_50px_-24px_rgba(30,27,75,0.45)] overflow-hidden">
          {/* 背景星云与同心轨道环 */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-[12%] left-[14%] w-56 h-56 bg-violet-500/20 rounded-full blur-3xl" />
            <div className="absolute bottom-[10%] right-[14%] w-60 h-60 bg-sky-500/18 rounded-full blur-3xl" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[170px] h-[170px] sm:w-[220px] sm:h-[220px] rounded-full border border-indigo-500/12 dark:border-violet-300/12" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] rounded-full border border-dashed border-indigo-500/14 dark:border-violet-300/14 animate-spin-slow" />
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] sm:w-[500px] sm:h-[500px] rounded-full border border-indigo-500/8 dark:border-violet-300/8" />
          </div>

          {/* 顶部提示角标 */}
          <div className="absolute top-3.5 left-4 z-30 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/65 dark:bg-black/35 backdrop-blur-md border border-indigo-500/15 dark:border-white/10 text-[10px] font-mono-tech text-slate-600 dark:text-slate-300">
            <Orbit size={11} className="text-violet-500 dark:text-violet-300" />
            <span>点击意象节点查看释义</span>
          </div>

          {/* 动态 SVG 拓扑连线（覆盖全部节点 + 节点间微弱星群连线） */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
            <defs>
              <linearGradient id="astralEdge" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.45" />
              </linearGradient>
            </defs>
            {/* 节点间星群细丝 */}
            {graphNodes.map((n, idx) => {
              const next = graphNodes[(idx + 1) % graphNodes.length];
              if (!next || graphNodes.length < 3) return null;
              return (
                <line
                  key={`ring-${n.id}`}
                  x1={`${n.x}%`}
                  y1={`${n.y}%`}
                  x2={`${next.x}%`}
                  y2={`${next.y}%`}
                  stroke="currentColor"
                  className="text-indigo-500/15 dark:text-violet-300/15"
                  strokeWidth="1"
                  strokeDasharray="4 5"
                />
              );
            })}
            {/* 中心 CORE 到每个意象节点的主射线 */}
            {graphNodes.map((n, idx) => (
              <motion.line
                key={`core-${n.id}`}
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: selectedNodeId && selectedNodeId !== n.id ? 0.25 : 1 }}
                transition={{ duration: 1.0, delay: idx * 0.12, ease: 'easeOut' }}
                x1="50%"
                y1="50%"
                x2={`${n.x}%`}
                y2={`${n.y}%`}
                stroke="url(#astralEdge)"
                strokeWidth={selectedNodeId === n.id ? '2.4' : '1.5'}
              />
            ))}
          </svg>

          {/* 中心潜意识核心球体 */}
          <motion.button
            type="button"
            onClick={() => setSelectedNodeId(null)}
            className="absolute z-20 cursor-pointer"
            animate={{ scale: [1, 1.04, 1] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
            aria-label="潜意识核心节点"
          >
            <div className="relative">
              <div className="absolute -inset-3 rounded-full bg-violet-500/25 blur-xl" />
              <div className="relative w-18 h-18 sm:w-22 sm:h-22 rounded-full flex flex-col items-center justify-center bg-white/95 dark:bg-[#131730] border-2 border-violet-400/70 shadow-[0_0_32px_rgba(139,92,246,0.4)]">
                <Sparkles size={20} className="text-indigo-600 dark:text-violet-300 mb-0.5" />
                <span className="text-[9px] font-mono-tech font-bold text-indigo-600 dark:text-violet-200 tracking-[0.22em]">
                  CORE
                </span>
              </div>
            </div>
          </motion.button>

          {/* 可交互意象节点 */}
          {graphNodes.map((node, idx) => {
            const isSelected = selectedNodeId === node.id;
            return (
              <motion.button
                key={node.id}
                type="button"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: isSelected ? 1.08 : 1 }}
                transition={{ delay: idx * 0.1 + 0.2, duration: 0.45 }}
                style={{ top: `${node.y}%`, left: `${node.x}%` }}
                onClick={() => setSelectedNodeId(isSelected ? null : node.id)}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer group"
              >
                <div
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl backdrop-blur-xl transition-all duration-300 border ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-violet-300 shadow-[0_0_28px_rgba(129,140,248,0.6)]'
                      : 'bg-white/88 dark:bg-[#151A34]/88 text-slate-900 dark:text-white border-indigo-500/20 dark:border-violet-400/25 hover:border-violet-400 shadow-lg'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${node.accent} ${node.glow}`} />
                  <div className="flex flex-col items-start leading-tight text-left">
                    <span
                      className={`text-[9px] font-mono-tech uppercase tracking-wider ${
                        isSelected ? 'text-violet-200' : 'text-slate-400 dark:text-slate-400'
                      }`}
                    >
                      {node.category}
                    </span>
                    <span className="text-xs sm:text-sm font-bold tracking-tight">{node.label}</span>
                  </div>
                </div>
              </motion.button>
            );
          })}

          {/* 选中的节点不再覆盖画布内的左下角节点 */}
        </section>

        {/* 独立节点释义观测栏（彻底避免与左下角意象节点重叠） */}
        <section className="glass-panel rounded-2xl px-4 sm:px-5 py-3.5 transition-all">
          <AnimatePresence mode="wait">
            {activeNode ? (
              <motion.div
                key={activeNode.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <span className={`w-2.5 h-2.5 mt-1 sm:mt-0 rounded-full shrink-0 ${activeNode.accent} ${activeNode.glow}`} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{activeNode.label}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono-tech bg-indigo-500/12 dark:bg-violet-500/20 text-indigo-600 dark:text-violet-300">
                        {activeNode.category}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
                      {activeNode.meaning}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="self-end sm:self-center shrink-0 px-3 py-1 rounded-full text-[11px] font-mono-tech bg-slate-900/5 dark:bg-white/8 text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  收起
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="idle-hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400"
              >
                <div className="flex items-center gap-2">
                  <Orbit size={14} className="text-violet-400 shrink-0" />
                  <span>点击上方星群中的任意意象节点，即可在此展开对应的荣格原型释义。</span>
                </div>
                <span className="hidden sm:inline font-mono-tech text-[10px] uppercase tracking-widest text-indigo-500/80 dark:text-violet-300/70">
                  {graphNodes.length} NODES ACTIVE
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* 四维遥测指标 */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          <MetricCard icon={<BrainCircuit size={15} className="text-violet-400" />} label="潜意识活跃度" value={metrics.activity} />
          <MetricCard icon={<Activity size={15} className="text-rose-400" />} label="情绪波动极值" value={metrics.emotionExtreme} />
          <MetricCard icon={<Droplets size={15} className="text-sky-400" />} label="梦境清晰等级" value={metrics.lucidity} />
          <MetricCard icon={<Sparkles size={15} className="text-emerald-400" />} label="原型匹配度" value={metrics.matchRate} />
        </section>

        {/* 核心洞察 & 行动建议 */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-500/12 border border-violet-400/20 text-indigo-600 dark:text-violet-300 text-[10px] font-mono-tech font-semibold uppercase tracking-widest">
              <Sparkles size={11} />
              <span>CORE INSIGHT // 核心洞察</span>
            </div>
            <h3 className="font-editorial text-lg sm:text-xl font-semibold text-slate-900 dark:text-white mt-3 tracking-tight">
              {coreInsight}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-7 mt-2.5">{interpretation}</p>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/12 border border-sky-400/20 text-sky-600 dark:text-sky-300 text-[10px] font-mono-tech font-semibold uppercase tracking-widest">
              <Compass size={11} />
              <span>ACTIONABLE ADVICE // 行动建议</span>
            </div>
            <ul className="mt-4 space-y-3">
              {actionItems.map((item: string, index: number) => (
                <li key={index} className="flex gap-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  <span className="w-5 h-5 mt-0.5 rounded-lg bg-indigo-500/12 border border-indigo-400/20 text-indigo-600 dark:text-violet-300 flex items-center justify-center text-[10px] font-mono-tech font-bold shrink-0">
                    0{index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {(confidence !== undefined || evidenceMap.length > 0) && (
          <section className="glass-panel rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-400" />
                <h3 className="text-sm font-bold tracking-wide text-slate-800 dark:text-slate-200">科学依据与证据链</h3>
              </div>
              {confidence !== undefined && (
                <span className="text-xs font-mono-tech font-semibold px-2.5 py-1 rounded-full bg-emerald-500/12 border border-emerald-400/20 text-emerald-600 dark:text-emerald-300">
                  置信度 {confidence <= 1 ? Math.round(confidence * 100) : confidence}%
                </span>
              )}
            </div>
            <div className="mt-4 space-y-3">
              {evidenceMap.map((e: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-2xl p-4 bg-slate-900/[0.03] dark:bg-white/[0.04] border border-slate-900/6 dark:border-white/8"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {idx + 1}. {e.observation}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                    推断：{e.inference}
                  </p>
                  <p className="text-[11px] font-mono-tech mt-2 text-slate-400">证据强度：{e.strength}</p>
                </div>
              ))}
            </div>
            {!!limitations.length && (
              <div className="mt-4 text-xs text-slate-400 space-y-1">
                {limitations.map((item: string, i: number) => (
                  <p key={i}>· {item}</p>
                ))}
              </div>
            )}
          </section>
        )}

        {!!immersiveReflection && (
          <section className="glass-panel rounded-3xl p-5 sm:p-6">
            <h3 className="text-sm font-bold tracking-wide text-slate-800 dark:text-slate-200">身临其境反思引导</h3>
            <p className="mt-3 text-xs sm:text-sm leading-7 text-slate-600 dark:text-slate-300">{immersiveReflection}</p>
          </section>
        )}
      </motion.div>

      {/* 离屏高清分享卡片（暗夜星轨风格） */}
      <div className="fixed -left-[99999px] top-0 pointer-events-none">
        <div
          ref={exportRef}
          className="w-[1080px] p-14 bg-gradient-to-b from-[#0B0E1D] to-[#131730] text-slate-100"
        >
          <div className="rounded-[28px] border border-violet-400/25 bg-[#0F1328]/95 p-10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] tracking-[0.22em] font-semibold text-violet-300">DREAM TOPOLOGY · 梦境拓扑</p>
                <h1 className="text-[38px] font-bold mt-2 text-white">潜意识拓扑解析报告</h1>
              </div>
              <div className="text-right">
                <p className="text-[13px] text-slate-400">核心洞察</p>
                <p className="text-[24px] font-bold text-violet-300 mt-1">{coreInsight}</p>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4 mt-8">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs text-slate-400">潜意识活跃度</p>
                <p className="text-2xl font-bold mt-1 text-white">{metrics.activity}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs text-slate-400">情绪波动极值</p>
                <p className="text-2xl font-bold mt-1 text-white">{metrics.emotionExtreme}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs text-slate-400">梦境清晰度</p>
                <p className="text-2xl font-bold mt-1 text-white">{metrics.lucidity}</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <p className="text-xs text-slate-400">原型匹配度</p>
                <p className="text-2xl font-bold mt-1 text-white">{metrics.matchRate}</p>
              </div>
            </div>
            <div className="mt-8 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-sm font-bold tracking-wider text-violet-300">关键梦境符号</p>
              <div className="flex flex-wrap gap-2 mt-3">
                {shareSymbols.map((symbol) => (
                  <span
                    key={symbol}
                    className="px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/25 text-sm font-medium text-violet-100"
                  >
                    {symbol}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-sm font-bold tracking-wider text-violet-300">综合解读</p>
              <p className="text-[17px] leading-8 text-slate-200 mt-3 line-clamp-6">{interpretation}</p>
            </div>
            <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6">
              <p className="text-sm font-bold tracking-wider text-sky-300">行动建议</p>
              <div className="mt-3 space-y-2.5">
                {actionItems.map((item, i) => (
                  <p key={i} className="text-[16px] leading-7 text-slate-200 line-clamp-4">
                    • {item}
                  </p>
                ))}
              </div>
            </div>
            <p className="mt-6 text-right text-xs tracking-widest text-slate-500">
              dream.hyxhhh.site · Crafted by 奕轩.Dev (hyxhhh.site)
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function MetricCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="glass-panel p-4 rounded-2xl flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <span className="text-xl sm:text-2xl font-bold font-mono-tech text-slate-900 dark:text-white tracking-tight">
        {value}
      </span>
    </div>
  );
}
