
import React, { useState, useEffect } from 'react';
import { XIcon } from './Icons';
import { sendWebFeedback } from '../services/geminiService';

interface AppFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  adIdentify: string;
}

const POSITIVE_CATEGORIES = [
  "Easy To Use",
  "Fast Responses",
  "Clear Data",
  "Helpful For My Work",
  "Saves Me Time",
  "Intuitive Interface"
];

const IMPROVEMENT_CATEGORIES = [
  "Hard To Use",
  "Answers Are Unclear",
  "Can’t Find The Data I Need",
  "Data Feels Unreliable",
  "Performance Issues",
  "Others"
];

const AppFeedbackModal: React.FC<AppFeedbackModalProps> = ({ isOpen, onClose, adIdentify }) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRating(5);
      setHoverRating(0);
      setSelectedCategories([]);
      setFeedback('');
      setIsSubmitting(false);
      setIsSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const toggleCategory = (cat: string) => {
    setSelectedCategories(prev => 
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  };

  const handleSubmit = async () => {
    if (rating === 0) return;
    
    setIsSubmitting(true);
    try {
      await sendWebFeedback(adIdentify, rating, selectedCategories, feedback);
      setIsSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2500);
    } catch (err) {
      console.error(err);
      alert("Something went wrong while submitting feedback.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const StarIcon = ({ filled, half, onClick, onMouseEnter, onMouseLeave }: any) => (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`transition-all duration-150 transform hover:scale-125 focus:outline-none ${filled ? 'text-amber-400' : 'text-slate-200'}`}
    >
      <svg className="w-9 h-9" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
      </svg>
    </button>
  );

  return (
    <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div 
        className="bg-white rounded-3xl shadow-2xl p-0 w-full max-w-lg border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Section */}
        <div className="bg-teal-600 p-6 relative">
          {!isSuccess && (
            <button 
              onClick={onClose} 
              className="absolute top-4 right-4 p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors"
            >
              <XIcon />
            </button>
          )}
          <h2 className="text-xl font-bold text-white mb-1">Help us improve CRM Insight Agent</h2>
          <p className="text-teal-50/80 text-sm">Your feedback helps us make the experience better for you.</p>
        </div>

        {/* Success Content - Refined and more compact */}
        {isSuccess ? (
          <div className="py-12 px-10 flex flex-col items-center justify-center text-center space-y-4 animate-in fade-in scale-in duration-500">
            <div className="w-12 h-12 bg-teal-50 rounded-full flex items-center justify-center text-teal-600 mb-1 shadow-inner border border-teal-100 animate-in zoom-in-75 duration-300 delay-100">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3.5} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="space-y-1">
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Thank you!</h3>
              <p className="text-slate-500 text-[13px] font-medium">Your feedback really helps.</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            {/* Rating Section */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider flex justify-between items-center">
                Overall Rating
                <span className="text-[10px] text-slate-400 font-normal">Required</span>
              </h3>
              <p className="text-sm text-slate-600">How was your overall experience with this web app?</p>
              
              <div className="flex flex-col items-center space-y-2">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <StarIcon
                      key={num}
                      filled={num <= (hoverRating || rating)}
                      onClick={() => setRating(num)}
                      onMouseEnter={() => setHoverRating(num)}
                      onMouseLeave={() => setHoverRating(0)}
                    />
                  ))}
                </div>
                <div className="w-full max-w-[220px] flex justify-between text-[11px] font-medium text-slate-400">
                  <span>1 = Very poor</span>
                  <span>5 = Excellent</span>
                </div>
              </div>
            </section>

            {/* Quick Feedback Section */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider">Quick Feedback</h3>
              <p className="text-xs text-slate-500 font-medium">What stood out to you? <span className="opacity-60">(Select all that apply)</span></p>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 tracking-widest uppercase">Positive</p>
                  <div className="flex flex-wrap gap-2">
                    {POSITIVE_CATEGORIES.map(cat => (
                      <button
                        key={cat}
                        onClick={() => toggleCategory(cat)}
                        className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                          selectedCategories.includes(cat)
                            ? 'bg-teal-50 border-teal-500 text-teal-700 font-medium shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-teal-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-[11px] font-bold text-slate-400 tracking-widest uppercase">Needs improvement</p>
                  <div className="flex flex-wrap gap-2">
                    {IMPROVEMENT_CATEGORIES.map(cat => (
                      <button
                        key={cat}
                        onClick={() => toggleCategory(cat)}
                        className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                          selectedCategories.includes(cat)
                            ? 'bg-red-50 border-red-400 text-red-700 font-medium shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-red-300'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Additional Feedback */}
            <section className="space-y-4">
              <h3 className="text-sm font-bold text-slate-800 tracking-wider">Additional Feedback</h3>
              <p className="text-sm text-slate-600">Anything else you'd like to share? <span className="text-slate-400 font-normal opacity-60">(Optional)</span></p>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Tell us what worked well or what we could do better."
                className="w-full h-28 p-4 text-[0.95rem] bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500/50 resize-none transition-all text-slate-800"
              />
            </section>

            {/* Footer Note */}
            <div className="bg-amber-50 rounded-xl p-4 border border-amber-100 flex gap-3">
              <div className="text-amber-500 mt-0.5">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed">
                <strong>Privacy note:</strong> Please do not include any personal or sensitive information.
              </p>
            </div>
          </div>
        )}

        {/* Action Button */}
        {!isSuccess && (
          <div className="p-6 pt-2 border-t border-slate-100 flex justify-end">
            <button
              onClick={handleSubmit}
              disabled={rating === 0 || isSubmitting}
              className={`w-full sm:w-auto px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                rating > 0 && !isSubmitting
                  ? 'bg-teal-600 text-white hover:bg-teal-700 shadow-md hover:scale-[1.02] active:scale-95'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Submit feedback'
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AppFeedbackModal;
