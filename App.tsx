
import React, { useState, useEffect, useCallback } from 'react';
import { SalaryComponents, ArrearCalculation, ExtractionResult, YearTenure } from './types';
import { extractPayslipData } from './services/geminiService';
import { 
  Calculator, 
  FileText, 
  TrendingUp, 
  IndianRupee, 
  Upload, 
  Loader2, 
  CheckCircle2,
  AlertCircle,
  Percent,
  MinusCircle,
  PlusCircle,
  Wallet,
  CalendarDays,
  ChevronRight,
  Zap,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  Info
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell
} from 'recharts';

const App: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [intakePercent, setIntakePercent] = useState<number>(70);
  
  const [salary, setSalary] = useState<SalaryComponents>({
    basic100: 36200,
    daRates: [42, 46, 50, 53, 58, 62],
    yearTenures: [
      { h1: 6, h2: 6 },
      { h1: 6, h2: 6 },
      { h1: 6, h2: 6 }
    ],
    hra100: 550,
    gis: 200,
    profTax: 208,
    npsPercent: 10
  });
  
  const [meta, setMeta] = useState<{name?: string; designation?: string}>({});
  const [calculations, setCalculations] = useState<ArrearCalculation[]>([]);

  const calculateArrears = useCallback((s: SalaryComponents) => {
    const years = [
      { year: 1, percent: 70, daIndices: [0, 1] },
      { year: 2, percent: 80, daIndices: [2, 3] },
      { year: 3, percent: 90, daIndices: [4, 5] },
    ];

    const results = years.map((yConfig, idx) => {
      let yearlyGrossArrear = 0;
      let yearlyNetArrear = 0;
      let totalFullNet = 0;
      let totalPaidNet = 0;
      let totalFullGross = 0;
      let totalPaidGross = 0;

      const tenure = s.yearTenures[idx];
      const totalMonths = tenure.h1 + tenure.h2;

      const calcMonth = (daRate: number, mCount: number) => {
        if (mCount <= 0) return;
        const factor = yConfig.percent / 100;
        const fullBasic = s.basic100;
        const fullDA = fullBasic * (daRate / 100);
        const fullGross = fullBasic + fullDA + s.hra100;
        const fullNPS = (fullBasic + fullDA) * (s.npsPercent / 100);
        const fullNet = fullGross - (fullNPS + s.gis + s.profTax);
        const paidBasic = s.basic100 * factor;
        const paidDA = paidBasic * (daRate / 100);
        const paidHRA = s.hra100 * factor;
        const paidGross = paidBasic + paidDA + paidHRA;
        const paidNPS = (paidBasic + paidDA) * (s.npsPercent / 100);
        const paidNet = paidGross - (paidNPS + s.gis + s.profTax);
        yearlyGrossArrear += (fullGross - paidGross) * mCount;
        yearlyNetArrear += (fullNet - paidNet) * mCount;
        totalFullNet += fullNet * mCount;
        totalPaidNet += paidNet * mCount;
        totalFullGross += fullGross * mCount;
        totalPaidGross += paidGross * mCount;
      };

      calcMonth(s.daRates[yConfig.daIndices[0]], tenure.h1);
      calcMonth(s.daRates[yConfig.daIndices[1]], tenure.h2);

      const divisor = totalMonths || 1;
      return {
        year: yConfig.year,
        paidPercentage: yConfig.percent,
        arrearPercentage: 100 - yConfig.percent,
        fullGross: totalFullGross / divisor,
        fullNet: totalFullNet / divisor,
        paidGross: totalPaidGross / divisor,
        paidNet: totalPaidNet / divisor,
        grossArrear: yearlyGrossArrear,
        netArrear: yearlyNetArrear,
        monthlyNetArrearAvg: yearlyNetArrear / divisor,
        daStart: s.daRates[yConfig.daIndices[0]],
        daEnd: s.daRates[yConfig.daIndices[1]],
        totalMonths
      };
    });

    setCalculations(results);
  }, []);

  useEffect(() => {
    calculateArrears(salary);
  }, [salary, calculateArrears]);

  const updateDARate = (index: number, val: number) => {
    const newRates = [...salary.daRates];
    newRates[index] = val;
    setSalary({ ...salary, daRates: newRates });
  };

  const updateTenure = (yearIdx: number, half: 'h1' | 'h2', val: number) => {
    const newTenures = [...salary.yearTenures];
    newTenures[yearIdx] = { ...newTenures[yearIdx], [half]: Math.min(6, Math.max(0, val)) };
    setSalary({ ...salary, yearTenures: newTenures });
  };

  const autoFillDA = () => {
    const newRates = [...salary.daRates];
    for (let i = 1; i < newRates.length; i++) {
      newRates[i] = newRates[i - 1] + 4;
    }
    setSalary({ ...salary, daRates: newRates });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        const result = await extractPayslipData(base64);
        if (result) {
          const factor = intakePercent / 100;
          const extractedBasic100 = Math.round(result.basic / factor);
          const currentDA = Math.round((result.da / result.basic) * 100);
          setSalary(prev => ({
            ...prev,
            basic100: extractedBasic100,
            daRates: [currentDA, currentDA + 4, currentDA + 8, currentDA + 12, currentDA + 16, currentDA + 20],
            hra100: Math.round((result.hra || 0) / factor)
          }));
          setMeta({ name: result.employeeName, designation: result.designation });
        } else {
          setError("AI analysis failed. Please enter data manually.");
        }
        setLoading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      setError("Error processing file.");
      setLoading(false);
    }
  };

  const totalNetArrears = calculations.reduce((acc, curr) => acc + curr.netArrear, 0);
  const totalGrossArrears = calculations.reduce((acc, curr) => acc + curr.grossArrear, 0);

  return (
    <div className="min-h-screen pb-20">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-white/70 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Calculator className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">Salary Arrear <span className="text-indigo-600">Pro</span></h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Intelligence Portal</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-emerald-500" /> Compliance 70-80-90
            </div>
            <div className="h-4 w-px bg-slate-200"></div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-500" /> AI-Powered
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-28 pb-16 bg-gradient-to-b from-slate-50 to-white overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-full -z-10 opacity-30 pointer-events-none">
          <div className="absolute top-10 left-10 w-64 h-64 bg-indigo-300 rounded-full blur-[100px]"></div>
          <div className="absolute bottom-10 right-10 w-64 h-64 bg-emerald-200 rounded-full blur-[100px]"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 mb-6 animate-fade-in">
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
            <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">MP Government Arrear Standards v2.5</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black text-slate-900 tracking-tight mb-4">
            Maximize Your Arrear <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-indigo-400 italic">Insights.</span>
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto mb-10 font-medium">
            Calculate precise 3-year probation arrears with complex DA schedules, deduction analysis, and tenure-specific adjustments.
          </p>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
             {[
               { icon: Sparkles, label: "AI Scanner", sub: "Scan Payslips" },
               { icon: CalendarDays, label: "DA Schedule", sub: "Jan/Jul Hikes" },
               { icon: MinusCircle, label: "Deductions", sub: "Net Pay Analysis" },
               { icon: Clock, label: "Tenure Support", sub: "Month Tracking" }
             ].map((feature, i) => (
               <div key={i} className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow group cursor-default">
                 <feature.icon className="w-6 h-6 text-indigo-500 mb-2 group-hover:scale-110 transition-transform" />
                 <p className="text-xs font-bold text-slate-800 uppercase tracking-wide">{feature.label}</p>
                 <p className="text-[10px] text-slate-400 font-medium">{feature.sub}</p>
               </div>
             ))}
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 -mt-8 relative z-10">
        
        {/* Sidebar Inputs */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* AI Upload Card */}
          <section className="bg-white/80 backdrop-blur-sm p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-white relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-24 h-24 bg-indigo-600/5 rounded-full"></div>
            <h2 className="text-sm font-black flex items-center gap-2 text-slate-800 mb-4 uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              Smart Intake
            </h2>
            
            {/* Percentage Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl mb-4">
              {[70, 80, 90].map((p) => (
                <button
                  key={p}
                  onClick={() => setIntakePercent(p)}
                  className={`flex-1 py-1.5 text-[10px] font-black rounded-lg transition-all ${
                    intakePercent === p 
                    ? 'bg-white text-indigo-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {p}% Slip
                </button>
              ))}
            </div>

            <label className="relative group cursor-pointer block border-2 border-dashed border-slate-200 rounded-2xl p-6 transition-all hover:border-indigo-400 hover:bg-indigo-50/50">
              <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} disabled={loading} />
              <div className="text-center">
                {loading ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mb-2" />
                    <span className="text-xs font-bold text-indigo-600">Analyzing Components...</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mb-1 group-hover:scale-110 transition-transform">
                      <Upload className="w-6 h-6 text-indigo-600" />
                    </div>
                    <span className="text-sm font-bold text-slate-700">Drop {intakePercent}% Payslip</span>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center">AI will back-calculate 100% scale</p>
                  </div>
                )}
              </div>
            </label>
            {error && <div className="mt-3 p-2 bg-red-50 text-red-600 rounded-lg text-[10px] font-bold border border-red-100 flex items-center gap-2">
              <AlertCircle className="w-3 h-3" /> {error}
            </div>}
          </section>

          {/* Core Configuration */}
          <section className="bg-white p-8 rounded-[2rem] shadow-lg shadow-slate-200/50 border border-slate-100">
            <h2 className="text-lg font-black mb-8 flex items-center gap-2 text-slate-900 tracking-tight">
              <Wallet className="w-5 h-5 text-indigo-600" />
              Pay Configuration
            </h2>
            
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 group-focus-within:text-indigo-600 transition-colors">100% Basic Salary</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={salary.basic100}
                    onChange={(e) => setSalary({...salary, basic100: Number(e.target.value)})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-800" 
                  />
                  <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                </div>
              </div>

              <div className="group">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 group-focus-within:text-indigo-600 transition-colors">100% HRA</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={salary.hra100}
                    onChange={(e) => setSalary({...salary, hra100: Number(e.target.value)})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold text-slate-800" 
                  />
                  <IndianRupee className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                </div>
              </div>
            </div>
          </section>

          {/* Advanced Schedule Config */}
          <section className="bg-indigo-600 p-8 rounded-[2rem] shadow-xl shadow-indigo-200/50 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform">
              <CalendarDays className="w-24 h-24 text-white" />
            </div>
            <div className="flex items-center justify-between mb-8 relative z-10">
              <h2 className="text-lg font-black flex items-center gap-2 text-white tracking-tight">
                <CalendarDays className="w-5 h-5" />
                Annual Matrix
              </h2>
              <button 
                onClick={autoFillDA}
                className="p-2 bg-white/20 hover:bg-white/30 text-white rounded-xl transition-all"
                title="Forecast DA hikes (+4%)"
              >
                <Zap className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-4 relative z-10">
              {salary.yearTenures.map((tenure, yIdx) => (
                <div key={yIdx} className="bg-indigo-700/50 backdrop-blur-md p-4 rounded-2xl border border-indigo-400/30">
                  <div className="flex justify-between items-center mb-3">
                    <span className="text-[10px] font-black text-indigo-200 uppercase tracking-widest">Year {yIdx + 1} ({[70, 80, 90][yIdx]}%)</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/50 text-[9px] font-black text-white">{tenure.h1 + tenure.h2} Mo</span>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    {/* H1 */}
                    <div className="space-y-2">
                      <p className="text-[9px] font-bold text-indigo-300 uppercase tracking-tighter">Jan-Jun (DA/Mo)</p>
                      <div className="flex gap-1.5">
                        <div className="relative flex-1">
                          <input 
                            type="number" 
                            value={salary.daRates[yIdx * 2]}
                            onChange={(e) => updateDARate(yIdx * 2, Number(e.target.value))}
                            className="w-full pl-2 pr-5 py-1.5 bg-indigo-900/30 border border-indigo-400/30 rounded-lg focus:border-white outline-none text-xs font-black text-white" 
                          />
                          <Percent className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-indigo-300" />
                        </div>
                        <input 
                          type="number" 
                          value={tenure.h1}
                          onChange={(e) => updateTenure(yIdx, 'h1', Number(e.target.value))}
                          className="w-10 px-1 py-1.5 bg-white/10 border border-white/20 rounded-lg text-center text-xs font-black text-white"
                        />
                      </div>
                    </div>
                    {/* H2 */}
                    <div className="space-y-2">
                      <p className="text-[9px] font-bold text-indigo-300 uppercase tracking-tighter">Jul-Dec (DA/Mo)</p>
                      <div className="flex gap-1.5">
                        <div className="relative flex-1">
                          <input 
                            type="number" 
                            value={salary.daRates[yIdx * 2 + 1]}
                            onChange={(e) => updateDARate(yIdx * 2 + 1, Number(e.target.value))}
                            className="w-full pl-2 pr-5 py-1.5 bg-indigo-900/30 border border-indigo-400/30 rounded-lg focus:border-white outline-none text-xs font-black text-white" 
                          />
                          <Percent className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-indigo-300" />
                        </div>
                        <input 
                          type="number" 
                          value={tenure.h2}
                          onChange={(e) => updateTenure(yIdx, 'h2', Number(e.target.value))}
                          className="w-10 px-1 py-1.5 bg-white/10 border border-white/20 rounded-lg text-center text-xs font-black text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Deduction Logic */}
          <section className="bg-white p-8 rounded-[2rem] shadow-lg shadow-slate-200/50 border border-slate-100 relative">
             <div className="absolute top-8 right-8 text-rose-500 opacity-20">
              <MinusCircle className="w-12 h-12" />
            </div>
            <h2 className="text-lg font-black mb-8 flex items-center gap-2 text-slate-900 tracking-tight">
              <MinusCircle className="w-5 h-5 text-rose-500" />
              Monthly Deductions
            </h2>
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 group-focus-within:text-rose-500 transition-colors">NPS Contribution %</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={salary.npsPercent}
                    onChange={(e) => setSalary({...salary, npsPercent: Number(e.target.value)})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-rose-500 outline-none transition-all font-bold text-slate-800" 
                  />
                  <Percent className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">GIS</label>
                  <input 
                    type="number" 
                    value={salary.gis}
                    onChange={(e) => setSalary({...salary, gis: Number(e.target.value)})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-rose-500 outline-none transition-all font-bold text-slate-800" 
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Prof Tax</label>
                  <input 
                    type="number" 
                    value={salary.profTax}
                    onChange={(e) => setSalary({...salary, profTax: Number(e.target.value)})}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-rose-500 outline-none transition-all font-bold text-slate-800" 
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Dashboard / Analytics */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Main Arrear Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col justify-between h-64 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:scale-110 transition-transform">
                <IndianRupee className="w-48 h-48 text-slate-900" />
              </div>
              <div>
                <span className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4 text-emerald-500" /> Projected Full Net Pay
                </span>
                <div className="text-5xl font-black text-slate-900 mt-4 tracking-tighter">₹{calculations[0]?.fullNet.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
                <p className="text-xs font-bold text-slate-400 mt-2">After all statutory deductions @ 100% scale</p>
              </div>
              <div className="flex items-center gap-4">
                 <div className="text-[10px] font-black bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full uppercase tracking-wider">
                  Gross: ₹{calculations[0]?.fullGross.toLocaleString(undefined, {maximumFractionDigits: 0})}
                 </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-700 to-indigo-900 p-8 rounded-[2.5rem] shadow-2xl shadow-indigo-300 text-white flex flex-col justify-between h-64 relative overflow-hidden group">
               <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:rotate-6 transition-transform">
                <TrendingUp className="w-48 h-48" />
              </div>
              <div>
                <span className="text-xs font-black text-indigo-200 uppercase tracking-widest flex items-center gap-2">
                  <Sparkles className="w-4 h-4" /> Total Payable Arrear
                </span>
                <div className="text-6xl font-black mt-4 tracking-tighter">₹{totalNetArrears.toLocaleString(undefined, {maximumFractionDigits: 0})}</div>
                <p className="text-xs font-bold text-indigo-200 mt-2 opacity-80 italic tracking-wide leading-relaxed">Exact Net difference cumulative across 3 years</p>
              </div>
              <div className="flex items-center gap-4">
                 <div className="text-[10px] font-black bg-white/10 px-3 py-1 rounded-full uppercase tracking-wider border border-white/20">
                  Gross Arrear: ₹{totalGrossArrears.toLocaleString(undefined, {maximumFractionDigits: 0})}
                 </div>
              </div>
            </div>
          </div>

          {/* Visual Trends */}
          <section className="bg-white p-10 rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Financial Trajectory</h2>
                <p className="text-sm font-medium text-slate-400 mt-1">Net Arrear gap progression across the probation phases</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-indigo-600"></span>
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Net Arrear</span>
              </div>
            </div>
            
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={calculations} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis 
                    dataKey="year" 
                    tickFormatter={(val) => `Year ${val}`} 
                    axisLine={false} 
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                  />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.15)', padding: '16px' }}
                    itemStyle={{ fontSize: '12px', fontWeight: '800', color: '#4f46e5' }}
                    labelStyle={{ fontSize: '10px', fontWeight: '900', textTransform: 'uppercase', color: '#94a3b8', marginBottom: '4px' }}
                    formatter={(value: number) => [`₹${value.toLocaleString()}`, 'Total Net Arrear']}
                  />
                  <Bar dataKey="netArrear" radius={[12, 12, 12, 12]} barSize={80}>
                    {calculations.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#6366f1', '#4f46e5', '#3730a3'][index]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Matrix Table */}
          <section className="bg-white rounded-[2.5rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
            <div className="p-8 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
              <div>
                <h2 className="font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <Info className="w-5 h-5 text-indigo-600" />
                  Phase Breakdown Matrix
                </h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Detailed month-by-month analysis summary</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Phase / Rule</th>
                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Worked Mo</th>
                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Avg Monthly Arrear</th>
                    <th className="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Phase Arrear Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {calculations.map((calc) => (
                    <tr key={calc.year} className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="font-extrabold text-slate-800 tracking-tight">Year {calc.year} Probation</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[9px] font-black bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full uppercase">{calc.paidPercentage}% Scale</span>
                          <span className="text-[9px] font-bold text-slate-400">DA: {calc.daStart}% to {calc.daEnd}%</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 text-slate-600 text-xs font-black border border-slate-200">{calc.totalMonths}</span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <span className="text-sm font-extrabold text-slate-700 tracking-tight">₹{calc.monthlyNetArrearAvg.toLocaleString(undefined, {maximumFractionDigits: 0})}</span>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="text-lg font-black text-indigo-600 tracking-tighter flex items-center justify-end gap-1">
                          ₹{calc.netArrear.toLocaleString(undefined, {maximumFractionDigits: 0})}
                          <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-900 text-white">
                  <tr>
                    <td colSpan={3} className="px-8 py-8 font-black text-right text-slate-400 text-xs uppercase tracking-widest">Total Cumulative Net Arrear</td>
                    <td className="px-8 py-8 text-right font-black text-3xl text-emerald-400 tracking-tighter">₹{totalNetArrears.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Expert Note */}
          <div className="p-8 bg-indigo-50 rounded-[2.5rem] border border-indigo-100 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-[0.05]">
              <Info className="w-24 h-24 text-indigo-900" />
            </div>
            <div className="flex items-center gap-2 text-indigo-800 font-black mb-4 uppercase tracking-widest text-[11px] relative z-10">
              <ShieldCheck className="w-4 h-4" /> Calculation Logic Audit
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
              <div className="space-y-3">
                <p className="text-[11px] text-indigo-900/80 leading-relaxed font-medium">
                  <strong>AI Analysis:</strong> Payslip data is processed via Google Gemini 3.0 Flash to ensure accurate component extraction from standard government certificates.
                </p>
                <p className="text-[11px] text-indigo-900/80 leading-relaxed font-medium">
                  <strong>Deduction Recalculation:</strong> NPS (10% of Basic+DA) is dynamically adjusted for every month based on the specific probation scale (70/80/90).
                </p>
              </div>
              <div className="space-y-3">
                <p className="text-[11px] text-indigo-900/80 leading-relaxed font-medium">
                  <strong>Tenure Granularity:</strong> Supports partial months (0-12) per year to accommodate new joiners or mid-year phase transitions.
                </p>
                <p className="text-[11px] text-indigo-900/80 leading-relaxed font-medium">
                  <strong>DA Schedule:</strong> Accounts for statutory January and July DA hikes individually across the 36-month timeline.
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>

      <footer className="mt-24 border-t border-slate-100 py-16 text-center">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-center gap-2 mb-6 text-slate-800">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
               <Calculator className="text-white w-4 h-4" />
            </div>
            <span className="text-lg font-black tracking-tight uppercase">Salary Arrear <span className="text-indigo-600">Pro</span></span>
          </div>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8">
            <span className="hover:text-indigo-600 transition-colors cursor-pointer">Security Center</span>
            <span className="hover:text-indigo-600 transition-colors cursor-pointer">Privacy Protocol</span>
            <span className="hover:text-indigo-600 transition-colors cursor-pointer">MP Standards v2.5</span>
            <span className="hover:text-indigo-600 transition-colors cursor-pointer">Support Hub</span>
          </div>
          <p className="text-slate-300 text-[10px] font-bold uppercase tracking-[0.4em]">
            Precision Engineering for Government Payroll Intelligence
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
