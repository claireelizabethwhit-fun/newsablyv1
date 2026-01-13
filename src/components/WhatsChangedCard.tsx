import { Lightbulb, AlertCircle, CheckCircle } from 'lucide-react';

export interface WhatsChangedCardProps {
  whatChanged?: string[];
  whyItMatters?: string[];
  recommendedActions?: string[];
}

interface SectionProps {
  title: string;
  items: string[];
  icon: React.ReactNode;
  accentColor: string;
}

function Section({ title, items, icon, accentColor }: SectionProps) {
  if (!items || items.length === 0) return null;
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div style={{ color: accentColor }}>{icon}</div>
        <h4 className="text-[15px] font-medium text-[#0F172A]">{title}</h4>
      </div>
      <div className="bg-[#F8FAFC] rounded-[12px] p-4 ml-6">
        <ul className="space-y-2.5">
          {items.map((item, index) => (
            <li key={index} className="flex items-start gap-2.5">
              <div 
                className="w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0"
                style={{ backgroundColor: accentColor }}
              />
              <span className="text-sm text-[#334155] leading-relaxed">{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function WhatsChangedCard({ 
  whatChanged = [],
  whyItMatters = [],
  recommendedActions = []
}: WhatsChangedCardProps) {
  const hasContent = whatChanged.length > 0 || whyItMatters.length > 0 || recommendedActions.length > 0;
  
  if (!hasContent) return null;
  
  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
      <div className="mb-5">
        <h3 className="text-[#0F172A] text-lg font-medium">Industry Updates</h3>
        <p className="text-sm text-[#64748B]">Key changes and recommended actions</p>
      </div>

      <div className="space-y-5">
        <Section 
          title="What changed"
          items={whatChanged}
          icon={<AlertCircle className="w-4 h-4" />}
          accentColor="#1F6FEB"
        />
        
        <Section 
          title="Why it matters"
          items={whyItMatters}
          icon={<Lightbulb className="w-4 h-4" />}
          accentColor="#2DD4BF"
        />
        
        <Section 
          title="Recommended actions"
          items={recommendedActions}
          icon={<CheckCircle className="w-4 h-4" />}
          accentColor="#FF6B6B"
        />
      </div>
    </div>
  );
}
