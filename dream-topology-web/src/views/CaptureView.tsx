import { useState, useRef, useEffect } from 'react';
import {
  Activity,
  Thermometer,
  Sparkles,
  BrainCircuit,
  Keyboard,
  Mic,
  Loader2,
  Info,
  Eye,
  Flame,
  Compass,
  Wand2,
  AlertCircle,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeDream, fetchLocalTemperature } from '../services/api';
import type { AnalyzeResponse } from '../services/api';

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const SAMPLE_DREAMS = [
  {
    label: '星海与玻璃高塔',
    text: '我梦见自己站在悬浮于星海之上的透明玻璃高塔顶端，脚下云层翻涌，远方有一扇发出微光的门，我意识到自己在做梦，尝试张开双臂飞向那道光。',
  },
  {
    label: '雨夜无尽迷宫',
    text: '我在一座下着暴雨的灰色迷宫里不停奔跑，背后好像有什么在追赶，每次转弯都会看到一面映出陌生倒影的镜子，心跳很快却怎么也找不到出口。',
  },
  {
    label: '深海发光鲸鱼',
    text: '午夜的旧钟楼沉在安静的深海里，一条发着淡蓝色微光的巨大鲸鱼从钟面缓缓游过，四周响起温柔的低频共振，我感到前所未有的平静与释然。',
  },
];

export default function CaptureView({ onGenerate }: { onGenerate?: (data?: any) => void }) {
  const [isRecording, setIsRecording] = useState(false);
  const [dreamText, setDreamText] = useState('');
  const [inputMode, setInputMode] = useState<'voice' | 'text'>('text');
  const [analysisMode, setAnalysisMode] = useState<'fast' | 'deep'>('fast');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [, setAnalysisResult] = useState<AnalyzeResponse | null>(null);

  // Real-time heuristic telemetry
  const [vividness, setVividness] = useState(32);
  const [terror, setTerror] = useState(12);
  const [lucidity, setLucidity] = useState(24);

  // Environmental data
  const [localTemp, setLocalTemp] = useState<number | null>(null);
  const [isTempLoading, setIsTempLoading] = useState(true);

  const estimatedHeartRate = Math.round(Math.min(110, Math.max(58, 62 + terror * 0.32 + vividness * 0.08)));

  useEffect(() => {
    async function getTemp() {
      setIsTempLoading(true);
      const temp = await fetchLocalTemperature();
      setLocalTemp(temp);
      setIsTempLoading(false);
    }
    getTemp();
  }, []);

  useEffect(() => {
    if (!dreamText) {
      setVividness(32);
      setTerror(12);
      setLucidity(24);
      return;
    }

    const text = dreamText;
    const length = text.length;

    const descriptiveWords = ['红', '黑', '大', '小', '亮', '暗', '声音', '感觉', '光', '影', '跑', '飞', '海', '镜', '星', '雨'];
    const descCount = descriptiveWords.filter((w) => text.includes(w)).length;
    setVividness(Math.floor(Math.min(30 + length * 0.45 + descCount * 5, 96)));

    const terrorWords = ['怕', '恐惧', '死', '追', '鬼', '怪物', '掉', '落', '血', '黑', '急', '哭', '喊', '噩梦', '迷宫', '逃'];
    const terrorCount = terrorWords.filter((w) => text.includes(w)).length;
    setTerror(Math.floor(Math.min(10 + terrorCount * 14 + (length > 100 ? 5 : 0), 96)));

    const lucidityWords = ['知道', '意识到', '梦', '醒', '控制', '想', '发现', '明白', '平静', '释然'];
    const lucidityCount = lucidityWords.filter((w) => text.includes(w)).length;
    setLucidity(Math.floor(Math.min(20 + lucidityCount * 12, 92)));
  }, [dreamText]);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'zh-CN';

      recognition.onresult = (event: any) => {
        setDreamText(() => {
          let fullText = '';
          for (let i = 0; i < event.results.length; i++) {
            fullText += event.results[i][0].transcript;
          }
          return fullText;
        });
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
        if (event.error === 'not-allowed') {
          setNotice('未获取麦克风权限，请在浏览器设置中允许麦克风访问或改用文字输入。');
        } else if (event.error === 'network') {
          setNotice('当前网络或浏览器限制语音识别服务，已为您保留文字输入模式。');
        } else if (event.error !== 'no-speech') {
          setNotice(`语音识别暂不可用 (${event.error})，已切换为文字记录模式。`);
          setInputMode('text');
        }
      };

      recognition.onend = () => {
        if (isRecording) {
          setTimeout(() => {
            try {
              if (recognitionRef.current) {
                recognitionRef.current.start();
              }
            } catch (e) {
              console.error('Failed to restart recognition', e);
              setIsRecording(false);
            }
          }, 300);
        } else {
          setIsRecording(false);
        }
      };

      recognitionRef.current = recognition;
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  useEffect(() => {
    if (isRecording && recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error('Error starting recognition', e);
      }
    } else if (!isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, [isRecording]);

  const toggleRecord = () => {
    setNotice(null);
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      setNotice('语音识别在移动端需要 HTTPS 环境，已自动切换至文字输入。');
      setInputMode('text');
      return;
    }

    if (!window.SpeechRecognition && !window.webkitSpeechRecognition) {
      setNotice('当前浏览器不支持 Web Speech 语音转写，已为您切换为文字模式。');
      setInputMode('text');
      return;
    }

    setIsRecording(!isRecording);
  };

  const handleApplySample = (sampleText: string) => {
    setNotice(null);
    setDreamText(sampleText);
    setInputMode('text');
  };

  const handleGenerate = async () => {
    if (!dreamText.trim()) return;
    setNotice(null);
    setIsAnalyzing(true);
    try {
      const physiologicalData = {
        heartRate: estimatedHeartRate,
        temperature: localTemp || 24.5,
      };

      const result = await analyzeDream(dreamText, physiologicalData, analysisMode);
      setAnalysisResult(result);

      if (onGenerate) {
        onGenerate({
          dreamText,
          analysis: result,
          physiologicalData,
        });
      }
    } catch (error: any) {
      console.error('Analysis failed:', error);
      setNotice(error?.message || '梦境解析服务暂不可用，请稍后重试。');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const tempPercent = Math.min(100, Math.max(15, (((localTemp ?? 24.5) - 5) / 35) * 100));
  const hrPercent = Math.min(100, Math.max(20, ((estimatedHeartRate - 50) / 70) * 100));

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col gap-5 max-w-5xl mx-auto pb-8 relative"
    >
      {/* 顶部品牌与输入模式切换 */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-1">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-violet-500/10 dark:bg-violet-500/15 border border-violet-500/20 text-[10px] font-mono-tech uppercase tracking-[0.18em] text-indigo-600 dark:text-violet-300">
            <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
            <span>DREAM TOPOLOGY // GLM-4</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 dark:text-white">
            梦境拓扑
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            捕捉醒来时的潜意识碎片，抽取荣格原型并绘制交互式星图
          </p>
        </div>

        <div className="relative flex p-1 glass-panel rounded-2xl w-fit self-start sm:self-end">
          <motion.div
            layoutId="captureInputTab"
            className="absolute inset-y-1 w-[calc(50%-4px)] bg-gradient-to-r from-indigo-600 to-violet-600 rounded-xl shadow-[0_4px_14px_rgba(99,102,241,0.35)]"
            initial={false}
            animate={{ x: inputMode === 'text' ? 0 : '100%' }}
            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
          />
          <button
            type="button"
            onClick={() => setInputMode('text')}
            className={`relative z-10 flex items-center gap-1.5 px-4 py-1.5 rounded-xl transition-colors duration-200 cursor-pointer ${
              inputMode === 'text' ? 'text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Keyboard size={14} />
            <span className="text-xs font-semibold tracking-wide">文字</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('voice')}
            className={`relative z-10 flex items-center gap-1.5 px-4 py-1.5 rounded-xl transition-colors duration-200 cursor-pointer ${
              inputMode === 'voice' ? 'text-white' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Mic size={14} className={isRecording ? 'animate-pulse' : ''} />
            <span className="text-xs font-semibold tracking-wide">语音</span>
          </button>
        </div>
      </header>

      {/* 内联提示条 */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-xs sm:text-sm"
          >
            <div className="flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 rounded-lg hover:bg-amber-500/15 transition-colors cursor-pointer"
              aria-label="关闭提示"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col lg:flex-row gap-5 relative z-10">
        {/* 左侧主输入星盘卡片 */}
        <section className="flex flex-col gap-4 flex-1 lg:w-[60%]">
          <div className="group relative glass-panel rounded-[2rem] p-5 sm:p-6 flex flex-col min-h-[370px] sm:min-h-[420px] transition-all duration-300">
            {/* 卡片顶栏 */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-400/25 flex items-center justify-center text-indigo-600 dark:text-violet-300">
                  <Sparkles size={16} />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">记录梦境信号</h2>
                  <p className="text-[10px] font-mono-tech text-slate-400 uppercase tracking-[0.16em]">Subconscious Journal</p>
                </div>
              </div>

              {/* Fast / Deep 切换 */}
              <div
                className="relative flex bg-slate-900/5 dark:bg-white/6 rounded-xl p-0.5 border border-slate-900/8 dark:border-white/10"
                title="Fast 快速响应 · Deep 深度心理学推理"
              >
                <motion.div
                  layoutId="analysisTab"
                  className="absolute inset-y-0.5 w-[calc(50%-2px)] bg-white dark:bg-indigo-500/35 border border-black/5 dark:border-indigo-400/40 rounded-[10px] shadow-xs"
                  initial={false}
                  animate={{ x: analysisMode === 'fast' ? 0 : '100%' }}
                  transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                />
                <button
                  type="button"
                  onClick={() => setAnalysisMode('fast')}
                  className={`relative z-10 px-3 py-1 rounded-[10px] text-[10px] font-mono-tech font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    analysisMode === 'fast' ? 'text-indigo-700 dark:text-white' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  Fast
                </button>
                <button
                  type="button"
                  onClick={() => setAnalysisMode('deep')}
                  className={`relative z-10 px-3 py-1 rounded-[10px] text-[10px] font-mono-tech font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    analysisMode === 'deep' ? 'text-indigo-700 dark:text-white' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                  }`}
                >
                  Deep
                </button>
              </div>
            </div>

            {/* 输入区域 */}
            <AnimatePresence mode="wait">
              {inputMode === 'voice' ? (
                <motion.div
                  key="voice"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="flex-1 flex flex-col items-center justify-center gap-6 py-4"
                >
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    {/* 慢速旋转星轨环 */}
                    <div className="absolute inset-0 rounded-full border border-dashed border-indigo-400/25 dark:border-violet-400/25 animate-spin-slow" />
                    <div className="absolute inset-3 rounded-full border border-indigo-400/15 dark:border-indigo-400/20" />

                    {isRecording && (
                      <>
                        {[1, 2, 3].map((i) => (
                          <motion.div
                            key={i}
                            className="absolute inset-4 rounded-full border-2 border-violet-400/40"
                            animate={{ scale: [1, 1.85], opacity: [0.55, 0] }}
                            transition={{ duration: 2.1, repeat: Infinity, delay: i * 0.65, ease: 'easeOut' }}
                          />
                        ))}
                        <motion.div
                          className="absolute inset-0 rounded-full bg-violet-500/15 blur-xl"
                          animate={{ opacity: [0.35, 0.75, 0.35] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                      </>
                    )}

                    <button
                      type="button"
                      onClick={toggleRecord}
                      className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 active:scale-92 cursor-pointer ${
                        isRecording
                          ? 'bg-gradient-to-tr from-rose-500 to-pink-500 shadow-[0_0_32px_rgba(244,63,94,0.45)]'
                          : 'bg-gradient-to-tr from-indigo-600 via-violet-600 to-sky-500 shadow-[0_12px_32px_rgba(99,102,241,0.45)] hover:shadow-[0_14px_40px_rgba(139,92,246,0.55)]'
                      }`}
                      aria-label={isRecording ? '停止语音捕捉' : '开始语音捕捉'}
                    >
                      {isRecording ? (
                        <div className="flex gap-1 items-center">
                          {[1, 2, 3, 4].map((i) => (
                            <motion.div
                              key={i}
                              className="w-1 bg-white rounded-full"
                              animate={{ height: [8, 24, 8] }}
                              transition={{ duration: 0.5, repeat: Infinity, delay: i * 0.1 }}
                            />
                          ))}
                        </div>
                      ) : (
                        <Mic size={28} className="text-white" />
                      )}
                    </button>
                  </div>

                  <div className="max-w-sm text-center space-y-1.5">
                    <p
                      className={`text-sm font-semibold tracking-tight transition-colors ${
                        isRecording ? 'text-violet-500 dark:text-violet-300' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {isRecording ? '正在实时捕捉潜意识声纹...' : '轻触星轨球，口述你刚醒来的梦'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 px-4">
                      {dreamText
                        ? `已捕获 ${dreamText.length} 字 · 可在下方编辑微调后生成拓扑`
                        : isRecording
                          ? '请开始讲述你的梦境画面、人物或情绪...'
                          : '“我梦见在一座漂浮于星海的玻璃高塔里飞翔...”'}
                    </p>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="text"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex-1 flex flex-col relative"
                >
                  <textarea
                    value={dreamText}
                    onChange={(e) => setDreamText(e.target.value)}
                    placeholder="写下你记得的梦境画面、关键意象、人物或醒来时的情绪波动……也可以点击下方示例梦境一键体验。"
                    className="w-full flex-1 min-h-[175px] bg-slate-900/[0.03] dark:bg-[#080B18]/65 border border-indigo-500/15 dark:border-indigo-400/15 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/15 rounded-2xl p-4 sm:p-5 text-sm leading-7 text-slate-800 dark:text-slate-100 focus:outline-none transition-all resize-none placeholder:text-slate-500/80 dark:placeholder:text-slate-400/70"
                  />
                  <div className="flex items-center justify-between mt-2 px-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {dreamText.length > 0 && dreamText.length < 5 ? '建议至少输入 5 个字以提取有效意象' : '支持中文 / 英文自然叙述'}
                    </span>
                    <span className="text-[11px] font-mono-tech text-slate-500 dark:text-slate-400">
                      {dreamText.length} chars
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* 语音模式转写审阅区 */}
            {dreamText && inputMode === 'voice' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-3">
                <div className="bg-slate-900/[0.04] dark:bg-white/[0.04] rounded-2xl p-3.5 border border-indigo-500/15">
                  <p className="text-[10px] font-mono-tech text-indigo-500 dark:text-violet-300 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                    语音转写结果（可微调）
                  </p>
                  <textarea
                    value={dreamText}
                    onChange={(e) => setDreamText(e.target.value)}
                    className="w-full bg-transparent text-xs leading-relaxed text-slate-700 dark:text-slate-200 focus:outline-none resize-none min-h-[56px]"
                  />
                </div>
              </motion.div>
            )}

            {/* 一键体验示例梦境 */}
            <div className="mt-4 pt-3.5 border-t border-slate-900/6 dark:border-white/8">
              <div className="flex items-center gap-1.5 text-[10px] font-mono-tech uppercase tracking-[0.16em] text-slate-400 mb-2">
                <Wand2 size={11} className="text-violet-400" />
                <span>快速试玩 · 一键填入示例梦境</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_DREAMS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => handleApplySample(sample.text)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium bg-indigo-500/8 hover:bg-indigo-500/16 dark:bg-white/[0.05] dark:hover:bg-violet-500/20 text-slate-600 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-violet-200 border border-indigo-500/12 dark:border-white/10 transition-colors cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 主行动按钮 */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isAnalyzing || !dreamText.trim()}
              className="group relative w-full mt-5 h-12 rounded-2xl overflow-hidden shadow-[0_12px_28px_-6px_rgba(99,102,241,0.5)] hover:shadow-[0_16px_36px_-6px_rgba(139,92,246,0.65)] active:scale-[0.985] transition-all duration-300 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
            >
              <div
                className={`absolute inset-0 transition-opacity duration-300 ${
                  !dreamText.trim() && !isAnalyzing
                    ? 'bg-slate-200 dark:bg-white/[0.08]'
                    : 'bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500 bg-[length:200%_auto] animate-gradient-x'
                }`}
              />
              <div
                className={`relative flex items-center justify-center gap-2.5 font-semibold text-xs sm:text-sm tracking-[0.12em] ${
                  !dreamText.trim() && !isAnalyzing ? 'text-slate-500 dark:text-slate-400' : 'text-white'
                }`}
              >
                {isAnalyzing ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <BrainCircuit size={17} className="group-hover:rotate-12 transition-transform duration-500" />
                )}
                <span>
                  {isAnalyzing
                    ? 'GLM-4 正在解构意象与绘制拓扑...'
                    : !dreamText.trim()
                      ? '请先输入或选择一个梦境示例'
                      : '生成潜意识拓扑解析'}
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* 右侧生理与体感遥测面板 */}
        <section className="flex flex-col gap-4 lg:w-[40%]">
          <div className="grid grid-cols-2 gap-3.5">
            <div className="glass-panel rounded-3xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-rose-500/12 flex items-center justify-center text-rose-500 dark:text-rose-400">
                    <Activity size={14} />
                  </div>
                  <span className="text-[10px] font-mono-tech font-semibold text-slate-400 uppercase tracking-wider">REM 心率</span>
                </div>
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                </span>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-bold font-mono-tech text-slate-900 dark:text-white tracking-tight">
                  {estimatedHeartRate}
                </span>
                <span className="text-[11px] font-mono-tech text-slate-400">bpm</span>
              </div>
              <div className="mt-3 w-full h-1.5 bg-slate-900/6 dark:bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  animate={{ width: `${hrPercent}%` }}
                  transition={{ type: 'spring', stiffness: 80, damping: 18 }}
                  className="h-full bg-gradient-to-r from-rose-400 to-pink-500 rounded-full"
                />
              </div>
            </div>

            <div className="glass-panel rounded-3xl p-4 sm:p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-xl bg-amber-500/12 flex items-center justify-center text-amber-500 dark:text-amber-400">
                  <Thermometer size={14} />
                </div>
                <span className="text-[10px] font-mono-tech font-semibold text-slate-400 uppercase tracking-wider">环境温度</span>
              </div>
              <div className="flex items-baseline gap-1">
                {isTempLoading ? (
                  <Loader2 size={18} className="animate-spin text-slate-400 my-1.5" />
                ) : (
                  <>
                    <span className="text-3xl font-bold font-mono-tech text-slate-900 dark:text-white tracking-tight">
                      {localTemp?.toFixed(1) || '24.5'}
                    </span>
                    <span className="text-[11px] font-mono-tech text-slate-400">°C</span>
                  </>
                )}
              </div>
              <div className="mt-3 w-full h-1.5 bg-slate-900/6 dark:bg-white/8 rounded-full overflow-hidden">
                <motion.div
                  animate={{ width: `${tempPercent}%` }}
                  transition={{ type: 'spring', stiffness: 80, damping: 18 }}
                  className="h-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-full"
                />
              </div>
            </div>
          </div>

          {/* 实时体感映射 */}
          <div className="glass-panel rounded-[2rem] p-5 sm:p-6 flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">实时体感映射</h3>
                  <p className="text-[10px] font-mono-tech text-slate-400 uppercase tracking-[0.15em] mt-0.5">
                    Real-time Sensory Telemetry
                  </p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-indigo-500/12 border border-indigo-400/20 flex items-center justify-center text-indigo-500 dark:text-sky-300">
                  <Activity size={16} />
                </div>
              </div>

              <div className="space-y-5">
                <CompactSlider
                  label="画面清晰度"
                  value={vividness}
                  color="bg-gradient-to-r from-sky-400 to-indigo-500"
                  icon={<Eye size={14} className="text-sky-400" />}
                />
                <CompactSlider
                  label="应激惊悚感"
                  value={terror}
                  color="bg-gradient-to-r from-rose-400 to-fuchsia-500"
                  icon={<Flame size={14} className="text-rose-400" />}
                />
                <CompactSlider
                  label="清醒控制力"
                  value={lucidity}
                  color="bg-gradient-to-r from-emerald-400 to-teal-400"
                  icon={<Compass size={14} className="text-emerald-400" />}
                />
              </div>
            </div>

            <div className="mt-6 p-3.5 rounded-2xl bg-indigo-500/[0.06] dark:bg-white/[0.04] border border-indigo-500/10 dark:border-white/8">
              <div className="flex items-center gap-1.5 mb-1">
                <Info size={12} className="text-indigo-400" />
                <span className="text-[10px] font-mono-tech font-semibold text-indigo-500 dark:text-violet-300 uppercase tracking-widest">
                  拓扑权重说明
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                系统会随输入文本实时推演清晰度、情绪载荷与 REM 心率，并在提交后与 GLM-4 意象抽取结果交叉生成你的潜意识拓扑图谱。
              </p>
            </div>
          </div>
        </section>
      </div>
    </motion.div>
  );
}

function CompactSlider({
  label,
  value,
  color,
  icon,
}: {
  label: string;
  value: number;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          <span className="shrink-0">{icon}</span>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tracking-wide">{label}</span>
        </div>
        <span className="text-xs font-mono-tech font-semibold text-indigo-600 dark:text-violet-300">{value}%</span>
      </div>
      <div className="h-2 w-full bg-slate-900/6 dark:bg-white/8 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className={`h-full ${color} rounded-full`}
          transition={{ type: 'spring', stiffness: 60, damping: 20 }}
        />
      </div>
    </div>
  );
}
