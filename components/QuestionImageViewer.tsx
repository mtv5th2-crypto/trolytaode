import React, { useState } from 'react';
import { ZoomIn, X, Image as ImageIcon, Sparkles } from 'lucide-react';

interface Props {
  src?: string;
  alt?: string;
  caption?: string;
  type?: 'question' | 'option';
  optionLetter?: string;
  className?: string;
}

export const QuestionImageViewer: React.FC<Props> = ({
  src,
  alt = 'Hình ảnh minh họa',
  caption,
  type = 'question',
  optionLetter,
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loadError, setLoadError] = useState(false);

  if (!src || loadError) return null;

  const isSvgMath = src.startsWith('data:image/svg+xml');

  return (
    <>
      <div className={`relative group my-1.5 ${className}`}>
        {/* Type Badge */}
        <div className="flex items-center gap-1.5 mb-1 flex-wrap">
          {isSvgMath ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
              <Sparkles className="w-3 h-3 text-indigo-600" />
              <span>{type === 'question' ? 'Dạng ảnh công thức đề bài' : `Dạng ảnh công thức phương án ${optionLetter ? `${optionLetter}` : ''}`}</span>
            </span>
          ) : type === 'question' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200">
              <ImageIcon className="w-3 h-3 text-sky-600" />
              <span>Hình ảnh đề bài</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
              <ImageIcon className="w-3 h-3 text-purple-600" />
              <span>Hình ảnh phương án ${optionLetter ? `${optionLetter}` : ''}</span>
            </span>
          )}
          {caption && <span className="text-xs text-slate-500 italic">({caption})</span>}
        </div>

        {/* Thumbnail Preview Container */}
        <div 
          onClick={() => setIsOpen(true)}
          className={`relative inline-block cursor-zoom-in rounded-xl overflow-hidden border transition group/img ${
            isSvgMath 
              ? 'border-indigo-200/90 bg-white hover:border-indigo-400 hover:shadow-sm p-1' 
              : 'border-slate-200 bg-white hover:border-sky-400 hover:shadow-md'
          }`}
          title="Bấm để phóng to xem rõ nét hình ảnh"
        >
          <img
            src={src}
            alt={alt}
            onError={() => setLoadError(true)}
            className="max-h-56 sm:max-h-72 max-w-full w-auto object-contain rounded-lg transition duration-200 group-hover/img:scale-[1.01]"
          />
          <div className="absolute inset-0 bg-slate-900/10 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center">
            <span className="bg-slate-900/80 text-white text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1 shadow-md">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Phóng to</span>
            </span>
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-fade-in"
        >
          <div
            onClick={e => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-700"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-sky-400" />
                <span className="font-bold text-sm">
                  {type === 'question' ? 'Hình ảnh đề bài' : `Hình ảnh phương án ${optionLetter || ''}`}
                </span>
                {caption && <span className="text-xs text-slate-400">• {caption}</span>}
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Full Image */}
            <div className="p-2 sm:p-4 bg-slate-950 flex items-center justify-center overflow-auto max-h-[78vh]">
              <img
                src={src}
                alt={alt}
                className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-lg"
              />
            </div>

            {/* Footer */}
            <div className="px-4 py-2 bg-slate-900 text-slate-400 text-xs flex items-center justify-between">
              <span>Bấm ra ngoài hoặc phím ESC để đóng</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
