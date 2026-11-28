
import React from 'react';

const Loader: React.FC = () => {
  return (
    <div className="flex flex-col items-center justify-center bg-white p-8 rounded-2xl shadow-lg border border-slate-200 min-h-[400px]">
      <div className="loader ease-linear rounded-full border-8 border-t-8 border-slate-200 h-24 w-24 mb-4 animate-spin" style={{ borderTopColor: '#0ea5e9' }}></div>
      <h2 className="text-center text-xl font-semibold text-slate-700">AI đang soạn đề...</h2>
      <p className="text-center text-slate-500 mt-2">Quá trình này có thể mất một vài giây. Vui lòng chờ trong giây lát.</p>
    </div>
  );
};

export default Loader;
