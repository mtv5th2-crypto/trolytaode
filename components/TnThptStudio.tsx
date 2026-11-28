import React, { useState, useMemo } from 'react';
import { Test, User } from '../types';
import { TnThptGenerationOptions, TnThptTopicQuota } from '../services/geminiService';
import { SAMPLE_INFORMATICS_TEST } from '../data/sampleExam';
import {
  GraduationCap,
  Sparkles,
  Clock,
  UploadCloud,
  CheckCircle2,
  FileCheck2,
  SlidersHorizontal,
  ArrowRight
} from 'lucide-react';

interface InformaticsTopicSpec {
  topic: string;
  defaultMC: number;
  defaultTF: number;
}

/**
 * Ma trận phân bố câu hỏi theo chuẩn Đề thi chính thức TN THPT môn Tin học (Mã đề 0501),
 * bỏ hoàn toàn các câu hỏi theo định hướng Khoa học máy tính (CS):
 * - Phần I (24 câu TN): CĐ1(4) + CĐ2(2) + CĐ3(3) + CĐ4(5) + CĐ5(4) + CĐ6(1) + Tin11 CĐ4(2) + Tin10 CĐ4(3) = 24
 * - Phần II (4 câu Đúng/Sai): Tin12 CĐ2(1) + Tin12 CĐ4(1) + Tin11 CĐ4(1) + Tin12 CĐ7(1) = 4
 */
const TN_THPT_INFORMATICS_MATRIX: InformaticsTopicSpec[] = [
  { topic: 'Tin học 12: Chủ đề 1 - Máy tính và xã hội tri thức.', defaultMC: 4, defaultTF: 0 },
  { topic: 'Tin học 12: Chủ đề 2 - Mạng máy tính và Internet.', defaultMC: 2, defaultTF: 1 },
  { topic: 'Tin học 12: Chủ đề 3 - Đạo đức, pháp luật và văn hoá trong môi trường số.', defaultMC: 3, defaultTF: 0 },
  { topic: 'Tin học 12: Chủ đề 4 - Giải quyết vấn đề với sự trợ giúp của máy tính.', defaultMC: 5, defaultTF: 1 },
  { topic: 'Tin học 12: Chủ đề 5 - Hướng nghiệp với tin học.', defaultMC: 4, defaultTF: 0 },
  { topic: 'Tin học 12: Chủ đề 6 - Máy tính và xã hội tri thức.', defaultMC: 1, defaultTF: 0 },
  { topic: 'Tin học 12: Chủ đề 7 - Ứng dụng tin học.', defaultMC: 0, defaultTF: 1 },
  { topic: 'Tin học 11: Chủ đề 4 - Giải quyết vấn đề với sự trợ giúp của máy tính.', defaultMC: 2, defaultTF: 1 },
  { topic: 'Tin học 10: Chủ đề 4 - Giải quyết vấn đề với sự trợ giúp của máy tính.', defaultMC: 3, defaultTF: 0 },
];

function computeTopicDistribution(selectedTopics: string[]): TnThptTopicQuota[] {
  const activeSpecs =
    selectedTopics.length === 0 || selectedTopics.length === TN_THPT_INFORMATICS_MATRIX.length
      ? TN_THPT_INFORMATICS_MATRIX
      : TN_THPT_INFORMATICS_MATRIX.filter(s => selectedTopics.includes(s.topic));

  // Nếu chọn đầy đủ 9 chuyên đề (hoặc chưa lọc riêng) -> giữ nguyên phân bố chuẩn tuyệt đối 24 TN + 4 Đ/S
  if (activeSpecs.length === TN_THPT_INFORMATICS_MATRIX.length) {
    return activeSpecs.map(s => ({
      topic: s.topic,
      mcCount: s.defaultMC,
      tfCount: s.defaultTF,
    }));
  }

  // Nếu giáo viên chọn một nhóm chuyên đề cụ thể -> chia tỉ lệ đúng tổng 24 TN và 4 Đ/S dựa theo trọng số chuẩn
  const distributeTotal = (weights: number[], total: number): number[] => {
    const sumWeights = weights.reduce((a, b) => a + b, 0);
    const effectiveWeights = sumWeights > 0 ? weights : weights.map(() => 1);
    const effectiveSum = effectiveWeights.reduce((a, b) => a + b, 0);

    const exact = effectiveWeights.map(w => (w * total) / effectiveSum);
    const floors = exact.map(v => Math.floor(v));
    let remainder = total - floors.reduce((a, b) => a + b, 0);

    const order = exact
      .map((v, idx) => ({ idx, frac: v - floors[idx], weight: effectiveWeights[idx] }))
      .sort((a, b) => b.frac - a.frac || b.weight - a.weight);

    for (let i = 0; i < remainder; i++) {
      floors[order[i % order.length].idx] += 1;
    }
    return floors;
  };

  const mcCounts = distributeTotal(
    activeSpecs.map(s => s.defaultMC),
    24
  );
  const tfCounts = distributeTotal(
    activeSpecs.map(s => s.defaultTF),
    4
  );

  return activeSpecs.map((s, idx) => ({
    topic: s.topic,
    mcCount: mcCounts[idx],
    tfCount: tfCounts[idx],
  }));
}

interface Props {
  currentUser?: User | null;
  isLoading: boolean;
  onGenerateTnThpt: (options: TnThptGenerationOptions) => Promise<void> | void;
  onLoadSampleExam: (sampleTest: Test) => void;
  onGoToManualUpload: () => void;
}

export const TnThptStudio: React.FC<Props> = ({
  isLoading,
  onGenerateTnThpt,
  onLoadSampleExam,
  onGoToManualUpload,
}) => {
  const [difficulty, setDifficulty] = useState<'basic' | 'standard' | 'advanced'>('standard');
  const [customTitle, setCustomTitle] = useState<string>(
    'ĐỀ THI THỬ TỐT NGHIỆP THPT - MÔN TIN HỌC'
  );
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [topicsFocus, setTopicsFocus] = useState<string>('');

  const toggleInformaticsTopic = (topic: string) => {
    setSelectedTopics(prev =>
      prev.includes(topic) ? prev.filter(t => t !== topic) : [...prev, topic]
    );
  };

  const activeDistribution = useMemo(
    () => computeTopicDistribution(selectedTopics),
    [selectedTopics]
  );

  const quotaByTopic = useMemo(() => {
    const map = new Map<string, TnThptTopicQuota>();
    for (const q of activeDistribution) {
      map.set(q.topic, q);
    }
    return map;
  }, [activeDistribution]);

  const numMC = 24;
  const numTF = 4;
  const duration = 50;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerateTnThpt({
      subject: 'Tin học',
      title: customTitle.trim() || 'ĐỀ THI THỬ TỐT NGHIỆP THPT - MÔN TIN HỌC',
      duration,
      difficulty,
      numMC,
      numTF,
      numShortAnswer: 0,
      selectedTopics: selectedTopics.length > 0 ? selectedTopics : undefined,
      topicDistribution: activeDistribution,
      topicsFocus: topicsFocus.trim() || undefined,
    });
  };

  const handleOpenInformaticsSample = () => {
    const cloned: Test = {
      ...JSON.parse(JSON.stringify(SAMPLE_INFORMATICS_TEST)),
      title: 'ĐỀ MINH HỌA TỐT NGHIỆP THPT - MÔN TIN HỌC (CHUẨN GDPT 2018)',
      subject: 'Tin học',
    };
    onLoadSampleExam(cloned);
  };

  const formatQuotaLabel = (mc: number, tf: number) => {
    const parts: string[] = [];
    if (mc > 0) parts.push(`${mc} TN`);
    if (tf > 0) parts.push(`${tf} Đ/S`);
    return parts.join(' + ') || '0';
  };

  return (
    <div className="space-y-4">
      {/* Main TN THPT Informatics Generator Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-lg border border-amber-200/80 overflow-hidden"
      >
        <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-rose-600 px-5 py-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-white/15 rounded-xl backdrop-blur-xs">
                <GraduationCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
                  TN THPT — Môn Tin học
                </h2>
                <p className="text-[11px] text-amber-100 font-medium">
                  SGK Kết nối tri thức với cuộc sống • Chuẩn YCCĐ Bộ GD&amp;ĐT
                </p>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-lg bg-white/20 text-[10px] font-bold uppercase tracking-wider">
              50 phút
            </span>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {/* Fixed Official Exam Structure Card */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-[11px] font-bold text-amber-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-amber-600" />
                <span>Phần I — Trắc nghiệm</span>
              </div>
              <div className="text-sm font-extrabold text-amber-950 mt-0.5">24 câu</div>
              <div className="text-[10px] text-amber-700/90">4 lựa chọn • 6.0 điểm</div>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200">
              <div className="text-[11px] font-bold text-indigo-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                <span>Phần II — Đúng / Sai</span>
              </div>
              <div className="text-sm font-extrabold text-indigo-950 mt-0.5">4 câu</div>
              <div className="text-[10px] text-indigo-700/90">16 ý nhỏ • 4.0 điểm (không gồm CS)</div>
            </div>
          </div>

          {/* Difficulty */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
              <span>Mức độ phân hóa</span>
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'basic', label: 'Cơ bản' },
                { id: 'standard', label: 'Chuẩn Bộ GD' },
                { id: 'advanced', label: 'Phân hóa 9–10đ' },
              ].map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDifficulty(item.id as 'basic' | 'standard' | 'advanced')}
                  className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                    difficulty === item.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title & 9 Informatics Focus Topics with exact distribution */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Tiêu đề đề thi
              </label>
              <input
                type="text"
                value={customTitle}
                onChange={e => setCustomTitle(e.target.value)}
                placeholder="VD: ĐỀ THI THỬ TỐT NGHIỆP THPT - MÔN TIN HỌC (LẦN 1)"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Phân bố câu hỏi theo 9 chuyên đề{' '}
                  <span className="font-semibold text-amber-700">
                    ({selectedTopics.length > 0 ? `Đã chọn ${selectedTopics.length}/9` : 'Chuẩn đủ 9 chuyên đề'})
                  </span>
                </label>
                <div className="flex items-center gap-2 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSelectedTopics(TN_THPT_INFORMATICS_MATRIX.map(s => s.topic))}
                    className="text-sky-700 hover:text-sky-900 hover:underline"
                  >
                    Chọn tất cả
                  </button>
                  {selectedTopics.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedTopics([])}
                      className="text-slate-500 hover:text-slate-800 hover:underline"
                    >
                      Bỏ chọn
                    </button>
                  )}
                </div>
              </div>
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-0.5">
                {TN_THPT_INFORMATICS_MATRIX.map(spec => {
                  const checked = selectedTopics.includes(spec.topic);
                  const liveQuota = quotaByTopic.get(spec.topic);
                  const isIncluded = Boolean(liveQuota);
                  const badgeText = liveQuota
                    ? formatQuotaLabel(liveQuota.mcCount, liveQuota.tfCount)
                    : formatQuotaLabel(spec.defaultMC, spec.defaultTF);
                  return (
                    <label
                      key={spec.topic}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition select-none ${
                        checked
                          ? 'bg-sky-50/80 border-sky-400 text-sky-950 font-semibold shadow-2xs'
                          : isIncluded
                          ? 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          : 'bg-slate-50/70 border-slate-200/80 text-slate-400 hover:border-slate-300 hover:text-slate-700'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleInformaticsTopic(spec.topic)}
                          className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0 cursor-pointer"
                        />
                        <span className="leading-snug">{spec.topic}</span>
                      </span>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                          isIncluded
                            ? 'bg-amber-50 border-amber-200 text-amber-800'
                            : 'bg-slate-100 border-slate-200 text-slate-400'
                        }`}
                      >
                        {badgeText}
                      </span>
                    </label>
                  );
                })}
              </div>
              <input
                type="text"
                value={topicsFocus}
                onChange={e => setTopicsFocus(e.target.value)}
                placeholder="Ghi chú thêm yêu cầu riêng (nếu có)..."
                className="mt-2 w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Summary bar */}
          <div className="flex items-center justify-between text-xs bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2 text-amber-900 font-semibold">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              Thời gian: 50 phút
            </span>
            <span>24 TN + 4 Đúng/Sai (Không gồm CS)</span>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md shadow-amber-600/25 transition flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isLoading ? 'Đang khởi tạo đề 24 TN + 4 Đ/S...' : 'Tạo đề TN THPT Tin học (24 TN + 4 Đ/S)'}</span>
          </button>
        </div>
      </form>

      {/* Quick Informatics Sample Exam & Upload */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            <span>Đề minh họa chuẩn Tin học (Mở ngay)</span>
          </h3>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={handleOpenInformaticsSample}
          className="w-full p-2.5 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 transition flex items-center justify-between text-left group"
        >
          <div>
            <div className="text-xs font-bold text-slate-800 group-hover:text-sky-800">
              Đề minh họa TN THPT Môn Tin học
            </div>
            <div className="text-[11px] text-slate-500">
              24 câu Trắc nghiệm + 4 câu Đúng/Sai chuẩn GDPT 2018
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0" />
        </button>

        <button
          type="button"
          onClick={onGoToManualUpload}
          className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-1.5"
        >
          <UploadCloud className="w-3.5 h-3.5 text-sky-600" />
          <span>Tải file Word/PDF đề TN THPT Tin học có sẵn</span>
        </button>
      </div>
    </div>
  );
};

export default TnThptStudio;
