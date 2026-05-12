
import React, { useState, useEffect } from 'react';
import Modal from './Modal';
import { XIcon } from './Icons';

const feedbackCategories = [
  "Tool call failed",
  "Data inconsistent with facts",
  "Dislike the response style",
  "Generated unsafe content",
  "Incorrect data filtering criteria",
  "Incorrect language",
  "Other"
];

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (categories: string[], feedback: string) => void;
}

const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [feedbackText, setFeedbackText] = useState('');

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      setSelectedCategories([]);
      setFeedbackText('');
    }
  }, [isOpen]);

  const handleCategoryClick = (category: string) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSubmit = () => {
    onSubmit(selectedCategories, feedbackText);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Provide Feedback">
       <button onClick={onClose} className="absolute top-3 right-3 p-1 rounded-full text-slate-600 hover:bg-slate-100">
         <XIcon />
       </button>
       <div className="space-y-4">
        <div>
          <p className="text-slate-800 mb-2 text-sm">Please select a reason (multiple selections possible)</p>
          <div className="flex flex-wrap gap-2">
            {feedbackCategories.map(category => (
              <button
                key={category}
                onClick={() => handleCategoryClick(category)}
                className={`px-3 py-1.5 text-sm rounded-full border transition-colors ${
                  selectedCategories.includes(category)
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>
        <div>
           <textarea
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            maxLength={500}
            placeholder="(Optional) Please provide more details"
            className="w-full h-28 p-3 text-base bg-slate-100 text-slate-900 placeholder-slate-400 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <p className="text-right text-sm text-slate-600">{feedbackText.length} / 500</p>
        </div>
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            className="px-4 py-2 text-sm font-medium text-white bg-teal-600 rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-600"
          >
            Submit
          </button>
        </div>
       </div>
    </Modal>
  );
};

export default FeedbackModal;
