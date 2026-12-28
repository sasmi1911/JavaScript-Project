const $ = id => document.getElementById(id);
const money = n => "₹" + n.toLocaleString("en-IN");
const budgets = { Food: 4000, Rent: 6000, Travel: 1000 };
const goal = { title: "New Laptop", target: 40000, saved: 8000 };
let transactions = [];
try { transactions = JSON.parse(localStorage.getItem("transactions")) || []; }
catch (error) { console.error("Saved data could not be read", error); }

function saveData() { localStorage.setItem("transactions", JSON.stringify(transactions)); }

function addTransaction(type, amount, category, date, note) {
  if (!(amount > 0) || !category || !date) { alert("Please enter valid details"); return false; }
  transactions.push({ id: Date.now() + Math.random(), type, amount, category, date, note });
  saveData();
  return true;
}
function getTotals() {
  let income = 0, expense = 0;
  for (const t of transactions) {
    if (t.type === "income") income += t.amount; else expense += t.amount;
  }
  return { income, expense, balance: income - expense };
}
function spent(category) {
  const month = new Date().toISOString().slice(0, 7);
  return transactions.filter(t => t.type === "expense" && t.category === category && t.date.startsWith(month))
    .reduce((sum, t) => sum + t.amount, 0);
}
function render() {
  const { income, expense, balance } = getTotals();
  $("inc").textContent = money(income); $("exp").textContent = money(expense);
  $("bal").textContent = money(balance); $("sav").textContent = money(goal.saved);
  $("rows").textContent = "";
  for (const t of transactions.filter(t => !$("filter").value || t.category === $("filter").value)) {
    const row = $("rows").insertRow();
    [t.date, t.category, t.note, (t.type === "income" ? "+ " : "- ") + money(t.amount)]
      .forEach(v => row.insertCell().textContent = v);
    const del = document.createElement("button");
    del.textContent = "Delete";
    del.onclick = () => {
      if (!confirm("Delete this record?")) return;
      transactions = transactions.filter(x => x.id !== t.id); saveData(); render();
    };
    row.insertCell().append(del);
  }
  $("budgets").innerHTML = Object.entries(budgets).map(([c, limit]) => {
    const s = spent(c), msg = s > limit ? "⚠ Limit exceeded" : s >= 0.8 * limit ? "Near limit" : "Within budget";
    return `<p>${c}: ${money(s)} of ${money(limit)} – <strong>${msg}</strong><progress value="${s}" max="${limit}"></progress></p>`;
  }).join("") + `<p>Goal – ${goal.title}: ${money(goal.saved)} of ${money(goal.target)}<progress value="${goal.saved}" max="${goal.target}"></progress></p>`;
  drawCharts(income, expense);
}
function drawCharts(income, expense) {
  const p = $("pie").getContext("2d"), c = $("cols").getContext("2d");
  p.clearRect(0, 0, 420, 240); c.clearRect(0, 0, 300, 240);
  p.font = c.font = "14px Arial";
  const colors = ["#1f4e8c", "#f59e0b", "#10b981", "#ef4444"];
  const totals = {};
  transactions.filter(t => t.type === "expense").forEach(t => totals[t.category] = (totals[t.category] || 0) + t.amount);
  let start = -Math.PI / 2;
  Object.entries(totals).forEach(([name, value], i) => {
    const end = start + (value / expense) * 2 * Math.PI;
    p.fillStyle = colors[i % 4];
    p.beginPath(); p.moveTo(120, 125); p.arc(120, 125, 100, start, end); p.fill();
    p.fillRect(250, 60 + i * 30, 14, 14);
    p.fillStyle = "#1d2939"; p.fillText(`${name} ${money(value)}`, 272, 72 + i * 30);
    start = end;
  });
  p.fillText("Expenses by category", 50, 14);
  const max = Math.max(income, expense, 1);
  [["Income", income, "#10b981"], ["Expense", expense, "#ef4444"]].forEach(([name, value, color], i) => {
    const h = value / max * 170, x = 50 + i * 120;
    c.fillStyle = color; c.fillRect(x, 210 - h, 70, h);
    c.fillStyle = "#1d2939"; c.fillText(money(value), x + 8, 202 - h); c.fillText(name, x + 8, 230);
  });
}
$("form").onsubmit = e => {
  e.preventDefault();
  if (addTransaction($("type").value, Number($("amount").value), $("category").value, $("date").value, $("note").value)) {
    e.target.reset(); render();
  }
};
$("filter").onchange = render;
$("csv").onclick = () => {
  const lines = ["Date,Type,Category,Amount,Note", ...transactions.map(t =>
    [t.date, t.type, t.category, t.amount, `"${String(t.note).replace(/"/g, '""')}"`].join(","))];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  a.download = "transactions.csv"; a.click();
};
render();
