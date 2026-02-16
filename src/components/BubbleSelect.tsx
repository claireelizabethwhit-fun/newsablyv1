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
    <div className="flex flex-wrap" style={{ gap: '12px' }}>
      {options.map((option) => (
        <button
          key={option}
          onClick={() => handleBubbleClick(option)}
          style={{ padding: '10px 20px', fontSize: '16px' }}
          className={`rounded-full transition-all duration-200 transform hover:scale-105 active:scale-95 ${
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
          className="px-6 py-3 rounded-full border-2 border-[#1F6FEB] bg-white text-[#0F172A] outline-none focus:ring-2 focus:ring-[#1F6FEB] focus:ring-offset-2 min-w-[180px] shadow-md text-base"
          autoFocus
        />
      )}
    </div>
  );
}
