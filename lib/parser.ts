// 账单解析器 - 服务端版本

export interface ParsedTransaction {
  date: string; // YYYY-MM-DD
  amount: number;
  isIncome: boolean;
  description: string;
  category: string;
  platform: string;
}

const CATEGORY_RULES = [
  { name: '餐饮', keys: ['餐饮', '美食', '外卖', '餐厅', '饭店', '快餐', '饮品', '咖啡', '茶饮', '奶茶', '美团', '饿了么', '麦当劳', '肯德基', '星巴克', '食堂', '食材', '采购', '买菜'] },
  { name: '交通', keys: ['交通', '打车', '地铁', '公交', '出租车', '滴滴', '高铁', '火车', '飞机', '航空', '机票', '加油', '油费', '停车', '高速', '过路费', '配送'] },
  { name: '购物', keys: ['购物', '商城', '超市', '便利店', '淘宝', '天猫', '京东', '拼多多', '唯品会', '服装', '鞋帽', '化妆品'] },
  { name: '生活', keys: ['生活', '日用', '水电', '电费', '水费', '燃气', '物业', '房租', '网费', '通讯', '话费', '宽带', '租金'] },
  { name: '娱乐', keys: ['娱乐', '电影', '游戏', '视频', '会员', '音乐', 'KTV', '景点', '旅游', '酒店'] },
  { name: '医疗', keys: ['医疗', '医院', '药店', '药品', '体检', '门诊'] },
  { name: '教育', keys: ['教育', '培训', '学费', '书籍', '图书', '课程'] },
  { name: '人工', keys: ['工资', '薪水', '社保', '员工', '兼职', '人工', '劳务'] },
  { name: '转账', keys: ['转账', '红包', '提现', '充值', '还款', '信用卡', '押金'] },
  { name: '收入', keys: ['收入', '营业额', '订单', '堂食', '外卖订单'] },
];

function classify(text: string, isIncome: boolean): string {
  if (isIncome) return '收入';
  const t = String(text || '');
  for (const rule of CATEGORY_RULES) {
    if (rule.keys.some(k => t.includes(k))) return rule.name;
  }
  return '其他';
}

function parseDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value).trim();
  const patterns = [
    /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/,
    /^(\d{4})年(\d{1,2})月(\d{1,2})日/,
    /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/,
  ];
  for (const p of patterns) {
    const m = str.match(p);
    if (m) {
      let y, mo, d;
      if (m[1].length === 4) { y = +m[1]; mo = +m[2]; d = +m[3]; }
      else { y = +m[3]; mo = +m[1]; d = +m[2]; }
      if (mo < 1 || mo > 12 || d < 1 || d > 31) continue;
      return new Date(y, mo - 1, d);
    }
  }
  return null;
}

function findCol(headers: string[], candidates: string[]): number {
  for (const c of candidates) {
    const idx = headers.findIndex(h => h.includes(c));
    if (idx >= 0) return idx;
  }
  return -1;
}

export function parseBill(rows: any[][], fileName: string): { platform: string; month: string; transactions: ParsedTransaction[] } {
  if (!rows || rows.length < 2) return { platform: 'unknown', month: '', transactions: [] };

  // 识别平台
  let platform = 'unknown';
  const allText = rows.slice(0, 20).map(r => (r || []).map(c => String(c || '')).join('|')).join('\n');
  if (/微信支付/.test(allText) || /微信昵称/.test(allText)) platform = 'wechat';
  else if (/支付宝/.test(allText)) platform = 'alipay';
  else if (/美团/.test(allText)) platform = 'meituan';
  else if (/饿了么/.test(allText)) platform = 'eleme';

  // 找表头行
  let headerIdx = -1;
  for (let i = 0; i < Math.min(30, rows.length); i++) {
    const joined = (rows[i] || []).map(c => String(c || '').trim()).join('|');
    const hasDate = /(时间|日期|交易时间|消费时间)/.test(joined);
    const hasAmount = /金额/.test(joined) || /收.?支/.test(joined);
    if (hasDate && hasAmount) { headerIdx = i; break; }
  }
  if (headerIdx === -1) {
    // 降级
    for (let i = 0; i < Math.min(30, rows.length); i++) {
      const joined = (rows[i] || []).map(c => String(c || '').trim()).join('|');
      if (/(交易时间|消费时间|支付时间)/.test(joined) && /金额/.test(joined)) { headerIdx = i; break; }
    }
  }
  if (headerIdx === -1) return { platform, month: '', transactions: [] };

  const headers = (rows[headerIdx] || []).map(c => String(c || '').trim());
  const col = {
    date: findCol(headers, ['交易时间', '消费时间', '支付时间', '时间', '日期']),
    amount: findCol(headers, ['金额(元)', '金额（元）', '金额', '收/支金额', '收／支金额']),
    type: findCol(headers, ['收/支', '收／支', '收支', '类型']),
    desc: findCol(headers, ['商品', '商品说明', '描述', '备注', '说明']),
    counterparty: findCol(headers, ['交易对方', '对方', '付款方', '收款方']),
  };

  const transactions: ParsedTransaction[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.every(c => !c)) continue;
    const date = parseDate(col.date >= 0 ? row[col.date] : '');
    if (!date) continue;
    const amountStr = String(row[col.amount] || '').replace(/[¥￥,\s`]/g, '');
    const amount = parseFloat(amountStr);
    if (!isFinite(amount) || amount === 0) continue;

    let isIncome = false;
    if (col.type >= 0 && row[col.type]) {
      isIncome = /收入|收|入账|退款|贷/.test(String(row[col.type]));
    } else {
      isIncome = amount > 0;
    }
    const amountAbs = Math.abs(amount);
    const desc = [
      col.desc >= 0 ? String(row[col.desc] || '').trim() : '',
      col.counterparty >= 0 ? String(row[col.counterparty] || '').trim() : '',
    ].filter(Boolean).join(' - ') || (isIncome ? '收入' : '支出');

    transactions.push({
      date: date.toISOString().slice(0, 10),
      amount: amountAbs,
      isIncome,
      description: desc,
      category: classify(desc, isIncome),
      platform,
    });
  }

  const month = transactions[0]?.date.slice(0, 7) || '';
  return { platform, month, transactions };
}
