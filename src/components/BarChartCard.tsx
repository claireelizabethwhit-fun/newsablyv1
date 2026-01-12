import { BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface BarChartCardProps {
  title: string;
  subtitle?: string;
  data: ChartDataPoint[];
  yAxisLabel?: string;
  showValues?: boolean;
}

export function BarChartCard({ 
  title, 
  subtitle, 
  data, 
  yAxisLabel,
  showValues = true 
}: BarChartCardProps) {
  // Default colors from the brand palette
  const defaultColors = ['#1F6FEB', '#2DD4BF', '#FF6B6B', '#8B5CF6', '#F59E0B', '#EC4899'];

  return (
    <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
      {/* Header */}
      <div className="mb-5">
        <h3 className="text-[#0F172A] mb-1.5">{title}</h3>
        {subtitle && (
          <p className="text-sm text-[#64748B]">{subtitle}</p>
        )}
      </div>

      {/* Chart */}
      <div className="w-full mt-4" style={{ height: '256px', minHeight: '256px' }}>
        <ResponsiveContainer width="100%" height={256}>
          <BarChart 
            data={data}
            margin={{ top: 10, right: 10, left: -10, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
            <XAxis 
              dataKey="label" 
              tick={{ fill: '#64748B', fontSize: 12 }}
              axisLine={{ stroke: '#E2E8F0' }}
            />
            <YAxis 
              tick={{ fill: '#64748B', fontSize: 12 }}
              axisLine={{ stroke: '#E2E8F0' }}
              label={yAxisLabel ? { 
                value: yAxisLabel, 
                angle: -90, 
                position: 'insideLeft',
                style: { fill: '#64748B', fontSize: 12 }
              } : undefined}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                fontSize: '12px'
              }}
              cursor={{ fill: '#F8FAFC' }}
            />
            <Bar 
              dataKey="value" 
              radius={[8, 8, 0, 0]}
            >
              {data.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={entry.color || defaultColors[index % defaultColors.length]} 
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Stats */}
      {showValues && (
        <div className="mt-4 pt-4 border-t border-[#E2E8F0] grid grid-cols-2 gap-3">
          {data.slice(0, 4).map((item, index) => (
            <div key={index} className="flex items-center gap-2">
              <div 
                className="w-2.5 h-2.5 rounded-full flex-shrink-0" 
                style={{ backgroundColor: item.color || defaultColors[index % defaultColors.length] }}
              />
              <span className="text-xs text-[#64748B] truncate">{item.label}</span>
              <span className="text-xs ml-auto">{item.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}