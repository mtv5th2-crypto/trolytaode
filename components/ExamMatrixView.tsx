import React, { useState, useMemo } from 'react';
import { Test } from '../types';
import { generateExamMatrixAndSpecification, ExamMatrixData, formatQuestionSpecLabel } from '../utils/examMatrixData';
import { printExamMatrixWindow } from '../utils/examMatrixPrint';

interface Props {
  test: Test;
}

export const ExamMatrixView: React.FC<Props> = ({ test }) => {
  const [schoolName, setSchoolName] = useState('TRƯỜNG THPT TỊNH BIÊN');
  const [departmentName, setDepartmentName] = useState('TỔ: TOÁN-TIN');
  const [schoolYear, setSchoolYear] = useState('2025 - 2026');
  const [locationAndDate, setLocationAndDate] = useState(() => {
    const now = new Date();
    return `Ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
  });
  const [leadTitle, setLeadTitle] = useState('TỔ TRƯỞNG / PHÓ CHUYÊN MÔN');
  const [examinerTitle, setExaminerTitle] = useState('GVBM: MAI THANH VŨ');
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<'matrix' | 'spec' | 'both'>('both');

  const matrixData: ExamMatrixData = useMemo(() => {
    return generateExamMatrixAndSpecification(test, {
      schoolName,
      departmentName,
      schoolYear,
      locationAndDate,
      examinerTitle,
      leadTitle,
    });
  }, [test, schoolName, departmentName, schoolYear, locationAndDate, examinerTitle, leadTitle]);

  const handlePrint = () => {
    printExamMatrixWindow(matrixData);
  };

  const { rows, totals } = matrixData;

  // Gom các dòng theo Chủ đề để hiển thị rowspan cho cột Chủ đề / Chương
  const topicRowCounts = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach(r => {
      map.set(r.topicName, (map.get(r.topicName) || 0) + 1);
    });
    return map;
  }, [rows]);

  const renderedTopics = useMemo(() => new Set<string>(), [rows]);

  return (
    <div className="mt-12 pt-8 border-t-4 border-slate-300 print:border-none print:mt-4 print:pt-0">
      {/* Action Header */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-4 rounded-xl shadow-md mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <svg className="w-6 h-6 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-lg md:text-xl flex items-center gap-2">
              MA TRẬN & BẢNG ĐẶC TẢ ĐỀ KIỂM TRA
              <span className="text-xs bg-yellow-400 text-slate-900 font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">
                Chuẩn GDPT 2018
              </span>
            </h3>
            <p className="text-xs text-blue-100">
              Môn {matrixData.subjectGrade} • {rows.length} đơn vị kiến thức • {totals.grandTotalByLevel.total} câu/ý • Tự động đồng bộ theo đề kiểm tra
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-white/10 p-1 rounded-lg flex text-xs">
            <button
              onClick={() => setActiveTab('both')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${activeTab === 'both' ? 'bg-white text-blue-900 shadow' : 'text-blue-100 hover:text-white'}`}
            >
              Cả hai bảng
            </button>
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${activeTab === 'matrix' ? 'bg-white text-blue-900 shadow' : 'text-blue-100 hover:text-white'}`}
            >
              Ma trận đề
            </button>
            <button
              onClick={() => setActiveTab('spec')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${activeTab === 'spec' ? 'bg-white text-blue-900 shadow' : 'text-blue-100 hover:text-white'}`}
            >
              Bảng đặc tả
            </button>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="px-3 py-1.5 bg-white/20 hover:bg-white/30 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
            title="Tùy chỉnh thông tin trường, tổ chuyên môn, năm học..."
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            {isEditing ? 'Đóng cấu hình' : 'Tùy chỉnh thông tin'}
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition transform active:scale-95"
            title="In Ma trận & Bản đặc tả theo chuẩn A4 khổ ngang của Bộ GD&ĐT"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            In Ma trận & Bản đặc tả
          </button>
        </div>
      </div>

      {/* Inline Quick Configuration Panel */}
      {isEditing && (
        <div className="mb-6 p-4 bg-slate-50 border border-slate-300 rounded-xl shadow-inner no-print">
          <h4 className="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider flex items-center gap-2">
            <span>⚙️</span> Cấu hình thông tin tiêu đề văn bản (Bộ GD&ĐT)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tên Trường:</label>
              <input
                type="text"
                value={schoolName}
                onChange={e => setSchoolName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tổ chuyên môn:</label>
              <input
                type="text"
                value={departmentName}
                onChange={e => setDepartmentName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Năm học:</label>
              <input
                type="text"
                value={schoolYear}
                onChange={e => setSchoolYear(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Địa danh & Ngày tháng ký:</label>
              <input
                type="text"
                value={locationAndDate}
                onChange={e => setLocationAndDate(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Chức danh ký duyệt:</label>
              <input
                type="text"
                value={leadTitle}
                onChange={e => setLeadTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Chức danh người ra đề:</label>
              <input
                type="text"
                value={examinerTitle}
                onChange={e => setExaminerTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. BẢNG MA TRẬN ĐỀ KIỂM TRA (PAGES 1-2) */}
      {/* ========================================================================= */}
      {(activeTab === 'both' || activeTab === 'matrix') && (
        <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-300 shadow-sm mb-10 overflow-x-auto">
          {/* Header văn bản */}
          <div className="grid grid-cols-2 gap-4 mb-6 text-center">
            <div>
              <div className="font-bold text-sm uppercase text-slate-800 tracking-wide">{matrixData.schoolName}</div>
              <div className="font-bold text-sm uppercase text-slate-800 tracking-wide">{matrixData.departmentName}</div>
            </div>
            <div>
              <div className="font-bold text-base uppercase text-slate-900 tracking-wide">MA TRẬN ĐỀ KIỂM TRA</div>
              <div className="font-bold text-sm uppercase text-slate-800">MÔN: {matrixData.subjectGrade}</div>
              <div className="font-bold text-xs uppercase text-slate-700">NĂM HỌC: {matrixData.schoolYear}</div>
            </div>
          </div>

          {/* Bảng Ma trận */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-xs text-slate-900 min-w-[900px]">
              <thead>
                <tr className="bg-slate-100 text-center font-bold">
                  <th rowSpan={3} className="border border-black p-1.5 w-8">TT</th>
                  <th rowSpan={3} className="border border-black p-1.5 w-36">Chủ đề/ Chương</th>
                  <th rowSpan={3} className="border border-black p-1.5 w-48">Nội dung/ đơn vị kiến thức</th>
                  <th colSpan={12} className="border border-black p-1.5">Mức độ đánh giá</th>
                  <th colSpan={3} rowSpan={2} className="border border-black p-1.5">Tổng</th>
                  <th rowSpan={3} className="border border-black p-1.5 w-20">Tỉ lệ % điểm</th>
                </tr>
                <tr className="bg-slate-100 text-center font-bold">
                  <th colSpan={9} className="border border-black p-1">TNKQ</th>
                  <th colSpan={3} className="border border-black p-1">Tự luận</th>
                </tr>
                <tr className="bg-slate-50 text-center font-bold">
                  {/* TNKQ Nhiều lựa chọn */}
                  <th colSpan={3} className="border border-black p-1 text-[11px]">
                    Nhiều lựa chọn
                    <div className="grid grid-cols-3 font-normal text-[10px] mt-0.5 border-t border-black">
                      <span className="p-0.5 border-r border-black font-semibold">Biết</span>
                      <span className="p-0.5 border-r border-black font-semibold">Hiểu</span>
                      <span className="p-0.5 font-semibold">Vận dụng</span>
                    </div>
                  </th>
                  {/* TNKQ Đúng - Sai */}
                  <th colSpan={3} className="border border-black p-1 text-[11px]">
                    "Đúng – Sai"
                    <div className="grid grid-cols-3 font-normal text-[10px] mt-0.5 border-t border-black">
                      <span className="p-0.5 border-r border-black font-semibold">Biết</span>
                      <span className="p-0.5 border-r border-black font-semibold">Hiểu</span>
                      <span className="p-0.5 font-semibold">Vận dụng</span>
                    </div>
                  </th>
                  {/* TNKQ Trả lời ngắn */}
                  <th colSpan={3} className="border border-black p-1 text-[11px]">
                    Trả lời ngắn
                    <div className="grid grid-cols-3 font-normal text-[10px] mt-0.5 border-t border-black">
                      <span className="p-0.5 border-r border-black font-semibold">Biết</span>
                      <span className="p-0.5 border-r border-black font-semibold">Hiểu</span>
                      <span className="p-0.5 font-semibold">Vận dụng</span>
                    </div>
                  </th>
                  {/* Tự luận */}
                  <th colSpan={3} className="border border-black p-1 text-[11px]">
                    Tự luận
                    <div className="grid grid-cols-3 font-normal text-[10px] mt-0.5 border-t border-black">
                      <span className="p-0.5 border-r border-black font-semibold">Biết</span>
                      <span className="p-0.5 border-r border-black font-semibold">Hiểu</span>
                      <span className="p-0.5 font-semibold">Vận dụng</span>
                    </div>
                  </th>
                  {/* Tổng cột */}
                  <th className="border border-black p-0.5 text-[10px] w-9">Biết</th>
                  <th className="border border-black p-0.5 text-[10px] w-9">Hiểu</th>
                  <th className="border border-black p-0.5 text-[10px] w-9">Vận dụng</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const isFirstOfTopic = !renderedTopics.has(row.topicName);
                  if (isFirstOfTopic) {
                    renderedTopics.add(row.topicName);
                  }
                  const topicCount = topicRowCounts.get(row.topicName) || 1;

                  return (
                    <tr key={idx} className="hover:bg-blue-50/40 transition">
                      {/* TT */}
                      <td className="border border-black p-1 text-center font-medium">{row.tt}</td>

                      {/* Chủ đề / Chương (rowspan) */}
                      {isFirstOfTopic && (
                        <td
                          rowSpan={topicCount}
                          className="border border-black p-2 font-bold text-slate-800 uppercase align-middle text-center bg-slate-50/50"
                        >
                          {row.topicName}
                        </td>
                      )}

                      {/* Nội dung / đơn vị kiến thức */}
                      <td className="border border-black p-1.5 leading-snug">{row.unitName}</td>

                      {/* TNKQ Nhiều lựa chọn */}
                      <td className="border border-black p-1 text-center font-semibold">{row.mc.knowledge || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.mc.comprehension || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.mc.application || ''}</td>

                      {/* TNKQ Đúng - Sai */}
                      <td className="border border-black p-1 text-center font-semibold">{row.tf.knowledge || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.tf.comprehension || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.tf.application || ''}</td>

                      {/* TNKQ Trả lời ngắn */}
                      <td className="border border-black p-1 text-center font-semibold">{row.shortAnswer.knowledge || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.shortAnswer.comprehension || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.shortAnswer.application || ''}</td>

                      {/* Tự luận */}
                      <td className="border border-black p-1 text-center font-semibold">{row.essay.knowledge || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.essay.comprehension || ''}</td>
                      <td className="border border-black p-1 text-center font-semibold">{row.essay.application || ''}</td>

                      {/* Tổng */}
                      <td className="border border-black p-1 text-center font-bold bg-slate-50">{row.totalByLevel.knowledge || ''}</td>
                      <td className="border border-black p-1 text-center font-bold bg-slate-50">{row.totalByLevel.comprehension || ''}</td>
                      <td className="border border-black p-1 text-center font-bold bg-slate-50">{row.totalByLevel.application || ''}</td>

                      {/* Tỉ lệ % điểm */}
                      <td className="border border-black p-1 text-center font-bold bg-slate-50 leading-tight">
                        {row.percentage}%
                        <div className="text-[10px] font-normal text-slate-600">
                          ({row.totalPoints.toFixed(1).replace('.', ',')} điểm)
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {/* Hàng: Tổng số câu và ý */}
                <tr className="bg-slate-100 font-bold text-center">
                  <td colSpan={3} className="border border-black p-1.5 text-right pr-3">
                    Tổng số câu và ý
                  </td>
                  {/* MC */}
                  <td className="border border-black p-1">{totals.mc.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.mc.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.mc.application || 0}</td>
                  {/* TF */}
                  <td className="border border-black p-1">{totals.tf.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.tf.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.tf.application || 0}</td>
                  {/* Short */}
                  <td className="border border-black p-1">{totals.shortAnswer.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.shortAnswer.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.shortAnswer.application || 0}</td>
                  {/* Essay */}
                  <td className="border border-black p-1">{totals.essay.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.essay.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.essay.application || 0}</td>
                  {/* Grand by level */}
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.grandTotalByLevel.knowledge}</td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.grandTotalByLevel.comprehension}</td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.grandTotalByLevel.application}</td>
                  {/* Grand total */}
                  <td className="border border-black p-1 bg-yellow-200 text-sm font-extrabold">{totals.grandTotalByLevel.total}</td>
                </tr>

                {/* Hàng: Tổng số điểm */}
                <tr className="bg-slate-100 font-bold text-center">
                  <td colSpan={3} className="border border-black p-1.5 text-right pr-3">
                    Tổng số điểm
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.mc.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.tf.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.shortAnswer.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.essay.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.totalPointsByLevel.knowledge.toFixed(1).replace('.', ',')}</td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.totalPointsByLevel.comprehension.toFixed(1).replace('.', ',')}</td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.totalPointsByLevel.application.toFixed(1).replace('.', ',')}</td>
                  <td className="border border-black p-1 bg-yellow-200 text-sm font-extrabold">{totals.totalPointsByLevel.total.toFixed(0)}</td>
                </tr>

                {/* Hàng: Tỉ lệ % */}
                <tr className="bg-slate-100 font-bold text-center">
                  <td colSpan={3} className="border border-black p-1.5 text-right pr-3">
                    Tỉ lệ %
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {Math.round((totals.mc.points / totals.totalPointsByLevel.total) * 100)}%
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {Math.round((totals.tf.points / totals.totalPointsByLevel.total) * 100)}%
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    0%
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {Math.round((totals.essay.points / totals.totalPointsByLevel.total) * 100)}%
                  </td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.percentageByLevel.knowledge}%</td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.percentageByLevel.comprehension}%</td>
                  <td className="border border-black p-1 bg-yellow-100/60">{totals.percentageByLevel.application}%</td>
                  <td className="border border-black p-1 bg-yellow-200 text-sm font-extrabold">{totals.percentageByLevel.total}%</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (PAGES 3-7) */}
      {/* ========================================================================= */}
      {(activeTab === 'both' || activeTab === 'spec') && (
        <div className="bg-white p-4 md:p-6 rounded-xl border border-slate-300 shadow-sm mb-6 overflow-x-auto">
          {/* Header văn bản */}
          <div className="grid grid-cols-2 gap-4 mb-6 text-center">
            <div>
              <div className="font-bold text-sm uppercase text-slate-800 tracking-wide">{matrixData.schoolName}</div>
              <div className="font-bold text-sm uppercase text-slate-800 tracking-wide">{matrixData.departmentName}</div>
            </div>
            <div>
              <div className="font-bold text-base uppercase text-slate-900 tracking-wide">BẢNG ĐẶC TẢ ĐỀ KIỂM TRA</div>
              <div className="font-bold text-sm uppercase text-slate-800">MÔN: {matrixData.subjectGrade}</div>
              <div className="font-bold text-xs uppercase text-slate-700">NĂM HỌC: {matrixData.schoolYear}</div>
            </div>
          </div>

          {/* Bảng Đặc tả */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-xs text-slate-900 min-w-[1000px]">
              <thead>
                <tr className="bg-slate-100 text-center font-bold">
                  <th rowSpan={3} className="border border-black p-1.5 w-8">TT</th>
                  <th rowSpan={3} className="border border-black p-1.5 w-32">Chủ đề/ Chương</th>
                  <th rowSpan={3} className="border border-black p-1.5 w-40">Nội dung/ đơn vị kiến thức</th>
                  <th rowSpan={3} className="border border-black p-1.5 min-w-[280px]">Yêu cầu cần đạt</th>
                  <th colSpan={12} className="border border-black p-1.5">Mức độ đánh giá</th>
                </tr>
                <tr className="bg-slate-100 text-center font-bold">
                  <th colSpan={9} className="border border-black p-1">TNKQ</th>
                  <th colSpan={3} className="border border-black p-1">Tự luận</th>
                </tr>
                <tr className="bg-slate-50 text-center font-bold">
                  {/* TNKQ Nhiều lựa chọn */}
                  <th className="border border-black p-1 w-12 text-[10px]">Biết</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Hiểu</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Vận dụng</th>

                  {/* TNKQ Đúng - Sai */}
                  <th className="border border-black p-1 w-12 text-[10px]">Biết</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Hiểu</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Vận dụng</th>

                  {/* TNKQ Trả lời ngắn */}
                  <th className="border border-black p-1 w-12 text-[10px]">Biết</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Hiểu</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Vận dụng</th>

                  {/* Tự luận */}
                  <th className="border border-black p-1 w-12 text-[10px]">Biết</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Hiểu</th>
                  <th className="border border-black p-1 w-12 text-[10px]">Vận dụng</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const renderedSpecTopics = new Set<string>();
                  // Format question labels
                  const mcK = formatQuestionSpecLabel('mc', row.mc.qIndicesKnowledge, 'knowledge');
                  const mcC = formatQuestionSpecLabel('mc', row.mc.qIndicesComprehension, 'comprehension');
                  const mcA = formatQuestionSpecLabel('mc', row.mc.qIndicesApplication, 'application');

                  const tfK = formatQuestionSpecLabel('tf', row.tf.labelsKnowledge, 'knowledge');
                  const tfC = formatQuestionSpecLabel('tf', row.tf.labelsComprehension, 'comprehension');
                  const tfA = formatQuestionSpecLabel('tf', row.tf.labelsApplication, 'application');

                  const esK = formatQuestionSpecLabel('essay', row.essay.qIndicesKnowledge, 'knowledge');
                  const esC = formatQuestionSpecLabel('essay', row.essay.qIndicesComprehension, 'comprehension');
                  const esA = formatQuestionSpecLabel('essay', row.essay.qIndicesApplication, 'application');

                  return (
                    <tr key={idx} className="hover:bg-blue-50/40 transition align-top">
                      {/* TT */}
                      <td className="border border-black p-1 text-center font-medium">{row.tt}</td>

                      {/* Chủ đề / Chương */}
                      <td className="border border-black p-2 font-bold text-slate-800 uppercase text-center bg-slate-50/50">
                        {row.topicName}
                      </td>

                      {/* Nội dung / đơn vị kiến thức */}
                      <td className="border border-black p-2 font-semibold leading-snug">{row.unitName}</td>

                      {/* Yêu cầu cần đạt phân theo 3 mức độ */}
                      <td className="border border-black p-2 text-left leading-relaxed">
                        {row.outcomes.knowledge.length > 0 && (
                          <div className="mb-2">
                            <span className="font-bold text-slate-900 underline block mb-0.5">Nhận biết</span>
                            {row.outcomes.knowledge.map((item, i) => (
                              <div key={i} className="pl-2 -indent-2 text-slate-800 mb-0.5">
                                – {item}
                              </div>
                            ))}
                          </div>
                        )}
                        {row.outcomes.comprehension.length > 0 && (
                          <div className="mb-2">
                            <span className="font-bold text-slate-900 underline block mb-0.5">Thông hiểu</span>
                            {row.outcomes.comprehension.map((item, i) => (
                              <div key={i} className="pl-2 -indent-2 text-slate-800 mb-0.5">
                                – {item}
                              </div>
                            ))}
                          </div>
                        )}
                        {row.outcomes.application.length > 0 && (
                          <div>
                            <span className="font-bold text-slate-900 underline block mb-0.5">Vận dụng</span>
                            {row.outcomes.application.map((item, i) => (
                              <div key={i} className="pl-2 -indent-2 text-slate-800 mb-0.5">
                                – {item}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* TNKQ Nhiều lựa chọn: Biết - Hiểu - Vận dụng */}
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {mcK}
                      </td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {mcC}
                      </td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {mcA}
                      </td>

                      {/* TNKQ Đúng - Sai: Biết - Hiểu - Vận dụng */}
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {tfK}
                      </td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {tfC}
                      </td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {tfA}
                      </td>

                      {/* TNKQ Trả lời ngắn */}
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]"></td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]"></td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]"></td>

                      {/* Tự luận */}
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {esK}
                      </td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {esC}
                      </td>
                      <td className="border border-black p-1 text-center font-semibold whitespace-pre-line leading-tight text-[11px]">
                        {esA}
                      </td>
                    </tr>
                  );
                })}

                {/* Hàng: Tổng số câu và ý */}
                <tr className="bg-slate-100 font-bold text-center">
                  <td colSpan={4} className="border border-black p-1.5 text-right pr-3">
                    Tổng số câu và ý
                  </td>
                  <td className="border border-black p-1">{totals.mc.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.mc.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.mc.application || 0}</td>
                  <td className="border border-black p-1">{totals.tf.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.tf.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.tf.application || 0}</td>
                  <td className="border border-black p-1">0</td>
                  <td className="border border-black p-1">0</td>
                  <td className="border border-black p-1">0</td>
                  <td className="border border-black p-1">{totals.essay.knowledge || 0}</td>
                  <td className="border border-black p-1">{totals.essay.comprehension || 0}</td>
                  <td className="border border-black p-1">{totals.essay.application || 0}</td>
                </tr>

                {/* Hàng: Tổng số điểm */}
                <tr className="bg-slate-100 font-bold text-center">
                  <td colSpan={4} className="border border-black p-1.5 text-right pr-3">
                    Tổng số điểm
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.mc.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.tf.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.shortAnswer.points.toFixed(1).replace('.', ',')}
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {totals.essay.points.toFixed(1).replace('.', ',')}
                  </td>
                </tr>

                {/* Hàng: Tỉ lệ % */}
                <tr className="bg-slate-100 font-bold text-center">
                  <td colSpan={4} className="border border-black p-1.5 text-right pr-3">
                    Tỉ lệ %
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {Math.round((totals.mc.points / totals.totalPointsByLevel.total) * 100)}%
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {Math.round((totals.tf.points / totals.totalPointsByLevel.total) * 100)}%
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    0%
                  </td>
                  <td colSpan={3} className="border border-black p-1">
                    {Math.round((totals.essay.points / totals.totalPointsByLevel.total) * 100)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Khối chữ ký (trang 7 của PDF) */}
          <div className="grid grid-cols-2 gap-8 mt-8 text-center text-xs">
            <div>
              <div className="font-bold uppercase tracking-wider text-slate-800">{matrixData.leadTitle}</div>
              <div className="italic text-slate-500 mt-1">(Ký và ghi rõ họ tên)</div>
              <div className="h-16"></div>
            </div>
            <div>
              <div className="italic text-slate-600 mb-1">{matrixData.locationAndDate}</div>
              <div className="font-bold uppercase tracking-wider text-slate-800">{matrixData.examinerTitle}</div>
              <div className="italic text-slate-500 mt-1">(Ký và ghi rõ họ tên)</div>
              <div className="h-16"></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
