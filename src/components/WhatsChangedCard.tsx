import { AlertCircle, Lightbulb, Zap } from 'lucide-react';

export interface WatchedChangeItem {
  whatChanged: string[];
  whyItMatters: string[];
  recommendedActions: string[];
}

export interface WhatsChangedCardProps {
  watchedChanges?: WatchedChangeItem[] | string[];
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

function isStructuredChanges(changes: WatchedChangeItem[] | string[]): changes is WatchedChangeItem[] {
  if (changes.length === 0) return false;
  const first = changes[0];
  return typeof first === 'object' && first !== null && 'whatChanged' in first;
}

export function WhatsChangedCard({ 
  watchedChanges = []
}: WhatsChangedCardProps) {
  if (watchedChanges.length === 0) return null;
  
  if (isStructuredChanges(watchedChanges)) {
    const whatChanged = watchedChanges.flatMap(item => item.whatChanged || []);
    const whyItMatters = watchedChanges.flatMap(item => item.whyItMatters || []);
    const recommendedActions = watchedChanges.flatMap(item => item.recommendedActions || []);
    
    const hasContent = whatChanged.length > 0 || whyItMatters.length > 0 || recommendedActions.length > 0;
    if (!hasContent) return null;
    
    return (
      <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
        <div className="mb-5">
          <h3 className="text-[#0F172A] text-lg font-medium">Industry Updates</h3>
        </div>

        <div className="space-y-5">
          <Section 
            title="What's Changed"
            items={whatChanged}
            icon={<AlertCircle className="w-4 h-4" />}
            accentColor="#1F6FEB"
          />
          <Section 
            title="Why It Matters"
            items={whyItMatters}
            icon={<Lightbulb className="w-4 h-4" />}
            accentColor="#2DD4BF"
          />
          <Section 
            title="Recommended Actions"
            items={recommendedActions}
            icon={<Zap className="w-4 h-4" />}
            accentColor="#FF6B6B"
          />
        </div>
      </div>
    );
  }
  
  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
      <div className="mb-5">
        <h3 className="text-[#0F172A] text-lg font-medium">Industry Updates</h3>
      </div>

      <div className="space-y-5">
        <Section 
          title="Watched Changes"
          items={watchedChanges as string[]}
          icon={<AlertCircle className="w-4 h-4" />}
          accentColor="#1F6FEB"
        />
      </div>
    </div>
  );
}
