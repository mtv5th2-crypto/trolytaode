import React from 'react';
import { Test } from '../types';
import { ExamMatrixView } from './ExamMatrixView';
import { MathText } from './MathText';

interface Props {
  test: Test;
}

const AnswerKey: React.FC<Props> = ({ test }) => {
  const { multipleChoiceQuestions, trueFalseQuestions, essayQuestions } = test;
  const hasMC = multipleChoiceQuestions && multipleChoiceQuestions.length > 0;
  const hasTF = trueFalseQuestions && trueFalseQuestions.length > 0;
  const hasEssay = essayQuestions && essayQuestions.length > 0;

  const mcQuestionStartIndex = 1;
  const mcCount = multipleChoiceQuestions?.length || 0;
  const tfQuestionStartIndex = mcQuestionStartIndex + mcCount;
  const essayStartIndex = tfQuestionStartIndex + (trueFalseQuestions?.length || 0);

  return (
    <div className="mt-12 pt-8 border-t-4 border-dashed border-slate-300" style={{ pageBreakBefore: 'always' }}>
      <h2 className="text-xl md:text-2xl font-bold text-center mb-6 uppercase text-slate-900">
        ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM
      </h2>
      
      {hasMC && (
        <div className="mb-8">
          <h3 className="text-lg font-bold mb-4 text-blue-900">PHẦN TRẮC NGHIỆM NHIỀU LỰA CHỌN</h3>
          <table className="w-full border-collapse border border-slate-400 text-sm">
            <tbody>
              {Array.from({ length: Math.ceil(multipleChoiceQuestions.length / 4) }).map((_, rowIndex) => {
                 const indices = [
                    rowIndex,
                    rowIndex + Math.ceil(mcCount / 4),
                    rowIndex + 2 * Math.ceil(mcCount / 4),
                    rowIndex + 3 * Math.ceil(mcCount / 4),
                 ];

                 return (
                    <tr key={rowIndex}>
                        {indices.map(qIndex => {
                            const question = multipleChoiceQuestions[qIndex];
                            if (!question) {
                                return <React.Fragment key={qIndex}><td className="border border-slate-300 p-2"></td><td className="border border-slate-300 p-2"></td></React.Fragment>;
                            }
                            return (
                                <React.Fragment key={qIndex}>
                                    <td className="border border-slate-300 p-2 text-center font-semibold bg-slate-50">Câu {qIndex + mcQuestionStartIndex}</td>
                                    <td className="border border-slate-300 p-2 text-center font-bold text-blue-700">{question.answer}</td>
                                </React.Fragment>
                            );
                        })}
                    </tr>
                 )
              })}
            </tbody>
          </table>
        </div>
      )}

      {hasTF && (
        <div className="mb-8">
          <h3 className="text-lg font-bold mb-4 text-blue-900">PHẦN TRẮC NGHIỆM ĐÚNG - SAI</h3>
           <table className="w-full border-collapse border border-slate-400 text-sm">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="border border-slate-300 p-2 text-center w-24">Câu</th>
                <th className="border border-slate-300 p-2 text-center">Lệnh hỏi a</th>
                <th className="border border-slate-300 p-2 text-center">Lệnh hỏi b</th>
                <th className="border border-slate-300 p-2 text-center">Lệnh hỏi c</th>
                <th className="border border-slate-300 p-2 text-center">Lệnh hỏi d</th>
              </tr>
            </thead>
            <tbody>
                {trueFalseQuestions.map((q, qIndex) => (
                    <tr key={qIndex}>
                        <td className="border border-slate-300 p-2 text-center font-semibold bg-slate-50">Câu {qIndex + tfQuestionStartIndex}</td>
                        {q.statements.map((s, sIndex) => (
                            <td key={sIndex} className="border border-slate-300 p-2 text-center">
                                <span className="font-semibold text-slate-600">{String.fromCharCode(97 + sIndex)})</span>{' '}
                                <span className={`font-bold ${s.answer ? 'text-green-700' : 'text-red-600'}`}>
                                  {s.answer ? 'Đúng' : 'Sai'}
                                </span>
                            </td>
                        ))}
                         {/* Fill remaining cells if less than 4 statements */}
                        {Array.from({ length: Math.max(0, 4 - q.statements.length) }).map((_, i) => (
                            <td key={`fill-${i}`} className="border border-slate-300 p-2 text-center"></td>
                        ))}
                    </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {hasEssay && (
        <div className="mb-8">
          <h3 className="text-lg font-bold mb-4 text-blue-900">PHẦN TỰ LUẬN (GỢI Ý CHẤM ĐIỂM)</h3>
          <div className="space-y-4">
            {essayQuestions.map((eq, eqIdx) => (
              <div key={eqIdx} className="p-4 bg-slate-50 border border-slate-300 rounded-lg text-sm">
                <div className="font-bold text-slate-800 mb-1">
                  Câu {essayStartIndex + eqIdx}: <MathText text={eq.question} />
                </div>
                <div className="text-slate-700 mt-2 bg-white p-3 rounded border border-slate-200">
                  <span className="font-semibold text-blue-800">Đáp án gợi ý & biểu điểm:</span>
                  <div className="mt-1"><MathText as="div" text={eq.suggestedAnswer} /></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MA TRẬN VÀ BẢNG ĐẶC TẢ ĐỀ KIỂM TRA PHÍA CUỐI ĐÁP ÁN THEO MẪU BỘ GD&ĐT */}
      <ExamMatrixView test={test} />
    </div>
  );
};

export default AnswerKey;