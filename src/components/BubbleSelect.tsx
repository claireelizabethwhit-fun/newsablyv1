import { useState } from 'react';

interface BubbleSelectProps {
  options: string[];
  selectedValues: string[];
  onSelect: (value: string) => void;
  multiSelect?: boolean;
  showOther?: boolean;
  otherValue?: string;
  onOtherChange?: (value: string) => void;
}

export function BubbleSelect({ 
  options, 
  selectedValues, 
  onSelect, 
  multiSelect = false,
  showOther = false,
  otherValue = '',
  onOtherChange
}: BubbleSelectProps) {
  const [showOtherInput, setShowOtherInput] = useState(false);

  const handleBubbleClick = (value: string) => {
    if (value === 'Other' && showOther) {
      setShowOtherInput(true);
      onSelect(value);
    } else {
      if (!multiSelect) {
        // Single select - deselect "Other" if it was selected
        if (showOtherInput) {
          setShowOtherInput(false);
        }
      }
      onSelect(value);
    }
  };

  const isSelected = (value: string) => selectedValues.includes(value);

  return (
    <div className="flex flex-wrap gap-1.5 sm:gap-2.5">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => handleBubbleClick(option)}
          className={`px-2.5 py-1 sm:px-4 sm:py-2 text-[13px] sm:text-base rounded-full transition-all duration-200 transform hover:scale-105 active:scale-95 ${
            isSelected(option)
              ? 'bg-gradient-to-r from-[#1F6FEB] to-[#1557c0] text-white shadow-lg shadow-[#1F6FEB]/30'
              : 'bg-white text-[#0F172A] border-2 border-[#E2E8F0] hover:border-[#1F6FEB] hover:shadow-md'
          }`}
        >
          {option}
        </button>
      ))}
      
      {showOther && showOtherInput && (
        <input
          type="text"
          value={otherValue}
          onChange={(e) => onOtherChange?.(e.target.value)}
          placeholder="Type your industry..."
          className="px-4 py-2 sm:px-6 sm:py-3 rounded-full border-2 border-[#1F6FEB] bg-white text-[#0F172A] outline-none focus:ring-2 focus:ring-[#1F6FEB] focus:ring-offset-2 min-w-[180px] shadow-md text-sm sm:text-base"
          autoFocus
        />
      )}
    </div>
  );
}