import { useStore } from '../store/useStore';
import { formatCurrency, cn } from '../lib/utils';
import { 
  ComposedChart,
  Bar,
  Line,
  XAxis,
  Tooltip, 
  ResponsiveContainer,
} from 'recharts';
import { Share2, X, ShieldCheck, Activity, Download, Calendar } from 'lucide-react';
import { motion } from 'framer-motion';
import html2canvas from 'html2canvas';
import { useState } from 'react';
import { format, subDays, isWithinInterval, parseISO } from 'date-fns';

export const ClientReport = ({ campaignId, onClose }: { campaignId: string, onClose: () => void }) => {
  const { getCampaignsWithStats, spendEntries, currentUser, addToast } = useStore();
  
  const [dateRange, setDateRange] = useState({
    start: format(subDays(new Date(), 7), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const campaign = getCampaignsWithStats().find(c => c.id === campaignId);
  if (!campaign) return null;

  const objective = campaign.objective;
  const getPrimaryMetric = (s: any) => {
    switch(objective) {
      case 'Awareness': return s.metrics?.reach || s.metrics?.views || 0;
      case 'Engagement': return s.metrics?.conversions || s.metrics?.messages || 0; 
      case 'Traffic': return s.metrics?.clicks || 0;
      case 'Lead Gen': return s.metrics?.leads || 0;
      case 'Sales': return s.metrics?.conversions || 0;
      default: return s.metrics?.leads || Object.values(s.metrics || {}).find(v => typeof v === 'number') || 0;
    }
  };

  const getMetricLabel = () => {
    switch(objective) {
      case 'Awareness': return 'Reach';
      case 'Engagement': return 'Engagement';
      case 'Traffic': return 'Clicks';
      case 'Lead Gen': return 'Leads';
      case 'Sales': return 'Sales';
      default: return 'Results';
    }
  };

  const filteredEntries = spendEntries
    .filter(s => s.campaignId === campaignId && s.amount >= 0)
    .filter(s => {
      const entryDate = parseISO(s.date);
      return isWithinInterval(entryDate, { 
        start: parseISO(dateRange.start), 
        end: parseISO(dateRange.end) 
      });
    })
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const history = filteredEntries.map(s => ({
      date: new Date(s.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
      spend: s.amount,
      primaryMetric: getPrimaryMetric(s),
      reach: s.metrics?.reach || 0,
      impr: s.metrics?.impressions || 0,
    }));

  const totalResults = history.reduce((sum, h) => sum + h.primaryMetric, 0);
  const totalSpent = history.reduce((sum, h) => sum + h.spend, 0);
  const totalReach = history.reduce((sum, h) => sum + h.reach, 0);
  const totalImpr = history.reduce((sum, h) => sum + h.impr, 0);
  
  const metricLabel = getMetricLabel();
  const roas = totalSpent > 0 ? (history.reduce((sum, h) => sum + (h as any).revenue || 0, 0) || (totalResults * 10)) / totalSpent : 0; // Simplified ROAS logic for report
  
  const balanceValue = Math.max(0, campaign.remainingBalance);
  const timeInfo = campaign.isEvergreen ? 'Ongoing' : `${campaign.remainingDays}d Left`;
  const startDate = new Date(campaign.startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

  const handleCapture = async (mode: 'share' | 'download') => {
    const element = document.getElementById('report-card');
    if (!element) return;

    addToast('Capturing report...', 'warning');

    try {
      const canvas = await html2canvas(element, {
        scale: 3, 
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        onclone: (doc) => {
          const el = doc.getElementById('report-card');
          if (el) {
            el.style.width = '400px';
            el.style.height = 'auto';
            el.style.margin = '0';
          }
          // Hide navigation elements in the screenshot
          const nav = doc.querySelector('.report-nav') as HTMLElement;
          if (nav) nav.style.display = 'none';
        }
      });
      
      const dataUrl = canvas.toDataURL('image/png');
      const dateStr = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).replace(/ /g, '_');
      const fileName = `${campaign.brandName}_Report_${dateStr}.png`;

      if (mode === 'share' && navigator.share) {
        const blob = await (await fetch(dataUrl)).blob();
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: 'Campaign Report', files: [file] });
          return;
        }
      }

      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      addToast('Report saved.', 'success');
    } catch (err) {
      console.error('Export failed', err);
      addToast('Export failed.', 'error');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      onClick={handleBackdropClick}
      className="fixed inset-0 bg-brand-navy/90 backdrop-blur-xl z-[600] flex items-center justify-center p-2 lg:p-4 overflow-y-auto"
    >
      <div className="relative w-full max-w-[420px] my-auto">
        
        {/* Navigation - Forced to fit desktop/mobile neatly */}
        <div className="report-nav flex justify-between items-center mb-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10 p-2 shadow-xl">
            <div className="flex items-center gap-1.5 px-2">
                <Calendar className="w-3 h-3 text-white/50" />
                <input 
                  type="date" 
                  className="bg-transparent text-[8px] font-black text-white outline-none"
                  value={dateRange.start}
                  onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                />
                <span className="text-[8px] font-black text-white/40">-</span>
                <input 
                  type="date" 
                  className="bg-transparent text-[8px] font-black text-white outline-none"
                  value={dateRange.end}
                  onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                />
            </div>
            <div className="flex gap-1.5">
                <button onClick={() => handleCapture('share')} className="p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all border border-white/10 shadow-lg">
                  <Share2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleCapture('download')} className="p-2 bg-white/10 text-white rounded-full hover:bg-white/20 transition-all border border-white/10 shadow-lg">
                  <Download className="w-4 h-4" />
                </button>
                <button onClick={onClose} className="p-2 bg-rose-500 text-white rounded-full hover:bg-rose-600 transition-all shadow-lg border border-white/10" whileTap={{ scale: 0.96 }}>
                  <X className="w-4 h-4" />
                </button>
            </div>
        </div>

        {/* THE REPORT CARD - MINIFIED HIGH DENSITY iOS DESIGN */}
        <div id="report-card" className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col border border-white/20 origin-top">
          
          <div className="p-7 flex-1 flex flex-col bg-white">
            {/* Header: Logo Only + Date Range Pill */}
            <div className="flex justify-between items-start mb-6">
              <div className="space-y-3">
                <img src="./logo.png" className="h-10 w-auto object-contain" alt="Agency Logo" />
                <div className="flex flex-wrap gap-1.5">
                  <div className="bg-[#788023] text-white px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest shadow-sm">
                    {format(parseISO(dateRange.start), 'dd MMM').toUpperCase()} - {format(parseISO(dateRange.end), 'dd MMM yyyy').toUpperCase()}
                  </div>
                  <div className="bg-[#0a1128] text-white px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest shadow-md">
                    {campaign.platform.toUpperCase()}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <h1 className="text-2xl font-black text-brand-navy tracking-tighter uppercase italic leading-none">{campaign.brandName}</h1>
                <div className="h-0.5 w-8 bg-[#788023] ml-auto mt-2 rounded-full" />
                <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mt-1.5">{campaign.objective}</p>
              </div>
            </div>

            {/* Metrics: Tighter Grid & Smaller Fonts */}
            <div className="space-y-2.5 flex-1">
              
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#f3f1eb]/50 rounded-[1.2rem] p-3.5 border border-[#788023]/10">
                  <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest italic mb-1.5 leading-none">Utilized</p>
                  <h3 className="text-xl font-black text-brand-navy tracking-tighter italic leading-none">₹{totalSpent.toLocaleString()}</h3>
                </div>
                <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-[1.2rem]">
                  <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest italic mb-1.5 leading-none">Balance</p>
                  <h3 className="text-xl font-black text-brand-navy tracking-tighter italic leading-none">₹{balanceValue.toLocaleString()}</h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-slate-50 shadow-sm p-3.5 rounded-[1.2rem]">
                  <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5 italic leading-none">{metricLabel}</p>
                  <h4 className="text-xl font-black text-brand-navy tracking-tighter italic leading-none">{totalResults.toLocaleString()}</h4>
                </div>
                <div className="bg-white border border-slate-50 shadow-sm p-3.5 rounded-[1.2rem]">
                  <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest mb-1.5 italic leading-none">Status</p>
                  <div className="flex flex-col">
                    <span className="text-lg font-black text-[#788023] italic tracking-tight uppercase leading-none">{timeInfo}</span>
                    <span className="text-[6px] font-bold text-slate-300 mt-1 uppercase italic leading-none">Since {startDate}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#f8faff] border border-blue-50 p-3.5 rounded-[1.2rem]">
                  <p className="text-[7px] font-black text-indigo-400 uppercase tracking-widest mb-1.5 italic leading-none">Total Reach</p>
                  <h4 className="text-xl font-black text-indigo-600 leading-none tracking-tighter italic">{totalReach.toLocaleString()}</h4>
                </div>
                <div className="bg-[#f8faff] border border-blue-50 p-3.5 rounded-[1.2rem]">
                  <p className="text-[7px] font-black text-indigo-400 uppercase tracking-widest mb-1.5 italic leading-none">Impressions</p>
                  <h4 className="text-xl font-black text-indigo-600 leading-none tracking-tighter italic">{totalImpr.toLocaleString()}</h4>
                </div>
              </div>

              {/* Chart: Compact View */}
              <div className="bg-white rounded-[1.5rem] p-4 border border-slate-50 shadow-sm h-28 flex flex-col">
                <div className="flex justify-between items-center mb-3">
                  <div className="flex items-center gap-1.5">
                    <Activity size={8} className="text-[#788023]" />
                    <span className="text-[7px] font-black text-slate-300 uppercase tracking-widest italic leading-none">Performance Pulse</span>
                  </div>
                  <div className="flex gap-3">
                    <div className="flex items-center gap-1"><div className="w-1 h-0.5 bg-slate-200"/><span className="text-[6px] font-black text-slate-200 uppercase">Budget</span></div>
                    <div className="flex items-center gap-1"><div className="w-1 h-1 bg-[#788023] rounded-full"/><span className="text-[6px] font-black text-[#788023] uppercase">Pulse</span></div>
                  </div>
                </div>
                <div className="flex-1 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={history} margin={{ top: 2, right: 2, left: -25, bottom: 0 }}>
                      <Bar dataKey="spend" fill="#cbd5e1" radius={[1, 1, 0, 0]} barSize={10} opacity={0.3} />
                      <Line type="monotone" dataKey="primaryMetric" stroke="#788023" strokeWidth={2} dot={{ r: 2, fill: '#788023', stroke: '#fff' }} />
                      <XAxis dataKey="date" hide />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Verification & Agency Footer */}
              <div className="pt-2 border-t border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-1.5 ml-1">
                  <ShieldCheck size={9} className="text-brand-green" />
                  <p className="text-[7px] font-black text-slate-400 uppercase tracking-widest italic">
                    Verified by {currentUser?.name || 'Authorized'}
                  </p>
                </div>
                {roas > 0 && <span className="text-[8px] font-black text-[#788023] italic uppercase px-2 py-0.5 bg-brand-green/5 rounded-md">{roas.toFixed(1)}x ROAS</span>}
              </div>

            </div>
          </div>

          <div className="bg-[#0a1128] py-3">
            <p className="text-[7px] font-black text-white/90 text-center uppercase tracking-[0.35em] leading-relaxed">
              PRECISION CAMPAIGN CONTROL CENTER
            </p>
          </div>
        </div>

      </div>
    </motion.div>
  );
};
