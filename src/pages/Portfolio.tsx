import { useStore } from '../store/useStore';
import { formatCurrency, cn } from '../lib/utils';
import { 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { Award, Briefcase, TrendingUp, Globe } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';

export const Portfolio = () => {
  const { getCampaignsWithStats, spendEntries, users } = useStore();
  const campaigns = getCampaignsWithStats();
  
  const totalLeads = spendEntries.reduce((sum, s) => sum + (s.metrics?.leads || 0), 0);
  const cumulativeSpent = spendEntries.reduce((sum, s) => sum + s.amount, 0);
  
  const clients = Array.from(new Set(campaigns.map(c => c.clientName)));
  const brands = Array.from(new Set(campaigns.map(c => c.brandName)));
  const locations = Array.from(new Set(users.map(u => u.location).filter(Boolean)));

  const PLATFORM_CONFIG: Record<string, { name: string; color: string }> = {
    Meta: { name: 'Meta Ads', color: '#4f46e5' },
    Google: { name: 'Google Ads', color: '#788023' },
    YouTube: { name: 'YouTube Ads', color: '#ff0000' },
    LinkedIn: { name: 'LinkedIn Ads', color: '#0077B5' },
    WhatsApp: { name: 'WhatsApp Ads', color: '#25d366' },
  };

  const platformsFound = Array.from(new Set(campaigns.map(c => c.platform)));
  
  const platformData = platformsFound.map(p => ({
    name: PLATFORM_CONFIG[p]?.name || p,
    value: campaigns.filter(c => c.platform === p).length,
    color: PLATFORM_CONFIG[p]?.color || '#94a3b8'
  })).filter(d => d.value > 0);

  const highlights = [
    { label: 'Total Clients', value: clients.length, icon: Briefcase, color: 'text-indigo-600' },
    { label: 'Total Ad Spend', value: formatCurrency(cumulativeSpent), icon: TrendingUp, color: 'text-slate-800' },
    { label: 'Total Conversions', value: totalLeads, icon: Award, color: 'text-rose-600' },
    { label: 'Office Locations', value: `${locations.length} Offices`, icon: Globe, color: 'text-brand-green' },
  ];

  return (
    <div className="space-y-12 pb-20">
      <div className="relative h-64 lg:h-80 bg-brand-navy rounded-[3rem] overflow-hidden flex items-center justify-center text-center p-8">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-0 left-10 w-64 h-64 bg-brand-green blur-[120px] rounded-full" />
          <div className="absolute bottom-0 right-10 w-64 h-64 bg-white blur-[120px] rounded-full" />
        </div>
        <div className="relative z-10 space-y-4">
          <div className="w-16 h-16 bg-white rounded-2xl mx-auto flex items-center justify-center shadow-2xl rotate-3">
            <TrendingUp className="text-brand-green w-8 h-8 -rotate-3" />
          </div>
          <h1 className="text-4xl lg:text-6xl font-black text-white tracking-tighter italic uppercase">Performance</h1>
          <p className="text-brand-green font-black uppercase tracking-[0.4em] text-[10px] lg:text-xs">Campaign Portfolio Summary</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        {highlights.map((h, i) => (
          <div key={i} className="neo-card p-8 text-center hover:scale-105 transition-transform">
            <div className={cn("w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-inner", h.color)}>
              <h.icon className="w-6 h-6" />
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{h.label}</p>
            <h3 className="text-2xl font-black text-brand-navy mt-1 tracking-tighter uppercase italic">{h.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="neo-card p-10">
          <div className="flex items-center gap-3 mb-8">
            <Award className="text-brand-green w-6 h-6" />
            <h3 className="text-xl font-black text-brand-navy italic tracking-tighter uppercase">Our Brands</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            {brands.map((brand, i) => (
              <span key={i} className="px-4 py-2 bg-slate-50 rounded-xl border border-slate-100 text-xs font-black text-brand-navy uppercase tracking-widest shadow-sm">
                {brand}
              </span>
            ))}
            {brands.length === 0 && (
              <EmptyState 
                icon={<Award className="w-8 h-8" />}
                title="No Brands Yet"
                description="Your managed brands will appear here."
              />
            )}
          </div>
        </div>

        <div className="neo-card p-10">
          <h3 className="text-xl font-black text-brand-navy italic tracking-tighter uppercase mb-8">Platform Split</h3>
          <div className="flex items-center gap-12">
            <div className="w-1/2 h-[200px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={platformData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {platformData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-4">
              {platformData.map((p, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                    <span className="text-[10px] font-black text-brand-navy uppercase tracking-widest">{p.name}</span>
                  </div>
                  <span className="text-xs font-black text-slate-400">{p.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
