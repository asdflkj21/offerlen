import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  BrainCircuit, Calculator, TrendingUp, Wallet, Clock, 
  MapPin, Building2, AlertTriangle, CheckCircle2, 
  ArrowRight, RotateCcw, Search, Home, Plus, X,
  Zap, Shield, Users, Lock, Landmark, Trophy,
  PiggyBank, Key, Target, Gauge, HeartPulse, MoreHorizontal,
  Briefcase, Scale, Swords, Sparkles, Bot, RefreshCw, Settings,
  Table, List, Type, PieChart as PieIcon, BarChart3
} from 'lucide-react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, Cell, YAxis, ReferenceLine, LabelList, 
  LineChart, Line, PieChart, Pie, Legend
} from 'recharts';

// ==========================================
// 0. 内置工具组件 (Utils)
// ==========================================

// 简易 Markdown 渲染器
const SimpleMarkdown = ({ content }) => {
  if (!content) return null;
  const lines = content.split('\n');
  const renderedLines = [];
  let inTable = false;
  let tableHeader = [];
  let tableRows = [];

  const processText = (text) => {
    const boldRegex = /\*\*(.*?)\*\*/g;
    const parts = text.split(boldRegex);
    return parts.map((part, i) => i % 2 === 1 ? <strong key={`bold-${i}`} className="text-indigo-300 font-bold">{part}</strong> : part);
  };

  const renderTable = (keyIndex) => {
    if (tableHeader.length === 0) return null;
    return (
      <div key={`table-${keyIndex}`} className="my-4 overflow-x-auto border border-slate-600 rounded-lg">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-700/50 text-indigo-200 uppercase font-bold">
            <tr>{tableHeader.map((h, i) => <th key={`th-${i}`} className="px-4 py-3 border-b border-slate-600">{processText(h.trim())}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-700">
            {tableRows.map((row, i) => (
              <tr key={`tr-${i}`} className="hover:bg-slate-700/30 transition-colors">
                {row.map((c, j) => <td key={`td-${i}-${j}`} className="px-4 py-2 border-r border-slate-700/50 last:border-0">{processText(c.trim())}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('|')) {
      if (!inTable) { inTable = true; tableHeader = []; tableRows = []; }
      const cols = trimmed.split('|').filter(c => c.trim() !== '');
      if (trimmed.includes('---')) { } else if (tableHeader.length === 0) { tableHeader = cols; } else { tableRows.push(cols); }
      return;
    } else if (inTable) { inTable = false; renderedLines.push(renderTable(index)); tableHeader = []; tableRows = []; }

    if (trimmed.startsWith('### ')) { renderedLines.push(<h3 key={`h3-${index}`} className="text-lg font-bold text-indigo-300 mt-4 mb-2 flex items-center gap-2"><Sparkles size={16}/> {processText(trimmed.slice(4))}</h3>); } 
    else if (trimmed.startsWith('## ')) { renderedLines.push(<h2 key={`h2-${index}`} className="text-xl font-bold text-white mt-6 mb-3 border-b border-white/10 pb-1">{processText(trimmed.slice(3))}</h2>); } 
    else if (trimmed.startsWith('- ')) { renderedLines.push(<li key={`li-${index}`} className="ml-4 list-disc text-slate-300 mb-1 pl-1">{processText(trimmed.slice(2))}</li>); } 
    else if (trimmed.match(/^\d+\. /)) { renderedLines.push(<div key={`ol-${index}`} className="ml-1 mb-2 font-bold text-indigo-200">{processText(trimmed)}</div>); }
    else if (trimmed.length > 0) { renderedLines.push(<p key={`p-${index}`} className="mb-2 text-slate-300 leading-relaxed">{processText(trimmed)}</p>); }
  });
  if (inTable) renderedLines.push(renderTable('last'));
  return <div>{renderedLines}</div>;
};

// ==========================================
// 1. 静态数据库 (Data & Config)
// ==========================================

const CITY_META = {
  'bj': { label: '北京', price: 65000, hukouVal: 80, costIndex: 1.0, strict: true, desc: '首付压力极大，户口价值千金' },
  'sh': { label: '上海', price: 62000, hukouVal: 70, costIndex: 1.0, strict: true, desc: '积分落户，精致但昂贵' },
  'sz': { label: '深圳', price: 55000, hukouVal: 40, costIndex: 0.95, strict: false, desc: '搞钱圣地，房产均价极高' },
  'hz': { label: '杭州', price: 35000, hukouVal: 30, costIndex: 0.85, strict: false, desc: '新一线天花板，互联网卷' },
  'cd': { label: '成都', price: 18000, hukouVal: 10, costIndex: 0.6, strict: false, desc: '生活安逸，性价比高' },
  'wh': { label: '武汉', price: 17000, hukouVal: 10, costIndex: 0.6, strict: false, desc: '九省通衢，教育资源好' },
  'other': { label: '其他二线', price: 12000, hukouVal: 5, costIndex: 0.5, strict: false, desc: '降维打击，生活轻松' },
};

const SKILL_TYPES = [
  { id: 'universal_hard', label: '通用硬技能 (代码/财务/法务)', transfer: 0.9, risk: 0.1, desc: '硬通货，跳槽随意' },
  { id: 'universal_soft', label: '通用软技能 (销售/运营/PM)', transfer: 0.7, risk: 0.3, desc: '依赖平台光环' },
  { id: 'niche_tech', label: '专用技术 (特定设备/专有语言)', transfer: 0.4, risk: 0.7, desc: '离职即失业风险' },
  { id: 'soe_resource', label: '体制内运作 (公文/协调)', transfer: 0.2, risk: 0.9, desc: '体系内无敌，出圈为零' },
];

const HOUSING_FUND_BASES = [
  { id: 'full', label: '按实际月薪全额交', factor: 1.0 },
  { id: 'min', label: '按城市最低基数交', factor: 0.3 }, 
  { id: 'cap', label: '按城市封顶基数交', factor: 1.0, isCap: true },
];

const STOCK_TYPES = [
  { id: 'none', label: '无股票/期权', factor: 0 },
  { id: 'listed', label: '已上市 (流动性高)', factor: 0.9 }, 
  { id: 'unicorn', label: '独角兽 (有回购/上市预期)', factor: 0.5 }, 
  { id: 'startup', label: '早期创业 (画饼)', factor: 0.1 }, 
];

const BIZ_STATUS = [
  { id: 'core_growth', label: '核心-爆发期', stability: 1.1, growth: 1.2, desc: '晋升快，钱多，稍累' },
  { id: 'core_stable', label: '核心-成熟期', stability: 1.2, growth: 1.0, desc: '养老，很难晋升' },
  { id: 'edge_new', label: '边缘-新业务', stability: 0.7, growth: 1.1, desc: '试错性质，裁员高危' },
  { id: 'edge_old', label: '边缘-维护期', stability: 0.8, growth: 0.6, desc: '也就是混口饭吃' },
];

// [FIXED] 毒药测试逻辑修正：全部改为“二选一”的正面选择题
// 正分 = 看重/偏好 (Gain)
// 负分 = 厌恶/敏感 (Pain)
const POISON_QUESTIONS = [
  {
    id: 1, title: "通勤 vs 居住", desc: "如果必须二选一，你选择哪种生活？",
    options: [
      { label: "住豪宅，忍受长通勤", desc: "为了生活品质，我可以忍受每天往返3小时。", delta: { commute: 2, env: 8 } }, 
      // 选这个：对通勤容忍度尚可(正分代表不厌恶/能忍)，极度看重居住环境(+8)
      { label: "住蜗居，必须短通勤", desc: "为了多睡会儿，我宁愿住老破小。", delta: { commute: -8, env: -2 } }
      // 选这个：极度厌恶长通勤(-8代表通勤是痛点)，对环境容忍度高(负分代表不在意)
    ]
  },
  {
    id: 2, title: "搞钱 vs 养生", desc: "毕业前三年，你倾向于哪种策略？",
    options: [
      { label: "拿命换钱 (996)", desc: "年轻就该搞钱，身体以后再调理。", delta: { wlb: 3, money: 8 } },
      // 选这个：对加班容忍度高(正分)，极度看重钱(+8)
      { label: "穷且开心 (965)", desc: "绝不加班，哪怕工资刚够温饱。", delta: { wlb: -8, money: -2 } }
      // 选这个：极度厌恶加班(-8)，对钱不敏感(负分)
    ]
  },
  {
    id: 3, title: "买房执念", desc: "面对高房价，你的真实想法是？",
    options: [
      { label: "必须上车", desc: "没有自己的房子就没有安全感，掏空钱包也要买。", delta: { house: 8, stability: 3 } },
      { label: "租房挺好", desc: "拒绝房奴生活，大不了以后回老家。", delta: { house: -8, stability: -2 } }
    ]
  },
  {
    id: 4, title: "职场氛围", desc: "如果一定要选一个环境？",
    options: [
      { label: "冷漠的高效机器", desc: "大家互不认识，只谈工作，效率极高。", delta: { culture: 2, efficiency: 8 } },
      { label: "温情的人情江湖", desc: "像家一样温暖，但经常需要应酬维系关系。", delta: { culture: -8, efficiency: -5 } }
    ]
  },
  {
    id: 5, title: "发展路径", desc: "你更希望未来三年变成什么样？",
    options: [
      { label: "稳定的大螺丝钉", desc: "不用担心失业，虽然技能可能停滞。", delta: { growth: -5, stability: 8 } },
      // 选这个：不在意成长(负分)，极度看重稳定(+8)
      { label: "危险的弄潮儿", desc: "处于行业前沿，虽然公司随时可能挂。", delta: { growth: 8, stability: -5 } }
      // 选这个：极度看重成长(+8)，不在意稳定/甚至偏好风险(负分)
    ]
  },
  {
    id: 6, title: "工作内容", desc: "为了高薪，你能忍受哪种折磨？",
    options: [
      { label: "极度枯燥", desc: "机械重复毫无意义，但钱给够。", delta: { meaning: -5, money: 5 } },
      { label: "随时待命", desc: "时刻紧绷没有下班，但钱给够。", delta: { stress: 5, money: 5, wlb: 2 } }
    ]
  },
  {
    id: 7, title: "留京/留沪抉择", desc: "为了户口，你愿意牺牲什么？",
    options: [
      { label: "牺牲当下收入", desc: "前五年穷一点没关系，只要能落户。", delta: { hukou: 8, money: -3 } },
      { label: "去你的户口", desc: "我只要高薪，户口只有孩子上学才有用。", delta: { hukou: -8, money: 5 } }
    ]
  }
];

const DEFAULT_OFFER = {
  id: 1,
  name: 'Offer A',
  baseSalary: 15000, months: 14, fundRatio: 12, fundBaseType: 'full',
  hasCanteen: true, mealSubsidy: 500,
  year1Discount: 100, year2Discount: 100, 
  stockVal: 0, stockType: 'none',
  providesHousing: false, rentCost: 0, marketRent: 3500,
  city: 'bj', hasHukou: false, familySupport: 50, targetHouseSize: 80,
  workStart: 9.5, workEnd: 20.0, breakTime: 1.5, workDays: 5, commuteOneWay: 50,
  companyType: 'internet', skillType: 'universal_hard', 
  bizStatus: 'core_growth', performance: 'normal',
};

// ==========================================
// 2. 核心分析逻辑 (Business Logic)
// ==========================================

const calculateRawStats = (facts, meta) => {
  // 1. 收入计算
  let fundBase = facts.baseSalary;
  if (facts.fundBaseType === 'min') fundBase = 2500;
  if (facts.fundBaseType === 'cap') fundBase = 32000;
  if (facts.baseSalary < fundBase) fundBase = facts.baseSalary;

  const monthlyFundUser = fundBase * (facts.fundRatio / 100);
  const monthlyFundComp = monthlyFundUser; 
  const monthlyFundTotal = monthlyFundUser + monthlyFundComp;
  const annualFundTotal = monthlyFundTotal * 12;
  
  const monthlySocial = fundBase * 0.105; 
  const taxBase = Math.max(0, facts.baseSalary - 5000 - monthlySocial - monthlyFundUser);
  
  let taxRate = 0.03;
  if (taxBase > 3000) taxRate = 0.1;
  if (taxBase > 12000) taxRate = 0.2;
  if (taxBase > 25000) taxRate = 0.25;
  const monthlyTax = taxBase * taxRate;

  const monthlyNet = facts.baseSalary - monthlySocial - monthlyFundUser - monthlyTax + facts.mealSubsidy;
  const realRent = facts.providesHousing ? 0 : facts.marketRent;
  const monthlyDisposable = monthlyNet - realRent;

  // 股票
  const stockFactor = STOCK_TYPES.find(s => s.id === facts.stockType)?.factor || 0;
  const annualStockReal = facts.stockVal * 10000 * stockFactor;

  // 年包与结余 (标准稳态)
  const canteenVal = facts.hasCanteen ? 800 * 12 : 0;
  const annualTotalVal = (facts.baseSalary * facts.months) + annualFundTotal + canteenVal + (facts.mealSubsidy * 12) + annualStockReal;
  
  const annualBonusNet = (facts.baseSalary * (facts.months - 12)) * 0.9;
  const annualLivingCost = 3000 * 12; 
  
  // 标准年结余 (稳态)
  const annualSavingsStandard = (monthlyDisposable * 12) + annualBonusNet - annualLivingCost + annualFundTotal + annualStockReal;

  // 前三年真实结余计算 (曲线分析)
  const savingsY1 = Math.max(0, (annualSavingsStandard * (facts.year1Discount / 100)));
  const savingsY2 = Math.max(0, (annualSavingsStandard * (facts.year2Discount / 100)));
  const savingsY3 = Math.max(0, annualSavingsStandard);
  const cumulative3YearSavings = savingsY1 + savingsY2 + savingsY3;

  // 时间投入
  const dailyWork = facts.workEnd - facts.workStart - facts.breakTime;
  const dailyCommuteHours = facts.commuteOneWay * 2 / 60;
  const weeklyTotalInvest = (dailyWork + dailyCommuteHours) * facts.workDays;
  const annualTotalHours = weeklyTotalInvest * 50;
  const realHourly = annualTotalVal / Math.max(1, annualTotalHours);

  // 买房压力
  const houseTotalPrice = meta.price * facts.targetHouseSize / 10000;
  const downPaymentReq = houseTotalPrice * 0.35;
  const downPaymentGap = Math.max(0, downPaymentReq - facts.familySupport);
  const yearsToDownPayment = annualSavingsStandard > 0 ? (downPaymentGap / (annualSavingsStandard / 10000)) : 999;
  const pppValue = monthlyDisposable / meta.costIndex;

  // [FIXED] 预先计算饼图占比，修复 0% 问题
  const rawComposition = [
    { name: '月薪积攒', value: Math.max(0, (monthlyDisposable * 12) - annualLivingCost), color: '#3b82f6' },
    { name: '公积金', value: annualFundTotal, color: '#10b981' },
    { name: '年终奖', value: annualBonusNet, color: '#f59e0b' },
    { name: '股票变现', value: annualStockReal, color: '#8b5cf6' },
  ].filter(i => i.value > 0);

  const totalCompositionValue = rawComposition.reduce((acc, curr) => acc + curr.value, 0);
  
  const annualComposition = rawComposition.map(item => ({
    ...item,
    rate: totalCompositionValue > 0 ? (item.value / totalCompositionValue) * 100 : 0
  }));

  // 构建详细图表数据
  const chartData = {
    monthlyFlow: [
      { name: '税前', val: facts.baseSalary, type: 'pos', color: '#94a3b8', desc: '税前月薪' },
      { name: '五险一金', val: -(monthlySocial + monthlyFundUser), type: 'neg', color: '#f43f5e', desc: `个人扣除: 社保${monthlySocial.toFixed(0)} + 公积金${monthlyFundUser.toFixed(0)}` },
      { name: '个税', val: -monthlyTax, type: 'neg', color: '#f43f5e', desc: '个人所得税 (估)' },
      { name: '餐补', val: facts.mealSubsidy, type: 'pos', color: '#10b981', desc: '饭补/车补' },
      { name: '到手', val: monthlyNet, type: 'res', color: '#3b82f6', desc: '银行卡实际入账' },
      { name: '房租', val: -realRent, type: 'neg', color: '#f59e0b', desc: '房租成本' },
      { name: '可支配', val: monthlyDisposable, type: 'final', color: '#10b981', desc: '扣除房租后' }
    ],
    annualComposition,
    details: {
      monthlyFundComp, monthlyFundUser, monthlySocial, monthlyTax
    }
  };

  return {
    monthlyNet, monthlyDisposable, annualTotalVal, 
    annualSavings: annualSavingsStandard, 
    savingsCurve: { y1: savingsY1, y2: savingsY2, y3: savingsY3, cum3: cumulative3YearSavings },
    weeklyTotalInvest, realHourly, yearsToDownPayment, pppValue,
    houseTotalPrice, downPaymentReq, downPaymentGap,
    annualStockReal,
    chartData 
  };
};

// ==========================================
// 3. API Call Logic
// ==========================================

async function callOpenAIAPI(apiKey, profile, offers, analysis) {
  const url = "https://openrouter.ai/api/v1/chat/completions";
  
  // [FIXED] 明确告诉 AI 数值的含义，避免 AI 困惑
  const systemPrompt = `你是一位资深且毒舌的职业规划师。核心任务：对比多个 Offer，生成 Markdown 格式分析报告。
  
  【输入数据】
  1. 用户厌恶画像 (Profile)：包含 commute(通勤), wlb(工作生活平衡), money(钱), stability(稳定) 等维度的厌恶/偏好分值。负分表示厌恶，正分表示偏好。
  2. Offer 列表: 包含薪资、城市、业务状态(bizStatus)、期权(stock)等细节。
  3. 量化分析 (Stats): 包含年结余、时薪、买房年限等算好的数据

  【重要：用户画像数值解读】
  用户的偏好是通过“毒药测试”生成的，数值含义如下：
  1. **避坑型维度 (Commute, WLB, Stress)**：
     - **负分** (e.g. -8)：代表用户**极度厌恶**该维度的负面情况（如极度讨厌加班、讨厌长通勤）。这是用户的**雷区**。
     - **正分** (e.g. +5)：代表用户**可以忍受**该维度的负面情况（如为了钱可以接受加班）。
  2. **获益型维度 (Money, Hukou, Stability, Growth)**：
     - **正分** (e.g. +8)：代表用户**极度看重**该维度的收益（如必须有户口、必须高薪）。这是用户的**刚需**。
     - **负分** (e.g. -5)：代表用户**不在意**该维度，或者为了其他目标可以牺牲该维度。

  【分析要求】
  1. **直击痛点**：首先检查 Offer 是否踩了用户的“厌恶红线”（比如用户极度厌恶加班，但 Offer 是大小周）。
  2. **去伪存真**：不要只看总包数字。分析“期权画饼”、“试用期打折”、“边缘业务裁员风险”对实际收益的影响。
  3. **维度对比**：不要用简单的“好/坏”。要说“Offer A 适合搞钱但要卖命，Offer B 适合养老但要忍受贫穷”。
  4. **最终建议**：给出明确的排序建议，并说明理由。
  5. **风格**：专业、客观、但可以说大实话（比如“虽然钱多，但这部门离裁员只差一个季度”）。

  【输出要求】
  1. **必须包含 Markdown 表格**：对比各 Offer 的核心优劣（如：总包、时薪、风险、3年到手）。
  2. **关注前期回血**：重点分析“3年累计结余”。有些央企虽然稳，但前两年到手太少，对于急需用钱（如买房）的人是硬伤，请指出。
  3. **毒舌点评**：不要说废话，直接点破“画饼”和“无效内卷”。
  
  格式示例：
  ### ⚔️ 核心数据对比
  | 维度 | Offer A | Offer B |
  | --- | --- | --- |
  | 3年累计到手 | 85w | 60w (前两年低薪) |
  | ... | ... | ... |
  
  ### 💡 深度锐评
  ...`;

  const userPrompt = `用户画像: ${JSON.stringify(profile)}\nOffer 数据: ${JSON.stringify(offers)}\n量化统计: ${JSON.stringify(analysis)}\n请开始分析。`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "google/gemini-3-pro-preview",
        messages: [{ role: "system", content: systemPrompt }, { role: "user", content: userPrompt }],
        temperature: 0.5
      })
    });
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error?.message || 'API Error');
    }
    const data = await response.json();
    return data.choices?.[0]?.message?.content || "AI 思考超时。";
  } catch (error) {
    console.error(error);
    return `AI 服务不可用: ${error.message}`;
  }
}

// ==========================================
// 4. 主组件 (Main Component)
// ==========================================

const OfferLensUltimate = () => {
  const [stage, setStage] = useState('test'); 
  const [qIndex, setQIndex] = useState(0);
  const [profile, setProfile] = useState({
    commute: 0, env: 0, wlb: 0, money: 0, house: 0, stability: 0, culture: 0, efficiency: 0,
    growth: 0, meaning: 0, stress: 0, hukou: 0
  });
  const [offers, setOffers] = useState([{ ...DEFAULT_OFFER, id: 1 }]);
  const [activeId, setActiveId] = useState(1);
  const [aiReport, setAiReport] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [userApiKey, setUserApiKey] = useState(""); 
  const reportRef = useRef(null);

  const handlePoison = (delta) => {
    const newProfile = { ...profile };
    Object.keys(delta).forEach(k => newProfile[k] = (newProfile[k] || 0) + delta[k]);
    setProfile(newProfile);
    if (qIndex < POISON_QUESTIONS.length - 1) setQIndex(qIndex + 1);
    else setStage('profile');
  };

  const updateOffer = (key, val) => {
    setOffers(prev => prev.map(o => o.id === activeId ? { ...o, [key]: val } : o));
    setAiReport(""); 
  };

  const addOffer = () => {
    const newId = Math.max(...offers.map(o => o.id)) + 1;
    setOffers([...offers, { ...DEFAULT_OFFER, id: newId, name: `Offer ${String.fromCharCode(64 + offers.length + 1)}` }]);
    setActiveId(newId);
    setAiReport("");
  };

  const removeOffer = (e, id) => {
    e.stopPropagation();
    if (offers.length === 1) return; 
    const newOffers = offers.filter(o => o.id !== id);
    setOffers(newOffers);
    if (activeId === id) setActiveId(newOffers[0].id);
    setAiReport("");
  };

  const analysisResult = useMemo(() => {
    const rawDataMap = offers.map(offer => {
      const meta = CITY_META[offer.city];
      const stats = calculateRawStats(offer, meta);
      return { ...offer, stats, meta };
    });

    const maxSavings3Y = Math.max(...rawDataMap.map(o => o.stats.savingsCurve.cum3));
    const maxHourly = Math.max(...rawDataMap.map(o => o.stats.realHourly));

    const scoredOffers = rawDataMap.map(item => {
      const { stats, meta } = item;
      const skillInfo = SKILL_TYPES.find(s => s.id === item.skillType);
      const bizInfo = BIZ_STATUS.find(b => b.id === item.bizStatus);

      const savingsRatio = stats.savingsCurve.cum3 / (maxSavings3Y || 1);
      const scoreEcon = savingsRatio * 100;
      const scoreROI = (stats.realHourly / (maxHourly || 1)) * 100;
      const scoreChill = Math.max(0, 100 - (stats.weeklyTotalInvest - 35) * 4); 

      let scoreHouse = 0;
      if (stats.yearsToDownPayment <= 3) scoreHouse = 100;
      else if (stats.yearsToDownPayment > 20) scoreHouse = 0;
      else scoreHouse = 100 - (stats.yearsToDownPayment - 3) * 5;

      let stabilityBase = 50;
      if (item.companyType === 'soe') stabilityBase = 90;
      if (item.companyType === 'internet') stabilityBase = 60;
      if (item.companyType === 'startup') stabilityBase = 30;
      stabilityBase *= bizInfo.stability; 
      if (item.performance === 'strict') stabilityBase -= 15;
      if (item.year1Discount < 80) stabilityBase -= 5;
      const scoreStability = Math.min(100, Math.max(0, stabilityBase));

      let growthBase = skillInfo.transfer * 100;
      growthBase *= bizInfo.growth;
      const scoreGrowth = Math.min(100, Math.max(0, growthBase));

      let hukouBonus = 0;
      if (item.hasHukou && meta.strict) {
        const userDesireFactor = profile.hukou > 0 ? 1.5 : 0.2; 
        hukouBonus = meta.hukouVal * userDesireFactor;
      }

      let penalty = 0;
      const warnings = [];
      // [FIXED] 更新判断逻辑：避坑型维度负分代表“厌恶”，所以触发警告
      if (profile.commute < -4 && item.commuteOneWay > 50) { penalty += 15; warnings.push("触犯通勤底线"); }
      if (profile.wlb < -4 && stats.weeklyTotalInvest > 55) { penalty += 20; warnings.push("触犯工时底线"); }
      // 获益型维度正分代表“刚需”，所以缺失触发警告
      if (profile.hukou > 4 && !item.hasHukou && meta.strict) { penalty += 25; warnings.push("无户口(硬伤)"); }
      if (item.stockType === 'startup' && item.stockVal > 10) { warnings.push("期权画饼风险高"); }
      if (item.bizStatus.includes('edge')) { warnings.push("边缘业务裁员风险"); }
      if (item.year1Discount < 90) { warnings.push(`首年薪资仅${item.year1Discount}%`); }

      let wEcon = 0.3, wChill = 0.2, wGrowth = 0.2, wStability = 0.15, wHouse = 0.15;
      if (profile.money < -3) { wEcon += 0.1; wChill -= 0.05; wStability -= 0.05; }
      if (profile.stability > 3) { wStability += 0.15; wGrowth -= 0.05; wEcon -= 0.1; }

      const rawScore = (scoreEcon * wEcon) + (scoreChill * wChill) + (scoreGrowth * wGrowth) + (scoreStability * wStability) + (scoreHouse * wHouse);
      const finalScore = Math.max(0, Math.min(100, rawScore + hukouBonus - penalty));

      return {
        ...item,
        scores: { finalScore, scoreEcon, scoreChill, scoreGrowth, scoreStability, scoreHouse },
        warnings
      };
    });

    const sortedOffers = [...scoredOffers].sort((a, b) => b.scores.finalScore - a.scores.finalScore);
    const activeResult = scoredOffers.find(o => o.id === activeId);
    
    return { all: scoredOffers, sorted: sortedOffers, active: activeResult, maxSavings3Y, maxHourly };
  }, [offers, profile, activeId]);

  const handleAIAnalysis = async () => {
    if (!userApiKey) { alert("请输入您的 OpenAI API Key 以启用深度分析功能"); return; }
    setIsAnalyzing(true);
    const simplifiedOffers = analysisResult.sorted.map(o => ({
      name: o.name,
      city: CITY_META[o.city].label,
      netSavings3Y: (o.stats.savingsCurve.cum3/10000).toFixed(1) + "万",
      year1Ratio: o.year1Discount + "%",
      hourly: o.stats.realHourly.toFixed(0),
      hoursPerWeek: o.stats.weeklyTotalInvest.toFixed(1),
      bizStatus: BIZ_STATUS.find(b=>b.id===o.bizStatus).label,
      company: o.companyType,
      hukou: o.hasHukou ? "有" : "无",
      stockRisk: o.stockType,
      scores: o.scores
    }));
    const result = await callOpenAIAPI(userApiKey, profile, simplifiedOffers, {});
    setAiReport(result);
    setIsAnalyzing(false);
    setTimeout(() => { reportRef.current?.scrollIntoView({ behavior: 'smooth' }); }, 100);
  };

  // Render Views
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

  if (stage === 'profile') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl overflow-hidden p-8 text-center animate-in slide-in-from-bottom-8 duration-500">
          <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-full mx-auto flex items-center justify-center mb-6">
             <BrainCircuit size={40}/>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">画像构建完成</h2>
          <p className="text-sm text-slate-500 mb-8">系统已校准您的厌恶权重与风险偏好</p>
          <div className="flex flex-wrap justify-center gap-2 mb-6">
             {profile.commute < -3 && <span className="px-2 py-1 bg-rose-100 text-rose-700 rounded text-xs">厌恶通勤</span>}
             {profile.wlb < -3 && <span className="px-2 py-1 bg-rose-100 text-rose-700 rounded text-xs">拒绝加班</span>}
             {profile.hukou > 3 && <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">户口执念</span>}
             {profile.stability > 3 && <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs">追求稳定</span>}
          </div>
          <button onClick={() => setStage('input')} className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
            开始多维度 Offer 分析 <ArrowRight size={18}/>
          </button>
        </div>
      </div>
    );
  }

  const activeOffer = offers.find(o => o.id === activeId);
  if (!analysisResult || !analysisResult.active || !activeOffer) return <div className="p-10">Loading...</div>;

  const { active, sorted, maxSavings3Y, maxHourly } = analysisResult;
  const stats = active.stats;
  const chartData = stats.chartData;

  // 自定义 Tooltip for BarChart
  const CustomBarTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-800 border border-slate-700 p-3 rounded shadow-lg text-xs text-white">
          <p className="font-bold mb-1">{data.name}</p>
          <p className="text-emerald-400 text-lg font-mono">{Math.abs(data.val).toFixed(0)}</p>
          {data.desc && <p className="text-slate-400 mt-1">{data.desc}</p>}
        </div>
      );
    }
    return null;
  };

  // [FIXED] 自定义 Tooltip for PieChart: 使用手动计算的 rate 属性
  const CustomPieTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload; // 获取原始数据对象
      return (
        <div className="bg-slate-800 border border-slate-700 p-2 rounded shadow-lg text-xs text-white">
          <p>{data.name}: <span className="font-mono font-bold text-emerald-400">{data.value.toFixed(0)}</span></p>
          <p className="text-slate-400">占比: {data.rate.toFixed(1)}%</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="min-h-screen bg-slate-100 p-2 md:p-6 font-sans text-slate-800 flex justify-center">
      <div className="max-w-[1600px] w-full bg-white rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden flex flex-col lg:flex-row min-h-[900px]">
        
        {/* LEFT COLUMN */}
        <div className="lg:w-[40%] bg-slate-50 border-r border-slate-200 flex flex-col">
          {/* Header */}
          <div className="p-6 bg-white border-b border-slate-200 shadow-sm z-10">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                <Calculator className="text-blue-600"/> Offer 实验室
              </h2>
              <div className="flex gap-2">
                <button onClick={()=>{setStage('test'); setQIndex(0);}} className="text-xs bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-slate-300 transition">
                  <RotateCcw size={14}/> 重测画像
                </button>
                <button onClick={addOffer} className="text-xs bg-slate-900 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 hover:bg-slate-700 transition">
                  <Plus size={14}/> 新增对比
                </button>
              </div>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar">
              {offers.map(o => (
                <div key={o.id} onClick={() => setActiveId(o.id)}
                  className={`relative cursor-pointer shrink-0 px-4 py-2 rounded-lg text-sm font-bold border transition-all flex items-center gap-2 select-none
                  ${activeId === o.id ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'}`}>
                  {o.name}
                  <div onClick={(e)=>removeOffer(e, o.id)} className={`p-0.5 rounded-full hover:bg-white/20 ${offers.length===1?'hidden':''}`}>
                    <X size={12}/>
                  </div>
                  {analysisResult.sorted[0].id === o.id && <div className="absolute -top-2 -right-1 text-lg">👑</div>}
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
            {/* Inputs */}
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
               <label className="text-xs text-slate-500 block mb-1">Offer 别名</label>
               <input type="text" className="w-full font-bold border-b p-1 focus:border-blue-500 outline-none" 
                  value={activeOffer.name} onChange={e=>updateOffer('name', e.target.value)} placeholder="如: 字节跳动-后端"/>
            </section>

            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-blue-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><MapPin size={14}/> 坐标与扎根</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-xs text-slate-500 block mb-1">目标城市</label>
                  <select className="w-full p-2.5 bg-slate-50 rounded-lg font-bold text-sm border border-slate-200 outline-none"
                      value={activeOffer.city} onChange={e=>updateOffer('city', e.target.value)}>
                      {Object.entries(CITY_META).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
                  </select>
                  <div className="mt-2 text-[10px] text-slate-400 bg-slate-50 p-2 rounded">
                      {CITY_META[activeOffer.city]?.desc}
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                   <span className="text-sm font-bold text-slate-700">Offer 解决户口?</span>
                   <input type="checkbox" className="w-5 h-5 accent-blue-600" checked={activeOffer.hasHukou} onChange={e=>updateOffer('hasHukou', e.target.checked)}/>
                </div>
              </div>
            </section>

            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-green-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><Wallet size={14}/> 钱袋子 (稳态)</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div><label className="text-xs text-slate-500 block mb-1">税前月薪</label><input type="number" className="w-full font-bold border-b p-1" value={activeOffer.baseSalary} onChange={e=>updateOffer('baseSalary', Number(e.target.value))}/></div>
                <div><label className="text-xs text-slate-500 block mb-1">年底薪数</label><input type="number" className="w-full font-bold border-b p-1" value={activeOffer.months} onChange={e=>updateOffer('months', Number(e.target.value))}/></div>
              </div>
              <div className="bg-green-50/50 p-3 rounded-xl border border-green-100 space-y-3 mb-4">
                 <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-xs text-green-700 block mb-1">公积金 %</label>
                      <input type="number" className="w-full bg-white border rounded p-1 text-center text-sm font-bold" value={activeOffer.fundRatio} onChange={e=>updateOffer('fundRatio', Number(e.target.value))}/>
                    </div>
                    <div className="flex-[2]">
                      <label className="text-xs text-green-700 block mb-1">基数类型</label>
                      <select className="w-full bg-white border rounded p-1 text-xs" value={activeOffer.fundBaseType} onChange={e=>updateOffer('fundBaseType', e.target.value)}>
                        {HOUSING_FUND_BASES.map(b=><option key={b.id} value={b.id}>{b.label}</option>)}
                      </select>
                    </div>
                 </div>
              </div>
              <div className="border border-green-200 rounded-xl overflow-hidden mb-4">
                 <div className="bg-green-100 px-3 py-2 text-xs font-bold text-green-800 flex items-center justify-between">
                    <span>⏳ 前期薪资波动/试用期</span>
                    <span className="text-[10px] bg-white/50 px-1 rounded text-green-700">影响3年累计结余</span>
                 </div>
                 <div className="p-3 bg-white grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">第1年到手率 (%)</label>
                      <input type="number" className="w-full font-bold border-b p-1 text-center text-rose-500" placeholder="100" value={activeOffer.year1Discount} onChange={e=>updateOffer('year1Discount', Number(e.target.value))}/>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 block mb-1">第2年到手率 (%)</label>
                      <input type="number" className="w-full font-bold border-b p-1 text-center text-orange-500" placeholder="100" value={activeOffer.year2Discount} onChange={e=>updateOffer('year2Discount', Number(e.target.value))}/>
                    </div>
                 </div>
              </div>
              <div className="space-y-2">
                 <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-600">提供宿舍/公寓?</label>
                    <input type="checkbox" className="accent-blue-600" checked={activeOffer.providesHousing} onChange={e=>updateOffer('providesHousing', e.target.checked)}/>
                 </div>
                 <div className={activeOffer.providesHousing ? 'opacity-40' : ''}>
                    <label className="text-xs text-slate-400 block mb-1">当地同等房租 (元)</label>
                    <input type="number" disabled={activeOffer.providesHousing} className="w-full font-bold border-b text-red-500" value={activeOffer.marketRent} onChange={e=>updateOffer('marketRent', Number(e.target.value))}/>
                 </div>
              </div>
            </section>
            
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-rose-300 transition-colors">
              <h3 className="text-xs font-bold text-rose-500 uppercase mb-4 flex items-center gap-2"><Shield size={14}/> 业务与风险</h3>
              <div className="space-y-4">
                <div className="bg-rose-50 p-3 rounded-xl border border-rose-100">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs text-rose-700 font-bold">股票/期权 (万/年)</label>
                    <input type="number" className="w-16 bg-white border rounded px-1 text-center text-sm" value={activeOffer.stockVal} onChange={e=>updateOffer('stockVal', Number(e.target.value))}/>
                  </div>
                  <select className="w-full bg-white border border-rose-200 rounded p-1.5 text-xs text-slate-600" value={activeOffer.stockType} onChange={e=>updateOffer('stockType', e.target.value)}>
                    {STOCK_TYPES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
                  </select>
                </div>
                <div>
                   <label className="text-xs text-slate-500 block mb-1">所属业务线状态</label>
                   <select className="w-full p-2 bg-slate-50 rounded text-sm border border-slate-200" value={activeOffer.bizStatus} onChange={e=>updateOffer('bizStatus', e.target.value)}>
                     {BIZ_STATUS.map(s=><option key={s.id} value={s.id}>{s.label} - {s.desc}</option>)}
                   </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                   <div>
                      <label className="text-xs text-slate-500 block mb-1">绩效压力</label>
                      <select className="w-full p-2 bg-slate-50 rounded text-sm border border-slate-200" value={activeOffer.performance} onChange={e=>updateOffer('performance', e.target.value)}>
                        <option value="normal">正常</option>
                        <option value="strict">高压/末位淘汰</option>
                      </select>
                   </div>
                </div>
              </div>
            </section>

            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-orange-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><Clock size={14}/> 苦劳账</h3>
              <div className="flex items-center gap-2 text-sm mb-4">
                 <input type="number" step="0.5" className="w-12 border rounded text-center p-1" value={activeOffer.workStart} onChange={e=>updateOffer('workStart', Number(e.target.value))}/>
                 <span className="text-slate-300">~</span>
                 <input type="number" step="0.5" className="w-12 border rounded text-center p-1" value={activeOffer.workEnd} onChange={e=>updateOffer('workEnd', Number(e.target.value))}/>
                 <span className="text-xs text-slate-400 ml-auto">午休</span>
                 <input type="number" step="0.5" className="w-10 border rounded text-center p-1" value={activeOffer.breakTime} onChange={e=>updateOffer('breakTime', Number(e.target.value))}/>h
              </div>
              <div className="flex justify-between text-xs text-slate-500 mb-1"><span>单程通勤</span><span className="font-bold text-slate-800">{activeOffer.commuteOneWay} min</span></div>
              <input type="range" max="120" className="w-full h-1 bg-slate-200 rounded accent-slate-600" value={activeOffer.commuteOneWay} onChange={e=>updateOffer('commuteOneWay', Number(e.target.value))}/>
              <div className="flex justify-between text-xs text-slate-500 mt-2"><span>周工作天数</span><input type="number" max="7" className="w-8 border-b text-center font-bold" value={activeOffer.workDays} onChange={e=>updateOffer('workDays', Number(e.target.value))}/></div>
            </section>
            
            <section className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm group hover:border-purple-300 transition-colors">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><TrendingUp size={14}/> 赛道与后路</h3>
              <div className="grid grid-cols-1 gap-3">
                 <select className="w-full p-2 bg-slate-50 rounded text-sm border border-slate-200" value={activeOffer.companyType} onChange={e=>updateOffer('companyType', e.target.value)}>
                   <option value="internet">互联网大厂</option><option value="soe">国企/央企/事业单位</option><option value="startup">创业公司</option>
                 </select>
                 <select className="w-full p-2 bg-slate-50 rounded text-sm border border-slate-200" value={activeOffer.skillType} onChange={e=>updateOffer('skillType', e.target.value)}>
                   {SKILL_TYPES.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}
                 </select>
              </div>
            </section>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:w-[60%] bg-slate-900 text-white p-8 flex flex-col relative overflow-y-auto custom-scrollbar">
           
           {/* Top: Leaderboard */}
           <div className="mb-6">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><Trophy size={14}/> 实时排行榜 (Risk Adjusted)</h3>
              <div className="space-y-2">
                {analysisResult.sorted.map((item, idx) => (
                  <div key={item.id} className={`flex items-center justify-between p-3 rounded-xl border transition-all ${item.id === activeId ? 'bg-white/10 border-blue-500/50 scale-[1.02]' : 'bg-transparent border-white/5 opacity-60'}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold ${idx===0 ? 'bg-yellow-500 text-black' : 'bg-slate-700 text-slate-400'}`}>
                        {idx+1}
                      </div>
                      <span className="font-bold text-sm">{item.name}</span>
                      {idx===0 && <span className="text-[10px] bg-yellow-500/20 text-yellow-500 px-1.5 py-0.5 rounded">Winner</span>}
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                         <div className="text-xs text-slate-400 flex items-center gap-1 justify-end">
                            3年累计结余 <span className="text-emerald-400 font-bold">{ (item.stats.savingsCurve.cum3/10000).toFixed(0) }w</span>
                         </div>
                         {item.year1Discount < 100 && <div className="text-[10px] text-rose-400">首年{item.year1Discount}%薪资</div>}
                      </div>
                      <div className="flex flex-col items-end w-16">
                        <div className={`text-xl font-black font-mono ${item.scores.finalScore > 90 ? 'text-emerald-400' : item.scores.finalScore > 75 ? 'text-blue-400' : 'text-slate-400'}`}>
                          {item.scores.finalScore.toFixed(1)}
                        </div>
                        {item.warnings.length > 0 && <div className="text-[10px] text-rose-400">{item.warnings.length}个风险</div>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
           </div>

           {/* Charts */}
           <div className="grid grid-cols-2 gap-6 mb-8">
              {/* Chart 1: 月度缩水流向 */}
              <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                 <h4 className="text-xs font-bold text-slate-400 uppercase mb-4 flex items-center gap-2"><BarChart3 size={14}/> 月薪缩水指南 (稳态)</h4>
                 <div className="h-48"> 
                   <ResponsiveContainer width="100%" height="100%">
                     <BarChart data={chartData.monthlyFlow} margin={{top: 5, right: 5, bottom: 20, left: -20}}>
                       <XAxis 
                         dataKey="name" 
                         tick={{fill:'#94a3b8', fontSize: 10}} 
                         interval={0} 
                         angle={-30} 
                         textAnchor="end"
                         height={60}
                       />
                       <YAxis hide />
                       <Tooltip content={<CustomBarTooltip />} cursor={{fill: 'rgba(255,255,255,0.05)'}}/>
                       <ReferenceLine y={0} stroke="#475569" />
                       <Bar dataKey="val">
                         {chartData.monthlyFlow.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.color} radius={[4, 4, 0, 0]} />
                         ))}
                       </Bar>
                     </BarChart>
                   </ResponsiveContainer>
                 </div>
                 <div className="flex justify-between text-[10px] text-slate-500 mt-2 px-2">
                    <div>五险一金个人: {(chartData.details.monthlySocial + chartData.details.monthlyFundUser).toFixed(0)}</div>
                    <div>公积金公司缴纳: {chartData.details.monthlyFundComp.toFixed(0)} (不含在左图)</div>
                 </div>
              </div>

              {/* Chart 2: 年度结余构成 */}
              <div className="bg-white/5 p-4 rounded-xl border border-white/5 flex flex-col">
                 <h4 className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-2"><PieIcon size={14}/> 真实年结余构成</h4>
                 <div className="flex-1 flex items-center">
                   <div className="h-32 w-32 shrink-0">
                     <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={chartData.annualComposition} cx="50%" cy="50%" innerRadius={35} outerRadius={55} paddingAngle={5} dataKey="value">
                            {chartData.annualComposition.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} stroke="none"/>
                            ))}
                          </Pie>
                          <Tooltip content={<CustomPieTooltip />} />
                        </PieChart>
                     </ResponsiveContainer>
                   </div>
                   <div className="flex-1 ml-4 space-y-2">
                      {chartData.annualComposition.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-xs">
                           <div className="flex items-center gap-1.5">
                             <div className="w-2 h-2 rounded-full" style={{backgroundColor: item.color}}></div>
                             <span className="text-slate-300">{item.name}</span>
                           </div>
                           <span className="font-mono text-white">{(item.value/10000).toFixed(1)}w</span>
                        </div>
                      ))}
                      <div className="border-t border-white/10 pt-1 mt-1 flex justify-between text-xs font-bold">
                         <span className="text-indigo-400">合计</span>
                         <span className="text-emerald-400">{(stats.annualSavings/10000).toFixed(1)}w</span>
                      </div>
                   </div>
                 </div>
              </div>
           </div>

           {/* AI Section */}
           <div className="mb-6" ref={reportRef}>
             <div className="flex items-center gap-2 mb-2">
               <input 
                 type="password" 
                 placeholder="输入 OpenAI API Key 以启用深度分析" 
                 className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-300 focus:border-indigo-500 outline-none placeholder:text-slate-600"
                 value={userApiKey}
                 onChange={e => setUserApiKey(e.target.value)}
               />
             </div>
             {!aiReport && !isAnalyzing && (
               <button onClick={handleAIAnalysis} className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg group">
                 <Sparkles className="group-hover:rotate-12 transition-transform" /> 召唤 AI 职业顾问进行深度复盘
               </button>
             )}
             {isAnalyzing && <div className="w-full py-8 bg-white/5 rounded-xl border border-white/10 flex flex-col items-center justify-center text-slate-300 gap-3 animate-pulse"><Bot size={32} className="animate-bounce text-indigo-400"/><span className="text-sm">AI 正在深度对比数据...</span></div>}
             {aiReport && (
               <div className="bg-slate-800/50 border border-indigo-500/30 rounded-2xl p-6 relative">
                 <div className="absolute top-4 right-4 text-indigo-400 opacity-20"><Bot size={48}/></div>
                 <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-2">
                    <h3 className="font-bold text-indigo-400 flex items-center gap-2"><Sparkles size={16}/> 深度诊断报告</h3>
                    <button onClick={handleAIAnalysis} className="text-xs text-slate-500 hover:text-white flex items-center gap-1"><RefreshCw size={12}/> 重新生成</button>
                 </div>
                 <div className="text-slate-300 text-sm leading-relaxed"><SimpleMarkdown content={aiReport} /></div>
               </div>
             )}
           </div>

           {/* Radar & Analysis */}
           <div className="grid grid-cols-2 gap-4 h-56">
              <div className="bg-white/5 rounded-xl p-2 border border-white/5">
                 <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={[
                      { subject: '经济', A: active.scores.scoreEcon },
                      { subject: '轻松', A: active.scores.scoreChill },
                      { subject: '成长', A: active.scores.scoreGrowth },
                      { subject: '稳定', A: active.scores.scoreStability },
                      { subject: '上车', A: active.scores.scoreHouse },
                    ]}>
                      <PolarGrid stroke="#334155" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false}/>
                      <Radar name="Offer" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} itemStyle={{ color: '#e2e8f0' }}/>
                    </RadarChart>
                 </ResponsiveContainer>
              </div>
              <div className="bg-white/5 rounded-xl p-5 border border-white/5 flex flex-col justify-center">
                 <div className="text-xs font-bold text-slate-400 uppercase mb-4">系统简评</div>
                 <div className="space-y-2 text-sm text-slate-300 leading-relaxed overflow-y-auto max-h-[140px] custom-scrollbar pr-2">
                    {active.scores.finalScore > 85 ? <span className="text-emerald-400 font-bold">强烈推荐。</span> : active.scores.finalScore > 65 ? <span className="text-blue-400 font-bold">值得考虑。</span> : <span className="text-rose-400 font-bold">存在硬伤。</span>}
                    {active.bizStatus === 'core_growth' && " 处于核心爆发业务，成长性极佳。"}
                    {active.year1Discount < 90 && ` 前期薪资较低（首年${active.year1Discount}%），需做好${(3 - stats.yearsToDownPayment).toFixed(1)}年的现金流规划。`}
                    {active.stockType === 'startup' && active.stockVal > 0 && " 期权变现风险较高，经济分已去水。"}
                    {active.performance === 'strict' && " 强绩效压力可能导致工作幸福感下降。"}
                    {active.scores.scoreEcon > 90 && " 经济回报属于顶级水平。"}
                 </div>
              </div>
           </div>

        </div>
      </div>
    </div>
  );
};

export default OfferLensUltimate;
