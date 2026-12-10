import React, { useState, useMemo } from 'react';
import { Test } from '../types';
import {
  generateExamMatrixAndSpecification,
  ExamMatrixData,
  formatQuestionSpecLabel,
} from '../utils/examMatrixData';
import { printExamMatrixWindow } from '../utils/examMatrixPrint';
import { generateExamMatrixDocx } from '../utils/docxGenerator';

interface Props {
  test: Test;
}

const formatDecimalVi = (num: number, digits = 1): string => {
  const rounded = Number(num || 0);
  if (digits === 0) return String(Math.round(rounded));
  return rounded.toFixed(digits).replace('.', ',');
};

export const ExamMatrixView: React.FC<Props> = ({ test }) => {
  const [schoolName, setSchoolName] = useState('TRƯỜNG THPT TỊNH BIÊN');
  const [departmentName, setDepartmentName] = useState('TỔ: TOÁN-TIN');
  const [schoolYear, setSchoolYear] = useState('2026 - 2027');
  const [locationAndDate, setLocationAndDate] = useState(() => {
    const now = new Date();
    return `Thới Sơn, ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
  });
  const [leadTitle, setLeadTitle] = useState('TỔ PHÓ CHUYÊN MÔN');
  const [leadName, setLeadName] = useState('');
  const [examinerTitle, setExaminerTitle] = useState('GVBM');
  const [examinerName, setExaminerName] = useState('Mai Thanh Vũ');
  const [isEditing, setIsEditing] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [activeTab, setActiveTab] = useState<'matrix' | 'spec' | 'both'>('both');

  const matrixData: ExamMatrixData = useMemo(() => {
    return generateExamMatrixAndSpecification(test, {
      schoolName,
      departmentName,
      schoolYear,
      locationAndDate,
      examinerTitle,
      examinerName,
      leadTitle,
      leadName,
    });
  }, [test, schoolName, departmentName, schoolYear, locationAndDate, examinerTitle, examinerName, leadTitle, leadName]);

  const handlePrint = () => {
    printExamMatrixWindow(matrixData);
  };

  const handleExportWord = async () => {
    try {
      setIsExportingWord(true);
      const blob = await generateExamMatrixDocx(matrixData);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeTitle = (test.title || 'De_Kiem_Tra')
        .replace(/[^a-zA-Z0-9\u00C0-\u1EF9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      a.download = `MaTran_DacTa_${safeTitle}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExportingWord(false);
    }
  };

  const { rows, totals } = matrixData;

  const topicRowCounts = useMemo(() => {
    const map = new Map<string, number>();
    rows.forEach((r) => {
      map.set(r.topicName, (map.get(r.topicName) || 0) + 1);
    });
    return map;
  }, [rows]);

  const renderedMatrixTopics = new Set<string>();
  const renderedSpecTopics = new Set<string>();

  const totalPointsDenominator = totals.totalPointsByLevel.total > 0 ? totals.totalPointsByLevel.total : 10;
  const specTitle = matrixData.examTitle.replace('MA TRẬN', 'BẢNG ĐẶC TẢ');

  return (
    <div className="mt-12 pt-8 border-t-4 border-slate-300 print:border-none print:mt-4 print:pt-0">
      {/* Action Header */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white p-4 rounded-xl shadow-md mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <svg className="w-6 h-6 text-yellow-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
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
              {matrixData.subjectGrade} • {rows.length} đơn vị kiến thức • {totals.grandTotalByLevel.total} câu/ý • Theo mẫu chính thức
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-white/10 p-1 rounded-lg flex text-xs">
            <button
              onClick={() => setActiveTab('both')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                activeTab === 'both' ? 'bg-white text-blue-900 shadow' : 'text-blue-100 hover:text-white'
              }`}
            >
              Cả hai bảng
            </button>
            <button
              onClick={() => setActiveTab('matrix')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                activeTab === 'matrix' ? 'bg-white text-blue-900 shadow' : 'text-blue-100 hover:text-white'
              }`}
            >
              Ma trận đề
            </button>
            <button
              onClick={() => setActiveTab('spec')}
              className={`px-3 py-1.5 rounded-md font-medium transition ${
                activeTab === 'spec' ? 'bg-white text-blue-900 shadow' : 'text-blue-100 hover:text-white'
              }`}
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
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              />
            </svg>
            {isEditing ? 'Đóng cấu hình' : 'Tùy chỉnh thông tin'}
          </button>

          <button
            onClick={handleExportWord}
            disabled={isExportingWord}
            className="px-3.5 py-1.5 bg-emerald-400 hover:bg-emerald-300 disabled:opacity-60 text-slate-900 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition transform active:scale-95"
            title="Xuất file Word (.docx) khổ ngang A4 gồm Ma trận & Bảng đặc tả theo mẫu đính kèm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            {isExportingWord ? 'Đang xuất Word...' : 'Xuất Word (.docx)'}
          </button>

          <button
            onClick={handlePrint}
            className="px-4 py-1.5 bg-yellow-400 hover:bg-yellow-300 text-slate-900 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition transform active:scale-95"
            title="In Ma trận & Bản đặc tả theo chuẩn A4 khổ ngang của Bộ GD&ĐT"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            In Ma trận & Bản đặc tả
          </button>
        </div>
      </div>

      {/* Inline Quick Configuration Panel */}
      {isEditing && (
        <div className="mb-6 p-4 bg-slate-50 border border-slate-300 rounded-xl shadow-inner no-print">
          <h4 className="text-sm font-bold text-slate-700 mb-3 uppercase tracking-wider">
            Cấu hình thông tin tiêu đề văn bản (Bộ GD&ĐT)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tên Trường:</label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Tổ chuyên môn:</label>
              <input
                type="text"
                value={departmentName}
                onChange={(e) => setDepartmentName(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Năm học:</label>
              <input
                type="text"
                value={schoolYear}
                onChange={(e) => setSchoolYear(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Địa danh & Ngày tháng ký:</label>
              <input
                type="text"
                value={locationAndDate}
                onChange={(e) => setLocationAndDate(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Chức danh & Họ tên ký duyệt:</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={leadTitle}
                  onChange={(e) => setLeadTitle(e.target.value)}
                  placeholder="TỔ PHÓ CHUYÊN MÔN"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={leadName}
                  onChange={(e) => setLeadName(e.target.value)}
                  placeholder="Họ tên (tùy chọn)"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Chức danh & Họ tên GVBM:</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={examinerTitle}
                  onChange={(e) => setExaminerTitle(e.target.value)}
                  placeholder="GVBM"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={examinerName}
                  onChange={(e) => setExaminerName(e.target.value)}
                  placeholder="Họ tên giáo viên"
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. MA TRẬN ĐỀ KIỂM TRA (Chuẩn mẫu PDF đính kèm) */}
      {/* ========================================================================= */}
      {(activeTab === 'both' || activeTab === 'matrix') && (
        <div
          className="bg-white p-5 md:p-8 rounded-xl border border-slate-300 shadow-sm mb-10 overflow-x-auto text-black"
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
        >
          {/* Header văn bản 2 cột chuẩn PDF */}
          <div className="grid grid-cols-12 gap-4 mb-5 text-center items-start">
            <div className="col-span-5">
              <div className="text-[14px] uppercase text-black leading-snug">{matrixData.schoolName}</div>
              <div className="font-bold text-[14px] uppercase text-black leading-snug">{matrixData.departmentName}</div>
            </div>
            <div className="col-span-7">
              <div className="font-bold text-[15px] uppercase text-black leading-snug">{matrixData.examTitle}</div>
              <div className="font-bold text-[14px] uppercase text-black leading-snug">{matrixData.subjectGrade}</div>
              <div className="font-bold text-[14px] uppercase text-black leading-snug">{matrixData.schoolYear}</div>
            </div>
          </div>

          {/* Bảng Ma trận 19 cột chuẩn */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-[12px] text-black min-w-[960px]">
              <thead>
                <tr className="text-center font-bold bg-white">
                  <th rowSpan={4} className="border border-black px-1.5 py-1.5 w-8 align-middle">
                    TT
                  </th>
                  <th rowSpan={4} className="border border-black px-2 py-1.5 w-28 align-middle">
                    Chủ đề/
                    <br />
                    Chương
                  </th>
                  <th rowSpan={4} className="border border-black px-2 py-1.5 w-44 align-middle">
                    Nội dung/
                    <br />
                    đơn vị kiến thức
                  </th>
                  <th colSpan={12} className="border border-black px-1.5 py-1.5 align-middle">
                    Mức độ đánh giá
                  </th>
                  <th colSpan={3} rowSpan={2} className="border border-black px-1.5 py-1.5 align-middle">
                    Tổng
                  </th>
                  <th rowSpan={4} className="border border-black px-1.5 py-1.5 w-20 align-middle">
                    Tỉ lệ
                    <br />%<br />
                    điểm
                  </th>
                </tr>
                <tr className="text-center font-bold bg-white">
                  <th colSpan={9} className="border border-black px-1.5 py-1 align-middle">
                    TNKQ
                  </th>
                  <th colSpan={3} className="border border-black px-1.5 py-1 align-middle">
                    Tự luận
                  </th>
                </tr>
                <tr className="text-center font-bold bg-white">
                  <th colSpan={3} className="border border-black px-1 py-1 align-middle">
                    Nhiều lựa chọn
                  </th>
                  <th colSpan={3} className="border border-black px-1 py-1 align-middle">
                    “Đúng – Sai”
                  </th>
                  <th colSpan={3} className="border border-black px-1 py-1 align-middle">
                    Trả lời ngắn
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-9 align-middle">
                    Biết
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-9 align-middle">
                    Hiểu
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-11 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-9 align-middle">
                    Biết
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-9 align-middle">
                    Hiểu
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-11 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                </tr>
                <tr className="text-center font-bold bg-white">
                  <th className="border border-black px-1 py-1 w-9 align-middle">Biết</th>
                  <th className="border border-black px-1 py-1 w-9 align-middle">Hiểu</th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                  <th className="border border-black px-1 py-1 w-9 align-middle">Biết</th>
                  <th className="border border-black px-1 py-1 w-9 align-middle">Hiểu</th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                  <th className="border border-black px-1 py-1 w-9 align-middle">Biết</th>
                  <th className="border border-black px-1 py-1 w-9 align-middle">Hiểu</th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const isFirstOfTopic = !renderedMatrixTopics.has(row.topicName);
                  if (isFirstOfTopic) {
                    renderedMatrixTopics.add(row.topicName);
                  }
                  const topicCount = topicRowCounts.get(row.topicName) || 1;

                  return (
                    <tr key={idx} className="align-middle">
                      {isFirstOfTopic && (
                        <>
                          <td rowSpan={topicCount} className="border border-black px-1.5 py-1.5 text-center align-middle">
                            {row.tt}
                          </td>
                          <td
                            rowSpan={topicCount}
                            className="border border-black px-2 py-2 font-bold uppercase text-center align-middle leading-snug"
                          >
                            {row.topicName}
                          </td>
                        </>
                      )}

                      <td className="border border-black px-2 py-1.5 text-center leading-snug">{row.unitName}</td>

                      {/* Nhiều lựa chọn */}
                      <td className="border border-black px-1 py-1.5 text-center">{row.mc.knowledge || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.mc.comprehension || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.mc.application || ''}</td>

                      {/* Đúng – Sai */}
                      <td className="border border-black px-1 py-1.5 text-center">{row.tf.knowledge || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.tf.comprehension || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.tf.application || ''}</td>

                      {/* Trả lời ngắn */}
                      <td className="border border-black px-1 py-1.5 text-center">{row.shortAnswer.knowledge || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.shortAnswer.comprehension || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.shortAnswer.application || ''}</td>

                      {/* Tự luận */}
                      <td className="border border-black px-1 py-1.5 text-center">{row.essay.knowledge || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.essay.comprehension || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.essay.application || ''}</td>

                      {/* Tổng */}
                      <td className="border border-black px-1 py-1.5 text-center">{row.totalByLevel.knowledge || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.totalByLevel.comprehension || ''}</td>
                      <td className="border border-black px-1 py-1.5 text-center">{row.totalByLevel.application || ''}</td>

                      {/* Tỉ lệ % điểm */}
                      <td className="border border-black px-1.5 py-1.5 text-center leading-tight">
                        <div>{row.percentage}%</div>
                        <div>({formatDecimalVi(row.totalPoints, 1)} điểm)</div>
                      </td>
                    </tr>
                  );
                })}

                {/* Tổng số câu và ý */}
                <tr className="text-center">
                  <td colSpan={3} className="border border-black px-2 py-1.5 text-center">
                    Tổng số câu và ý
                  </td>
                  <td className="border border-black px-1 py-1.5">{totals.mc.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.mc.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.mc.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.tf.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.tf.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.tf.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.shortAnswer.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.shortAnswer.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.shortAnswer.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.essay.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.essay.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.essay.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.grandTotalByLevel.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.grandTotalByLevel.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.grandTotalByLevel.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.grandTotalByLevel.total}</td>
                </tr>

                {/* Tổng số điểm */}
                <tr className="text-center">
                  <td colSpan={3} className="border border-black px-2 py-1.5 text-center">
                    Tổng số điểm
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.mc.points, 1)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.tf.points, 1)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    0
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {totals.essay.points > 0 ? formatDecimalVi(totals.essay.points, 1) : '0'}
                  </td>
                  <td className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.totalPointsByLevel.knowledge, 1)}
                  </td>
                  <td className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.totalPointsByLevel.comprehension, 1)}
                  </td>
                  <td className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.totalPointsByLevel.application, 1)}
                  </td>
                  <td className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.totalPointsByLevel.total, 0)}
                  </td>
                </tr>

                {/* Tỉ lệ % */}
                <tr className="text-center">
                  <td colSpan={3} className="border border-black px-2 py-1.5 text-center">
                    Tỉ lệ %
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {Math.round((totals.mc.points / totalPointsDenominator) * 100)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {Math.round((totals.tf.points / totalPointsDenominator) * 100)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    0
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {Math.round((totals.essay.points / totalPointsDenominator) * 100)}
                  </td>
                  <td className="border border-black px-1 py-1.5">{totals.percentageByLevel.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.percentageByLevel.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.percentageByLevel.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.percentageByLevel.total}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. BẢNG ĐẶC TẢ ĐỀ KIỂM TRA (Chuẩn mẫu PDF đính kèm) */}
      {/* ========================================================================= */}
      {(activeTab === 'both' || activeTab === 'spec') && (
        <div
          className="bg-white p-5 md:p-8 rounded-xl border border-slate-300 shadow-sm mb-6 overflow-x-auto text-black"
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
        >
          {/* Header căn giữa chuẩn PDF */}
          <div className="text-center mb-5 space-y-0.5">
            <div className="font-bold text-[15px] uppercase text-black">{specTitle}</div>
            <div className="font-bold text-[14px] uppercase text-black">{matrixData.subjectGrade}</div>
            <div className="font-bold text-[14px] uppercase text-black">{matrixData.schoolYear}</div>
          </div>

          {/* Bảng Đặc tả 16 cột chuẩn */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-black text-[12px] text-black min-w-[1000px]">
              <thead>
                <tr className="text-center font-bold bg-white">
                  <th rowSpan={4} className="border border-black px-1.5 py-1.5 w-8 align-middle">
                    TT
                  </th>
                  <th rowSpan={4} className="border border-black px-2 py-1.5 w-28 align-middle">
                    Chủ đề/
                    <br />
                    Chương
                  </th>
                  <th rowSpan={4} className="border border-black px-2 py-1.5 w-36 align-middle">
                    Nội dung/
                    <br />
                    đơn vị kiến thức
                  </th>
                  <th rowSpan={4} className="border border-black px-2 py-1.5 min-w-[270px] align-middle">
                    Yêu cầu cần đạt
                  </th>
                  <th colSpan={12} className="border border-black px-1.5 py-1.5 align-middle">
                    Mức độ đánh giá
                  </th>
                </tr>
                <tr className="text-center font-bold bg-white">
                  <th colSpan={9} className="border border-black px-1.5 py-1 align-middle">
                    TNKQ
                  </th>
                  <th colSpan={3} className="border border-black px-1.5 py-1 align-middle">
                    Tự luận
                  </th>
                </tr>
                <tr className="text-center font-bold bg-white">
                  <th colSpan={3} className="border border-black px-1 py-1 align-middle">
                    Nhiều lựa chọn
                  </th>
                  <th colSpan={3} className="border border-black px-1 py-1 align-middle">
                    “Đúng – Sai”
                  </th>
                  <th colSpan={3} className="border border-black px-1 py-1 align-middle">
                    Trả lời ngắn
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-11 align-middle">
                    Biết
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-11 align-middle">
                    Hiểu
                  </th>
                  <th rowSpan={2} className="border border-black px-1 py-1 w-12 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                </tr>
                <tr className="text-center font-bold bg-white">
                  <th className="border border-black px-1 py-1 w-11 align-middle">Biết</th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">Hiểu</th>
                  <th className="border border-black px-1 py-1 w-12 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">Biết</th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">Hiểu</th>
                  <th className="border border-black px-1 py-1 w-12 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                  <th className="border border-black px-1 py-1 w-10 align-middle">Biết</th>
                  <th className="border border-black px-1 py-1 w-10 align-middle">Hiểu</th>
                  <th className="border border-black px-1 py-1 w-11 align-middle">
                    Vận
                    <br />
                    dụng
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const isFirstOfTopic = !renderedSpecTopics.has(row.topicName);
                  if (isFirstOfTopic) {
                    renderedSpecTopics.add(row.topicName);
                  }
                  const topicCount = topicRowCounts.get(row.topicName) || 1;

                  const mcK = formatQuestionSpecLabel('mc', row.mc.qIndicesKnowledge, 'knowledge', row.mcCompetency);
                  const mcC = formatQuestionSpecLabel('mc', row.mc.qIndicesComprehension, 'comprehension', row.mcCompetency);
                  const mcA = formatQuestionSpecLabel('mc', row.mc.qIndicesApplication, 'application', row.mcCompetency);

                  const tfK = formatQuestionSpecLabel('tf', row.tf.labelsKnowledge, 'knowledge', row.tfCompetency);
                  const tfC = formatQuestionSpecLabel('tf', row.tf.labelsComprehension, 'comprehension', row.tfCompetency);
                  const tfA = formatQuestionSpecLabel('tf', row.tf.labelsApplication, 'application', row.tfCompetency);

                  const esK = formatQuestionSpecLabel('essay', row.essay.qIndicesKnowledge, 'knowledge', row.esCompetency);
                  const esC = formatQuestionSpecLabel('essay', row.essay.qIndicesComprehension, 'comprehension', row.esCompetency);
                  const esA = formatQuestionSpecLabel('essay', row.essay.qIndicesApplication, 'application', row.esCompetency);

                  return (
                    <tr key={idx} className="align-middle">
                      {isFirstOfTopic && (
                        <>
                          <td rowSpan={topicCount} className="border border-black px-1.5 py-2 text-center align-middle">
                            {row.tt}
                          </td>
                          <td
                            rowSpan={topicCount}
                            className="border border-black px-2 py-2 font-bold uppercase text-center align-middle leading-snug"
                          >
                            {row.topicName}
                          </td>
                        </>
                      )}

                      <td className="border border-black px-2 py-2 text-center leading-snug align-middle">
                        {row.unitName}
                      </td>

                      {/* Yêu cầu cần đạt */}
                      <td className="border border-black px-2.5 py-2 text-left leading-relaxed align-top">
                        {row.outcomes.knowledge.length > 0 && (
                          <div className="mb-1.5">
                            <div className="font-bold text-center text-black mb-0.5">Nhận biết</div>
                            {row.outcomes.knowledge.map((item, i) => (
                              <div key={i} className="text-black mb-0.5">
                                – {item}
                              </div>
                            ))}
                          </div>
                        )}
                        {row.outcomes.comprehension.length > 0 && (
                          <div className="mb-1.5">
                            <div className="font-bold text-center text-black mb-0.5">Thông hiểu</div>
                            {row.outcomes.comprehension.map((item, i) => (
                              <div key={i} className="text-black mb-0.5">
                                – {item}
                              </div>
                            ))}
                          </div>
                        )}
                        {row.outcomes.application.length > 0 && (
                          <div>
                            <div className="font-bold text-center text-black mb-0.5">Vận dụng</div>
                            {row.outcomes.application.map((item, i) => (
                              <div key={i} className="text-black mb-0.5">
                                – {item}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Nhiều lựa chọn */}
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {mcK}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {mcC}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {mcA}
                      </td>

                      {/* Đúng – Sai */}
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {tfK}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {tfC}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {tfA}
                      </td>

                      {/* Trả lời ngắn */}
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle"></td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle"></td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle"></td>

                      {/* Tự luận */}
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {esK}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {esC}
                      </td>
                      <td className="border border-black px-1 py-1.5 text-center whitespace-pre-line leading-tight text-[11px] align-middle">
                        {esA}
                      </td>
                    </tr>
                  );
                })}

                {/* Tổng số câu và ý */}
                <tr className="text-center">
                  <td colSpan={4} className="border border-black px-2 py-1.5 text-center">
                    Tổng số câu và ý
                  </td>
                  <td className="border border-black px-1 py-1.5">{totals.mc.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.mc.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.mc.application}</td>
                  <td className="border border-black px-1 py-1.5">{totals.tf.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.tf.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.tf.application}</td>
                  <td className="border border-black px-1 py-1.5"></td>
                  <td className="border border-black px-1 py-1.5"></td>
                  <td className="border border-black px-1 py-1.5"></td>
                  <td className="border border-black px-1 py-1.5">{totals.essay.knowledge}</td>
                  <td className="border border-black px-1 py-1.5">{totals.essay.comprehension}</td>
                  <td className="border border-black px-1 py-1.5">{totals.essay.application}</td>
                </tr>

                {/* Tổng số điểm */}
                <tr className="text-center">
                  <td colSpan={4} className="border border-black px-2 py-1.5 text-center">
                    Tổng số điểm
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.mc.points, 1)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {formatDecimalVi(totals.tf.points, 1)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    0
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {totals.essay.points > 0 ? formatDecimalVi(totals.essay.points, 1) : '0'}
                  </td>
                </tr>

                {/* Tỉ lệ % */}
                <tr className="text-center">
                  <td colSpan={4} className="border border-black px-2 py-1.5 text-center">
                    Tỉ lệ %
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {Math.round((totals.mc.points / totalPointsDenominator) * 100)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {Math.round((totals.tf.points / totalPointsDenominator) * 100)}
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    0
                  </td>
                  <td colSpan={3} className="border border-black px-1 py-1.5">
                    {Math.round((totals.essay.points / totalPointsDenominator) * 100)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Khối chữ ký chuẩn PDF */}
          <div className="grid grid-cols-2 gap-8 mt-6 text-center text-[13px] text-black">
            <div>
              <div className="mt-5 font-bold uppercase">{matrixData.leadTitle}</div>
              <div className="h-14" />
              {matrixData.leadName && <div className="font-bold">{matrixData.leadName}</div>}
            </div>
            <div>
              <div className="italic">{matrixData.locationAndDate}</div>
              <div className="font-bold uppercase">{matrixData.examinerTitle}</div>
              <div className="h-14" />
              {matrixData.examinerName && <div className="font-bold">{matrixData.examinerName}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
