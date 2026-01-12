import { Bell, Mail, X } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from './ui/popover';
import { Button } from './ui/button';

export interface EmailNotificationPromptProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onYes: () => void;
  onNo: () => void;
}

export function EmailNotificationPrompt({ 
  open, 
  onOpenChange, 
  onYes, 
  onNo 
}: EmailNotificationPromptProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button className="relative w-14 h-14 rounded-full bg-gradient-to-br from-[#FF6B6B] to-[#ff5252] flex items-center justify-center shadow-lg hover:shadow-xl hover:scale-105 transition-all">
          <Bell className="w-6 h-6 text-white" />
          {/* Notification Badge */}
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full border-2 border-[#FF6B6B] flex items-center justify-center">
            <span className="w-2 h-2 bg-[#FF6B6B] rounded-full animate-pulse"></span>
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent 
        className="w-80 bg-white p-0" 
        align="end"
        side="top"
        sideOffset={16}
      >
        <div className="p-5">
          {/* Icon */}
          <div className="flex items-center justify-center mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-[#FF6B6B]/10 to-[#ff5252]/10 rounded-full flex items-center justify-center">
              <Mail className="w-6 h-6 text-[#FF6B6B]" />
            </div>
          </div>

          {/* Content */}
          <div className="text-center mb-5">
            <h3 className="text-[#0F172A] mb-2">Get Reports via Email?</h3>
            <p className="text-sm text-[#64748B]">
              Stay updated with daily insights delivered straight to your inbox. You can customize your preferences anytime.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              onClick={onNo}
              variant="outline"
              className="flex-1 border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC]"
            >
              No Thanks
            </Button>
            <Button
              onClick={onYes}
              className="flex-1 bg-[#1F6FEB] hover:bg-[#1557c0] text-white"
            >
              Yes, Set Up
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}