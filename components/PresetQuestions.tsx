
import React from 'react';

const presetQuestions = [
  'How can CRM Insight Agent help you?',
  'Total number of global members and EDM subscription rate.',
  'Global SYS product registration rate over the past three months.',
  'Year-over-year comparison of new member growth.'
];

interface PresetQuestionsProps {
  onQuestionClick: (question: string) => void;
  userName: string;
}

const PresetQuestions: React.FC<PresetQuestionsProps> = ({ onQuestionClick, userName }) => {
  return (
    <div className="flex-1 flex items-center justify-center pr-4 md:pr-24 overflow-y-auto">
      <div className="w-full max-w-5xl mx-auto px-4 py-6">
        <div className="mb-10 animate-in fade-in slide-in-from-left-3 duration-500">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-2 tracking-tight">Hello {userName},</h2>
          <p className="text-lg md:text-xl text-slate-700 font-medium leading-snug">I am your CRM Insight Specialist.</p>
          <p className="text-slate-600 mt-2 opacity-80">I can help you quickly find data and generate charts. Feel free to ask me:</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {presetQuestions.map((q, idx) => (
            <button
              key={q}
              onClick={() => onQuestionClick(q)}
              className="text-left p-5 bg-white border border-slate-200 rounded-3xl shadow-sm hover:bg-slate-50 hover:shadow-md hover:border-teal-500/20 transition-all focus:outline-none focus:ring-2 focus:ring-teal-500 h-full group animate-in fade-in slide-in-from-bottom-3 duration-500"
              style={{ animationDelay: `${idx * 80}ms` }}
            >
              <p className="text-[14px] font-semibold text-slate-800 leading-tight group-hover:text-teal-900 transition-colors">{q}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PresetQuestions;
