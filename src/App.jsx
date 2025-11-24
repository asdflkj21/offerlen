import React, { useState, useMemo } from 'react';
import { 
  BrainCircuit, Calculator, TrendingUp, Wallet, Clock, 
  MapPin, Building2, AlertTriangle, CheckCircle2, 
  ArrowRight, RotateCcw, Search, Home, 
  Zap, Shield, Users, Lock, Landmark, 
  PiggyBank, Key, Target, Gauge, HeartPulse
} from 'lucide-react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell 
} from 'recharts';

// ==========================================
// 1. 静态数据库 (Data & Config)
// ==========================================

// 城市数据：房价、户口价值、生活成本系数
const CITY_META = {
  'bj': { label: '北京', price: 65000, hukouVal: 80, costIndex: 1.0, strict: true, desc: '首付压力极大，户口价值千金' },
  'sh': { label: '上海', price: 62000, hukouVal: 70, costIndex: 1.0, strict: true, desc: '积分落户，精致但昂贵' },
  'sz': { label: '深圳', price: 55000, hukouVal: 40, costIndex: 0.95, strict: false, desc: '搞钱圣地，房产均价极高' },
  'hz': { label: '杭州', price: 35000, hukouVal: 30, costIndex: 0.85, strict: false, desc: '新一线天花板，互联网卷' },
  'cd': { label: '成都', price: 18000, hukouVal: 10, costIndex: 0.6, strict: false, desc: '生活安逸，性价比高' },
  'wh': { label: '武汉', price: 17000, hukouVal: 10, costIndex: 0.6, strict: false, desc: '九省通衢，教育资源好' },
  'other': { label: '其他二线', price: 12000, hukouVal: 5, costIndex: 0.5, strict: false, desc: '降维打击，生活轻松' },
};

// 技能类型：影响后路指数
const SKILL_TYPES = [
  { id: 'universal_hard', label: '通用硬技能 (代码/财务/法务)', transfer: 0.9, risk: 0.1, desc: '硬通货，跳槽随意' },
  { id: 'universal_soft', label: '通用软技能 (销售/运营/PM)', transfer: 0.7, risk: 0.3, desc: '依赖平台光环' },
  { id: 'niche_tech', label: '专用技术 (特定设备/专有语言)', transfer: 0.4, risk: 0.7, desc: '离职即失业风险' },
  { id: 'soe_resource', label: '体制内运作 (公文/协调)', transfer: 0.2, risk: 0.9, desc: '体系内无敌，出圈为零' },
];

// 公积金基数类型
const HOUSING_FUND_BASES = [
  { id: 'full', label: '按实际月薪全额交', factor: 1.0 },
  { id: 'min', label: '按城市最低基数交', factor: 0.3 }, // 估算
  { id: 'cap', label: '按城市封顶基数交', factor: 1.0, isCap: true }, // 逻辑中处理封顶
];

// 毒药测试题库 (8道)
const POISON_QUESTIONS = [
  {
    id: 1,
    title: "通勤 vs 居住",
    desc: "暴雨天的早晨，你更无法忍受哪种痛苦？",
    options: [
      { label: "地狱通勤", desc: "住得舒服，但每天往返3小时，挤到缺氧。", delta: { commute: -8, env: 3 } },
      { label: "蜗居老破小", desc: "步行上班，但住在隔音差的10平米单间。", delta: { commute: 3, env: -8 } }
    ]
  },
  {
    id: 2,
    title: "加班 vs 贫穷",
    desc: "作为应届生，这两种开局你更怕哪个？",
    options: [
      { label: "996ICU", desc: "年包40w，但完全没生活，身体亮红灯。", delta: { wlb: -8, money: 5 } },
      { label: "月光族", desc: "早9晚6，但扣完房租吃饭，剩不下钱。", delta: { wlb: 5, money: -8 } }
    ]
  },
  {
    id: 3,
    title: "买房执念",
    desc: "面对一线城市的高房价，你的心态是？",
    options: [
      { label: "必须上车", desc: "掏空六个钱包也要买房，否则没安全感。", delta: { house: 8, stability: 2 } },
      { label: "租房至上", desc: "绝不当房奴，大不了以后回老家。", delta: { house: -8, stability: -2 } }
    ]
  },
  {
    id: 4,
    title: "人际关系",
    desc: "哪种职场氛围会让你想离职？",
    options: [
      { label: "冷漠机器", desc: "大厂螺丝钉，一年都不知道同事名字。", delta: { culture: -3, efficiency: 5 } },
      { label: "酒局江湖", desc: "体制内，办事靠关系，每周都要挡酒。", delta: { culture: -8, efficiency: -5 } }
    ]
  },
  {
    id: 5,
    title: "技能发展",
    desc: "关于未来3年，你更焦虑的是？",
    options: [
      { label: "温水青蛙", desc: "稳定不裁员，但技能退化，离开这就废了。", delta: { growth: -8, stability: 5 } },
      { label: "随时失业", desc: "学的东西很前沿，但公司随时可能倒闭。", delta: { growth: 5, stability: -8 } }
    ]
  },
  {
    id: 6,
    title: "工作意义",
    desc: "以下哪种工作内容让你更崩溃？",
    options: [
      { label: "机械重复", desc: "像流水线一样复制粘贴，毫无智力挑战。", delta: { meaning: -5, stress: -2 } },
      { label: "时刻待命", desc: "虽然不坐班，但微信群24小时响个不停。", delta: { meaning: 2, stress: -8 } }
    ]
  },
  {
    id: 7,
    title: "扎根代价",
    desc: "如果为了留在北京/上海，必须牺牲一样？",
    options: [
      { label: "牺牲当下", desc: "拿户口，但前5年工资极低，过得苦。", delta: { hukou: 8, money: -3 } },
      { label: "牺牲未来", desc: "拿高薪，但没户口，孩子上学难。", delta: { hukou: -8, money: 5 } }
    ]
  },
  {
    id: 8,
    title: "领导风格",
    desc: "两个烂领导，一定要选一个？",
    options: [
      { label: "暴躁PUA", desc: "能力强能学到东西，但经常骂人。", delta: { wlb: -2, growth: 3 } },
      { label: "无能老好人", desc: "脾气好不找事，但扛不住事没资源。", delta: { wlb: 3, growth: -5 } }
    ]
  }
];

// ==========================================
// 2. 主组件逻辑
// ==========================================

const OfferLensUltimate = () => {
  // 状态：阶段控制 'test' | 'profile' | 'input' | 'report'
  const [stage, setStage] = useState('test'); 
  const [qIndex, setQIndex] = useState(0);

  // 状态：用户画像 (厌恶/偏好权重) - 初始为0，正负代表方向
  const [profile, setProfile] = useState({
    commute: 0, env: 0, wlb: 0, money: 0, 
    house: 0, stability: 0, culture: 0, efficiency: 0,
    growth: 0, meaning: 0, stress: 0, hukou: 0
  });

  // 状态：Offer 事实数据 (默认值)
  const [facts, setFacts] = useState({
    // --- Money ---
    baseSalary: 15000, // 月薪
    months: 14,        // 薪数
    fundRatio: 12,     // 公积金比例
    fundBaseType: 'full', // 基数类型
    hasCanteen: true,  // 包吃
    mealSubsidy: 500,  // 餐补
    
    // --- Housing ---
    providesHousing: false,
    rentCost: 3500, // 房租
    
    // --- Rooting (买房) ---
    city: 'bj',
    hasHukou: false,
    familySupport: 50, // 父母支持(万)
    targetHouseSize: 80, // 平米
    
    // --- Time ---
    workStart: 9.5, 
    workEnd: 20.0, 
    breakTime: 1.5, 
    workDays: 5,
    commuteOneWay: 50, // 分钟

    // --- Career ---
    companyType: 'internet', // internet, soe, startup
    skillType: 'universal_hard', 
    isCore: true, // 核心部门
    salaryExpect: 20 // 期望总包(万)
  });

  // 处理毒药测试选择
  const handlePoison = (delta) => {
    const newProfile = { ...profile };
    Object.keys(delta).forEach(k => newProfile[k] = (newProfile[k] || 0) + delta[k]);
    setProfile(newProfile);
    
    if (qIndex < POISON_QUESTIONS.length - 1) {
      setQIndex(qIndex + 1);
    } else {
      setStage('profile');
    }
  };

  // 生成用户标签
  const userTags = useMemo(() => {
    const tags = [];
    if (profile.commute <= -5) tags.push({t: "通勤过敏", c: "bg-red-100 text-red-800"});
    if (profile.wlb <= -5) tags.push({t: "拒绝加班", c: "bg-orange-100 text-orange-800"});
    if (profile.money <= -5) tags.push({t: "搞钱至上", c: "bg-green-100 text-green-800"});
    if (profile.house >= 5) tags.push({t: "买房执念", c: "bg-blue-100 text-blue-800"});
    if (profile.hukou >= 5) tags.push({t: "户口刚需", c: "bg-purple-100 text-purple-800"});
    if (profile.growth <= -5) tags.push({t: "成长焦虑", c: "bg-indigo-100 text-indigo-800"});
    if (profile.culture <= -5) tags.push({t: "社恐", c: "bg-slate-200 text-slate-800"});
    return tags;
  }, [profile]);

  // ==========================================
  // 3. 核心分析算法 (The Brain)
  // ==========================================
  const report = useMemo(() => {
    const meta = CITY_META[facts.city];
    const skillInfo = SKILL_TYPES.find(s => s.id === facts.skillType);

    // --- A. 薪资与税务 (Income & Tax) ---
    // 估算基数
    let fundBase = facts.baseSalary;
    if (facts.fundBaseType === 'min') fundBase = 2500;
    if (facts.fundBaseType === 'cap') fundBase = 32000; // 简略封顶
    if (facts.baseSalary < fundBase) fundBase = facts.baseSalary;

    // 公积金 (双边)
    const monthlyFundUser = fundBase * (facts.fundRatio / 100);
    const monthlyFundTotal = monthlyFundUser * 2;
    const annualFundTotal = monthlyFundTotal * 12;

    // 社保估算 (个人部分，约10.5%)
    const monthlySocial = fundBase * 0.105;

    // 个税估算 (简化版: (Base - 5000 - 社保公积金) * 税率)
    const taxBase = Math.max(0, facts.baseSalary - 5000 - monthlySocial - monthlyFundUser);
    let taxRate = 0.03; // 简略分档
    if (taxBase > 3000) taxRate = 0.1;
    if (taxBase > 12000) taxRate = 0.2;
    const monthlyTax = taxBase * taxRate;

    // 月到手 (Net Income)
    const monthlyNet = facts.baseSalary - monthlySocial - monthlyFundUser - monthlyTax + facts.mealSubsidy;
    
    // 真实房租
    const realRent = facts.providesHousing ? 0 : facts.marketRent;

    // 月可支配 (Disposable)
    const monthlyDisposable = monthlyNet - realRent;

    // 年包总价值 (Pre-tax Total Package + Hidden Benefits)
    const canteenVal = facts.hasCanteen ? 800 * 12 : 0;
    const annualTotalVal = (facts.baseSalary * facts.months) + annualFundTotal + canteenVal + (facts.mealSubsidy * 12);
    const annualTotalValWan = annualTotalVal / 10000;

    // 年净结余 (Savings Potential)
    // 假设每月生活费 3000
    const annualLivingCost = 3000 * 12;
    // 结余 = (月到手 - 房租) * 12 + 年终奖(预估税后) - 生活费 + 公积金(视为强制储蓄)
    const annualBonusNet = (facts.baseSalary * (facts.months - 12)) * 0.9; // 简单扣税
    const annualSavings = (monthlyDisposable * 12) + annualBonusNet - annualLivingCost + annualFundTotal;

    // --- B. 时间与时薪 (Time & ROI) ---
    const dailyWork = facts.workEnd - facts.workStart - facts.breakTime;
    const dailyCommuteHours = facts.commuteOneWay * 2 / 60;
    const dailyTotalInvest = dailyWork + dailyCommuteHours;
    const weeklyTotalInvest = dailyTotalInvest * facts.workDays;
    const annualTotalHours = weeklyTotalInvest * 50; // 50周

    // 真实时薪 (Real Hourly Rate)
    const realHourly = annualTotalVal / annualTotalHours;

    // --- C. 扎根与买房 (Rooting) ---
    const houseTotalPrice = meta.price * facts.targetHouseSize / 10000; // 万
    const downPaymentReq = houseTotalPrice * 0.35; // 35%首付
    const downPaymentGap = Math.max(0, downPaymentReq - facts.familySupport);
    const yearsToDownPayment = annualSavings > 0 ? (downPaymentGap / (annualSavings / 10000)) : 999;

    // 户口隐形加成
    let hukouScore = 0;
    if (facts.hasHukou && meta.strict) {
        // 户口价值：根据用户执念加权
        hukouScore = meta.hukouVal * (profile.hukou > 0 ? 1.5 : 0.8);
    }

    // --- D. 痛点检测 (Pain Points) ---
    const warnings = [];
    let scoreDeduction = 0;
    
    // 检测通勤
    if (profile.commute < -4 && facts.commuteOneWay > 45) {
      warnings.push("严重违背通勤偏好 (45min+)");
      scoreDeduction += 15;
    }
    // 检测WLB
    if (profile.wlb < -4 && weeklyTotalInvest > 55) {
      warnings.push("严重违背工时偏好 (55h+)");
      scoreDeduction += 20;
    }
    // 检测环境/房租
    if (profile.env < -4 && !facts.providesHousing && monthlyDisposable < 4000) {
      warnings.push("低薪且不包住，居住品质极差");
      scoreDeduction += 15;
    }
    // 检测户口
    if (profile.hukou > 4 && !facts.hasHukou && meta.strict) {
      warnings.push("无户口，无法满足扎根执念");
      scoreDeduction += 20;
    }
    // 检测技能风险
    if (skillInfo.risk > 0.6 && facts.companyType !== 'soe') {
      warnings.push("高风险专用技能，且非体制内");
      scoreDeduction += 10;
    }

    // --- E. 综合打分 (Final Score) ---
    // 1. 经济分 (0-100)
    let scoreEcon = Math.min(100, (monthlyDisposable / 10000) * 100); // 月可支配1w满分
    
    // 2. 上车分 (0-100)
    let scoreHouse = 0;
    if (yearsToDownPayment <= 3) scoreHouse = 100;
    else if (yearsToDownPayment > 15) scoreHouse = 0;
    else scoreHouse = 100 - (yearsToDownPayment - 3) * 8;

    // 3. 后路分 (0-100)
    let scoreExit = skillInfo.transfer * 100;
    if (facts.companyType === 'internet') scoreExit += 15;
    if (facts.companyType === 'soe') scoreExit -= 10;

    // 4. 加权汇总
    let baseScore = (scoreEcon * 0.4 + scoreHouse * 0.3 + scoreExit * 0.3);
    // 加上户口分
    baseScore += (hukouScore / 2); // 户口价值换算成分数
    
    let finalScore = baseScore - scoreDeduction;
    finalScore = Math.min(100, Math.max(0, finalScore));

    return {
      finalScore: finalScore.toFixed(0),
      monthlyNet, monthlyDisposable, realHourly, annualTotalValWan,
      houseTotalPrice, downPaymentReq, downPaymentGap, yearsToDownPayment,
      annualSavingsWan: annualSavings / 10000,
      warnings,
      scoreDetails: { scoreEcon, scoreHouse, scoreExit },
      pppValue: monthlyDisposable / meta.costIndex, // 购买力平价
      radarData: [
        { subject: '净收入', A: scoreEcon, fullMark: 100 },
        { subject: '上车力', A: scoreHouse, fullMark: 100 },
        { subject: '后路', A: scoreExit, fullMark: 100 },
        { subject: '户口', A: facts.hasHukou ? 100 : 20, fullMark: 100 },
        { subject: 'WLB', A: Math.max(0, 100 - (weeklyTotalInvest - 40)*2), fullMark: 100 },
        { subject: '稳定性', A: facts.companyType === 'soe' ? 95 : (facts.companyType === 'internet' ? 60 : 40), fullMark: 100 }
      ]
    };
  }, [facts, profile]);

  // ==========================================
  // 4. 视图渲染 (Render Views)
  // ==========================================

  // VIEW 1: Poison Test
  if (stage === 'test') {
    const q = POISON_QUESTIONS[qIndex];
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="max-w-xl w-full animate-in fade-in zoom-in duration-500">
          <div className="flex justify-between items-center mb-8">
            <span className="text-xs font-mono text-rose-500 bg-rose-500/10 px-2 py-1 rounded">SCENARIO {qIndex+1}/{POISON_QUESTIONS.length}</span>
            <span className="text-xs text-slate-500">心理画像构建中...</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-4 leading-tight">{q.title}</h1>
          <p className="text-slate-400 mb-8 text-lg">{q.desc}</p>
          <div className="space-y-4">
            {q.options.map((opt, idx) => (
              <button key={idx} onClick={() => handlePoison(opt.delta)} 
                className="w-full p-6 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-rose-500 text-left rounded-2xl transition-all group">
                <div className="text-xl font-bold text-white mb-2 group-hover:text-rose-400">{opt.label}</div>
                <div className="text-sm text-slate-400">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // VIEW 2: Profile Review
  if (stage === 'profile') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden p-8 text-center animate-in slide-in-from-bottom-8 duration-500">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full mx-auto flex items-center justify-center mb-6">
             <BrainCircuit size={40}/>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">画像构建完成</h2>
          <p className="text-sm text-slate-500 mb-8">系统已识别出你的潜意识痛点</p>
          
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {userTags.length > 0 ? userTags.map((tag, i) => (
              <span key={i} className={`px-3 py-1 rounded-full text-xs font-bold ${tag.c}`}>{tag.t}</span>
            )) : <span className="text-slate-400 text-sm">你的心态非常平衡，是个六边形战士。</span>}
          </div>
          
          <button onClick={() => setStage('input')} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
            开始分析 Offer <ArrowRight size={18}/>
          </button>
          <button onClick={() => {setStage('test'); setQIndex(0); setProfile({});}} className="mt-4 text-xs text-slate-400 hover:text-slate-600 flex items-center justify-center gap-1">
            <RotateCcw size={12}/> 重测
          </button>
        </div>
      </div>
    );
  }

  // VIEW 3: Main Interface (Input + Report)
  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-6 font-sans text-slate-800 flex justify-center">
      <div className="max-w-7xl w-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col lg:flex-row min-h-[900px]">
        
        {/* --- LEFT COLUMN: 事实录入 (40%) --- */}
        <div className="lg:w-[40%] bg-slate-50 border-r border-slate-200 p-8 overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
              <Calculator className="text-blue-600"/> 详情还原
            </h2>
            <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded">OFFERLENS ULTIMATE</span>
          </div>

          <div className="space-y-8">
            
            {/* 1. 坐标与扎根 */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-blue-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><MapPin size={14}/> 坐标与扎根</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-500 block mb-1">目标城市</label>
                  <select className="w-full p-2.5 bg-slate-50 rounded-lg font-bold text-sm border border-slate-200 outline-none"
                     value={facts.city} onChange={e=>setFacts({...facts, city:e.target.value})}>
                     {Object.entries(CITY_META).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <div className="mt-2 text-[10px] text-slate-400 bg-slate-50 p-2 rounded">
                     {CITY_META[facts.city].desc}
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                   <span className="text-sm font-bold text-slate-700">Offer 解决户口?</span>
                   <input type="checkbox" className="w-5 h-5 accent-blue-600" checked={facts.hasHukou} onChange={e=>setFacts({...facts, hasHukou:e.target.checked})}/>
                </div>

                {/* 买房参数 */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                   <div className="flex justify-between text-xs text-slate-500">
                      <span>父母首付支持</span>
                      <span className="font-bold text-slate-800">{facts.familySupport} 万</span>
                   </div>
                   <input type="range" min="0" max="500" step="10" className="w-full h-1.5 bg-slate-200 rounded-full accent-slate-800" value={facts.familySupport} onChange={e=>setFacts({...facts, familySupport:Number(e.target.value)})}/>
                   
                   <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">目标面积(㎡):</span>
                      <input type="number" className="w-16 border-b bg-transparent text-center text-sm font-bold" value={facts.targetHouseSize} onChange={e=>setFacts({...facts, targetHouseSize:Number(e.target.value)})}/>
                   </div>
                </div>
              </div>
            </section>

            {/* 2. 薪资与福利 */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-green-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><Wallet size={14}/> 钱袋子</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div><label className="text-xs text-slate-500 block mb-1">税前月薪</label><input type="number" className="w-full font-bold border-b p-1" value={facts.baseSalary} onChange={e=>setFacts({...facts, baseSalary:Number(e.target.value)})}/></div>
                <div><label className="text-xs text-slate-500 block mb-1">年底薪数</label><input type="number" className="w-full font-bold border-b p-1" value={facts.months} onChange={e=>setFacts({...facts, months:Number(e.target.value)})}/></div>
              </div>
              
              <div className="bg-green-50/50 p-3 rounded-xl border border-green-100 space-y-3 mb-4">
                 <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-xs text-green-700 block mb-1">公积金比例</label>
                      <div className="flex items-center gap-1"><input type="number" className="w-full bg-white border rounded p-1 text-center text-sm font-bold" value={facts.fundRatio} onChange={e=>setFacts({...facts, fundRatio:Number(e.target.value)})}/>%</div>
                    </div>
                    <div className="flex-[2]">
                      <label className="text-xs text-green-700 block mb-1">缴纳基数</label>
                      <select className="w-full bg-white border rounded p-1 text-xs" value={facts.fundBaseType} onChange={e=>setFacts({...facts, fundBaseType:e.target.value})}>
                        {HOUSING_FUND_BASES.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}
                      </select>
                    </div>
                 </div>
                 <div className="flex justify-between items-center pt-2 border-t border-green-200">
                    <label className="text-xs flex items-center gap-1 text-green-800"><input type="checkbox" checked={facts.hasCanteen} onChange={e=>setFacts({...facts, hasCanteen:e.target.checked})}/> 包三餐</label>
                    <div className="text-xs flex items-center gap-1 text-green-800">餐补/月:<input type="number" className="w-12 border-b bg-transparent text-center" value={facts.mealSubsidy} onChange={e=>setFacts({...facts, mealSubsidy:Number(e.target.value)})}/></div>
                 </div>
              </div>

              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-600">提供宿舍/公寓?</label>
                    <input type="checkbox" className="accent-blue-600" checked={facts.providesHousing} onChange={e=>setFacts({...facts, providesHousing:e.target.checked})}/>
                 </div>
                 <div className={facts.providesHousing ? 'opacity-40' : ''}>
                    <label className="text-xs text-slate-400 block mb-1">当地同等房租 (元)</label>
                    <input type="number" disabled={facts.providesHousing} className="w-full font-bold border-b text-red-500" value={facts.marketRent} onChange={e=>setFacts({...facts, marketRent:Number(e.target.value)})}/>
                 </div>
              </div>
            </section>

            {/* 3. 工时与环境 */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-orange-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><Clock size={14}/> 苦劳账</h3>
              <div className="flex items-center gap-2 text-sm mb-4">
                 <input type="number" step="0.5" className="w-12 border rounded text-center p-1" value={facts.workStart} onChange={e=>setFacts({...facts, workStart:Number(e.target.value)})}/>
                 <span className="text-slate-300">~</span>
                 <input type="number" step="0.5" className="w-12 border rounded text-center p-1" value={facts.workEnd} onChange={e=>setFacts({...facts, workEnd:Number(e.target.value)})}/>
                 <span className="text-xs text-slate-400 ml-auto">午休</span>
                 <input type="number" step="0.5" className="w-10 border rounded text-center p-1" value={facts.breakTime} onChange={e=>setFacts({...facts, breakTime:Number(e.target.value)})}/>h
              </div>
              <div>
                 <div className="flex justify-between text-xs text-slate-500 mb-1"><span>单程通勤</span><span className="font-bold text-slate-800">{facts.commuteOneWay} min</span></div>
                 <input type="range" max="120" className="w-full h-1 bg-slate-200 rounded accent-slate-600" value={facts.commuteOneWay} onChange={e=>setFacts({...facts, commuteOneWay:Number(e.target.value)})}/>
              </div>
            </section>
            
            {/* 4. 后路 */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-purple-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><TrendingUp size={14}/> 赛道与后路</h3>
              <div className="grid grid-cols-1 gap-3">
                 <select className="w-full p-2 bg-slate-50 rounded text-sm border border-slate-200" value={facts.companyType} onChange={e=>setFacts({...facts, companyType:e.target.value})}>
                   <option value="internet">互联网大厂</option><option value="soe">国企/央企/事业单位</option><option value="startup">创业公司</option>
                 </select>
                 <select className="w-full p-2 bg-slate-50 rounded text-sm border border-slate-200" value={facts.skillType} onChange={e=>setFacts({...facts, skillType:e.target.value})}>
                   {SKILL_TYPES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
                 </select>
                 <label className="flex items-center gap-2 text-xs text-slate-600 mt-1">
                   <input type="checkbox" checked={facts.isCore} onChange={e=>setFacts({...facts, isCore:e.target.checked})}/> 核心盈利部门
                 </label>
              </div>
            </section>
          </div>
        </div>

        {/* --- RIGHT COLUMN: 深度分析仪表盘 (60%) --- */}
        <div className="lg:w-[60%] bg-slate-900 text-white p-8 flex flex-col relative overflow-y-auto custom-scrollbar">
           
           {/* 1. 顶部警报系统 (Pain Points) */}
           <div className="mb-6">
             {report.warnings.length > 0 ? (
               <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-4 flex items-start gap-3">
                 <AlertTriangle className="text-rose-400 shrink-0 mt-0.5" size={20}/>
                 <div>
                   <div className="text-sm font-bold text-rose-400 mb-1">痛点警报：此 Offer 触碰了你的底线</div>
                   <ul className="list-disc list-inside text-xs text-rose-200/80 space-y-1">
                     {report.warnings.map((w, i) => <li key={i}>{w}</li>)}
                   </ul>
                 </div>
               </div>
             ) : (
               <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center gap-3">
                 <CheckCircle2 className="text-emerald-400" size={20}/>
                 <div className="text-sm font-bold text-emerald-400">安全：未触碰你的核心厌恶点</div>
               </div>
             )}
           </div>

           {/* 2. 核心大分与结论 */}
           <div className="flex items-center gap-8 mb-8 border-b border-white/10 pb-8">
             <div className="relative w-40 h-40 flex items-center justify-center shrink-0">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                   <circle cx="80" cy="80" r="70" fill="transparent" stroke="#1e293b" strokeWidth="10"/>
                   <circle cx="80" cy="80" r="70" fill="transparent" stroke={report.finalScore>80?"#10b981":report.finalScore>60?"#f59e0b":"#f43f5e"} strokeWidth="10"
                     strokeDasharray={2*Math.PI*70} strokeDashoffset={2*Math.PI*70*(1-report.finalScore/100)} strokeLinecap="round"/>
                </svg>
                <div className="text-center">
                  <div className="text-5xl font-black tracking-tighter">{report.finalScore}</div>
                  <div className="text-[10px] text-slate-400 font-bold mt-1">综合推荐分</div>
                </div>
             </div>
             <div className="flex-1">
               <div className="text-2xl font-bold mb-2">
                 {report.finalScore > 80 ? "🌟 梦中情司 (强烈推荐)" : report.finalScore > 60 ? "⚖️ 尚可一试 (作为保底)" : "💣 深坑预警 (建议放弃)"}
               </div>
               <div className="text-sm text-slate-400 leading-relaxed mb-3">
                 {facts.hasHukou ? "户口价值极大地拉高了综合评分。" : ""}
                 {report.yearsToDownPayment > 10 ? "上车压力极大，建议重新评估城市选择。" : "买房压力在可控范围内。"}
                 {profile.wlb < 0 && report.realHourly < 50 ? " 且时薪极低，属于‘无效内卷’。" : ""}
               </div>
               <div className="flex gap-2">
                 {report.yearsToDownPayment <= 5 && <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-400 text-xs font-bold">🏠 轻松上车</span>}
                 {report.scoreDetails.scoreExit > 80 && <span className="px-2 py-1 rounded bg-blue-500/20 text-blue-400 text-xs font-bold">🚀 绝佳跳板</span>}
                 {report.monthlyDisposable > 10000 && <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-400 text-xs font-bold">💰 现金奶牛</span>}
               </div>
             </div>
           </div>

           {/* 3. 核心指标卡片矩阵 */}
           <div className="grid grid-cols-3 gap-4 mb-8">
              <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                 <div className="flex items-center gap-2 text-xs text-slate-400 mb-2"><Wallet size={14}/> 月净到手 (去房租)</div>
                 <div className="text-2xl font-bold text-emerald-400">¥ {report.monthlyDisposable.toFixed(0)}</div>
                 <div className="text-[10px] text-slate-500 mt-1">当地购买力 ≈ {report.pppValue.toFixed(0)}</div>
              </div>
              <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                 <div className="flex items-center gap-2 text-xs text-slate-400 mb-2"><Gauge size={14}/> 真实时薪</div>
                 <div className="text-2xl font-bold text-blue-400">¥ {report.realHourly.toFixed(0)}</div>
                 <div className="text-[10px] text-slate-500 mt-1">含公积金/福利/通勤成本</div>
              </div>
              <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                 <div className="flex items-center gap-2 text-xs text-slate-400 mb-2"><PiggyBank size={14}/> 年净结余 (估)</div>
                 <div className="text-2xl font-bold text-amber-400">{report.annualSavingsWan.toFixed(1)} <span className="text-sm">万</span></div>
                 <div className="text-[10px] text-slate-500 mt-1">含双边公积金累积</div>
              </div>
           </div>

           {/* 4. 上车进度条 (买房) */}
           <div className="bg-white/5 p-6 rounded-xl border border-white/5 mb-8">
              <div className="flex justify-between items-center mb-4">
                 <div className="text-sm font-bold flex items-center gap-2"><Home size={16}/> {CITY_META[facts.city].label}上车进度 (首付{report.downPaymentReq.toFixed(0)}w)</div>
                 <div className="text-xs text-slate-400">{facts.targetHouseSize}㎡ x {CITY_META[facts.city].price}</div>
              </div>
              
              <div className="relative w-full h-8 bg-slate-800 rounded-full overflow-hidden mb-2 flex">
                 {/* 父母支持 */}
                 <div className="h-full bg-blue-600 flex items-center justify-center text-[10px] font-bold shadow-lg" style={{width: `${Math.min(100, facts.familySupport/report.downPaymentReq*100)}%`}}>
                   {facts.familySupport > 0 && `父母 ${facts.familySupport}w`}
                 </div>
                 {/* 缺口 */}
                 <div className="h-full bg-slate-700 flex-1 relative">
                   <div className="absolute inset-0 flex items-center justify-center text-[10px] text-slate-500">
                     缺口 {report.downPaymentGap.toFixed(0)}w
                   </div>
                 </div>
              </div>
              
              <div className="flex items-start gap-3 mt-4 bg-black/20 p-3 rounded-lg">
                 <Clock className="text-slate-500 shrink-0 mt-1" size={16}/>
                 <div className="text-xs text-slate-300 leading-relaxed">
                    按当前结余能力，填补首付缺口需要 <span className="text-white font-bold text-lg mx-1">{report.yearsToDownPayment > 50 ? "50+" : report.yearsToDownPayment.toFixed(1)}</span> 年。
                    {report.yearsToDownPayment > 10 ? " (警告：纯靠工资上车难度极大，建议考虑户口价值或回二线发展)" : " (上车在望，加油！)"}
                 </div>
              </div>
           </div>

           {/* 5. 图表区域 */}
           <div className="grid grid-cols-2 gap-4 h-48">
              <div className="bg-white/5 rounded-xl p-2 border border-white/5">
                 <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={report.radarData}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false}/>
                      <Radar name="Offer" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} />
                    </RadarChart>
                 </ResponsiveContainer>
              </div>
              <div className="bg-white/5 rounded-xl p-4 border border-white/5 flex flex-col justify-center">
                 <div className="text-xs font-bold text-slate-400 uppercase mb-4">后路推演 (3年后)</div>
                 <div className="space-y-4">
                    <div>
                       <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-400">简历含金量</span>
                          <span className={facts.companyType==='internet'?'text-green-400':'text-slate-200'}>{facts.companyType==='internet'?'High':'Med'}</span>
                       </div>
                       <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-green-500 h-full" style={{width: facts.companyType==='internet'?'90%':'60%'}}></div>
                       </div>
                    </div>
                    <div>
                       <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-400">技能通用性</span>
                          <span className="text-blue-400">{(SKILL_TYPES.find(s=>s.id===facts.skillType).transfer * 100).toFixed(0)}%</span>
                       </div>
                       <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-blue-500 h-full" style={{width: `${SKILL_TYPES.find(s=>s.id===facts.skillType).transfer * 100}%`}}></div>
                       </div>
                    </div>
                 </div>
              </div>
           </div>

        </div>
      </div>
    </div>
  );
};

export default OfferLensUltimate;
