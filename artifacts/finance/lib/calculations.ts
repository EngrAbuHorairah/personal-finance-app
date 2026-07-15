// EMI calculator
export interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayable: number;
}

export function calculateEMI(
  principal: number,
  annualRate: number,
  months: number,
): EmiResult {
  if (principal <= 0 || months <= 0) {
    return { emi: 0, totalInterest: 0, totalPayable: 0 };
  }
  const r = annualRate / 12 / 100;
  let emi: number;
  if (r === 0) {
    emi = principal / months;
  } else {
    emi =
      (principal * r * Math.pow(1 + r, months)) /
      (Math.pow(1 + r, months) - 1);
  }
  const totalPayable = emi * months;
  return {
    emi: round(emi),
    totalInterest: round(totalPayable - principal),
    totalPayable: round(totalPayable),
  };
}

export interface AmortizationRow {
  month: number;
  emi: number;
  principal: number;
  interest: number;
  balance: number;
}

export function buildAmortization(
  principal: number,
  annualRate: number,
  months: number,
): AmortizationRow[] {
  const r = annualRate / 12 / 100;
  const { emi } = calculateEMI(principal, annualRate, months);
  const rows: AmortizationRow[] = [];
  let balance = principal;
  for (let m = 1; m <= months; m++) {
    const interest = balance * r;
    const principalPaid = emi - interest;
    balance = Math.max(0, balance - principalPaid);
    rows.push({
      month: m,
      emi: round(emi),
      principal: round(principalPaid),
      interest: round(interest),
      balance: round(balance),
    });
  }
  return rows;
}

// Savings goal: months to reach goal with monthly contribution and annual return %
export interface SavingsGoalResult {
  monthsToGoal: number;
  totalContributed: number;
  totalInterest: number;
}

export function calculateSavingsGoal(
  goalAmount: number,
  monthlyContribution: number,
  annualReturn: number,
): SavingsGoalResult {
  if (goalAmount <= 0 || monthlyContribution <= 0) {
    return { monthsToGoal: 0, totalContributed: 0, totalInterest: 0 };
  }
  const r = annualReturn / 12 / 100;
  let balance = 0;
  let months = 0;
  const maxMonths = 1200;
  while (balance < goalAmount && months < maxMonths) {
    balance = balance * (1 + r) + monthlyContribution;
    months++;
  }
  const totalContributed = monthlyContribution * months;
  return {
    monthsToGoal: months,
    totalContributed: round(totalContributed),
    totalInterest: round(Math.max(0, balance - totalContributed)),
  };
}

// Salary breakdown by configurable percentages
export interface SalaryBucket {
  label: string;
  percent: number;
  amount: number;
}

export function calculateSalaryBreakdown(
  salary: number,
  buckets: { label: string; percent: number }[],
): SalaryBucket[] {
  return buckets.map((b) => ({
    label: b.label,
    percent: b.percent,
    amount: round((salary * b.percent) / 100),
  }));
}

// SIP (Systematic Investment Plan) calculator
export interface SipResult {
  maturityAmount: number;
  totalInvested: number;
  totalReturns: number;
}

export function calculateSIP(
  monthlyAmount: number,
  annualReturn: number,
  years: number,
): SipResult {
  const months = years * 12;
  if (monthlyAmount <= 0 || months <= 0) {
    return { maturityAmount: 0, totalInvested: 0, totalReturns: 0 };
  }
  const r = annualReturn / 12 / 100;
  let maturity: number;
  if (r === 0) {
    maturity = monthlyAmount * months;
  } else {
    maturity = monthlyAmount * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
  }
  const totalInvested = monthlyAmount * months;
  return {
    maturityAmount: round(maturity),
    totalInvested: round(totalInvested),
    totalReturns: round(maturity - totalInvested),
  };
}

// Loan payments helpers
export function loanRemainingBalance(
  principal: number,
  annualRate: number,
  months: number,
  paid: number,
): number {
  const { totalPayable } = calculateEMI(principal, annualRate, months);
  return Math.max(0, round(totalPayable - paid));
}

// Basic calculator expression evaluator (shunting-yard)
// Supports + - * / % and unary - and parentheses, decimals.
export function evaluateExpression(expr: string): number {
  const tokens = tokenize(expr);
  if (tokens.length === 0) return 0;
  const rpn = toRPN(tokens);
  return evalRPN(rpn);
}

type Token =
  | { type: "num"; value: number }
  | { type: "op"; value: string }
  | { type: "paren"; value: "(" | ")" };

function tokenize(input: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  const s = input.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-");
  while (i < s.length) {
    const ch = s[i] ?? "";
    if (/\d|\./.test(ch)) {
      let j = i;
      while (j < s.length && /[\d.]/.test(s[j] ?? "")) j++;
      out.push({ type: "num", value: parseFloat(s.slice(i, j)) });
      i = j;
      continue;
    }
    if (ch === "(" || ch === ")") {
      out.push({ type: "paren", value: ch });
      i++;
      continue;
    }
    if ("+-*/%".includes(ch)) {
      const prev = out[out.length - 1];
      if (
        ch === "-" &&
        (!prev || prev.type === "op" || (prev.type === "paren" && prev.value === "("))
      ) {
        // unary minus → 0 - x
        out.push({ type: "num", value: 0 });
      }
      out.push({ type: "op", value: ch });
      i++;
      continue;
    }
    i++;
  }
  return out;
}

function precedence(op: string): number {
  if (op === "+" || op === "-") return 1;
  if (op === "*" || op === "/" || op === "%") return 2;
  return 0;
}

function toRPN(tokens: Token[]): Token[] {
  const out: Token[] = [];
  const stack: Token[] = [];
  for (const t of tokens) {
    if (t.type === "num") {
      out.push(t);
    } else if (t.type === "op") {
      while (
        stack.length > 0 &&
        stack[stack.length - 1]!.type === "op" &&
        precedence((stack[stack.length - 1] as Token & { type: "op" }).value) >=
          precedence(t.value)
      ) {
        out.push(stack.pop()!);
      }
      stack.push(t);
    } else if (t.value === "(") {
      stack.push(t);
    } else {
      while (stack.length > 0 && !(stack[stack.length - 1]!.type === "paren")) {
        out.push(stack.pop()!);
      }
      stack.pop();
    }
  }
  while (stack.length > 0) out.push(stack.pop()!);
  return out;
}

function evalRPN(rpn: Token[]): number {
  const stack: number[] = [];
  for (const t of rpn) {
    if (t.type === "num") {
      stack.push(t.value);
    } else if (t.type === "op") {
      const b = stack.pop() ?? 0;
      const a = stack.pop() ?? 0;
      switch (t.value) {
        case "+":
          stack.push(a + b);
          break;
        case "-":
          stack.push(a - b);
          break;
        case "*":
          stack.push(a * b);
          break;
        case "/":
          stack.push(b === 0 ? 0 : a / b);
          break;
        case "%":
          stack.push((a * b) / 100);
          break;
      }
    }
  }
  return round(stack[0] ?? 0);
}

function round(n: number): number {
  return Math.round(n * 100) / 100;
}
