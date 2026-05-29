const ASSIGNEE_KEYS = ["Assigned To", "assigned to", "Assigned to", "指派给", "Assignee"];
const ASSIGNMENT_GROUP_KEYS = [
  "Assignment Group",
  "assignment group",
  "Assignment group",
  "指派组",
  "分配组",
];
const CAMPUS_ASSIGNMENT_GROUP = "GSaS-EUC Field-APAC-CHN-Shanghai-Campus";

let taskFile = null;
let incidentFile = null;
let summaryRows = [];
let campusSummaryRows = [];
let sortKey = "total";
let sortDir = "desc";
let filterText = "";

const els = {
  taskInput: document.getElementById("task-input"),
  incidentInput: document.getElementById("incident-input"),
  taskFilename: document.getElementById("task-filename"),
  incidentFilename: document.getElementById("incident-filename"),
  taskCard: document.getElementById("task-card"),
  incidentCard: document.getElementById("incident-card"),
  taskDropzone: document.getElementById("task-dropzone"),
  incidentDropzone: document.getElementById("incident-dropzone"),
  btnRun: document.getElementById("btn-run"),
  btnExport: document.getElementById("btn-export"),
  btnReset: document.getElementById("btn-reset"),
  errorMsg: document.getElementById("error-msg"),
  statsBar: document.getElementById("stats-bar"),
  tableSection: document.getElementById("table-section"),
  resultBody: document.getElementById("result-body"),
  filterInput: document.getElementById("filter-input"),
  statEmployees: document.getElementById("stat-employees"),
  statTaskRows: document.getElementById("stat-task-rows"),
  statIncRows: document.getElementById("stat-inc-rows"),
  statTotal: document.getElementById("stat-total"),
};

function showError(message) {
  els.errorMsg.hidden = !message;
  els.errorMsg.textContent = message || "";
}

function updateRunButton() {
  els.btnRun.disabled = !(taskFile || incidentFile);
}

function setupDropzone(dropzone, input, onFile) {
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    const file = e.dataTransfer.files?.[0];
    if (file) onFile(file);
  });
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (file) onFile(file);
  });
}

function setTaskFile(file) {
  if (!/\.xlsx?$/i.test(file.name)) {
    showError("TASK 文件请选择 .xlsx 或 .xls 格式");
    return;
  }
  taskFile = file;
  els.taskFilename.textContent = file.name;
  els.taskCard.classList.add("ready");
  showError("");
  updateRunButton();
}

function setIncidentFile(file) {
  if (!/\.xlsx?$/i.test(file.name)) {
    showError("Incident 文件请选择 .xlsx 或 .xls 格式");
    return;
  }
  incidentFile = file;
  els.incidentFilename.textContent = file.name;
  els.incidentCard.classList.add("ready");
  showError("");
  updateRunButton();
}

function readWorkbook(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: "array", cellDates: true });
        const sheetName = wb.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: "" });
        resolve({ rows, sheetName, fileName: file.name });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error("文件读取失败"));
    reader.readAsArrayBuffer(file);
  });
}

function findAssigneeKey(row) {
  if (!row || typeof row !== "object") return null;
  for (const key of ASSIGNEE_KEYS) {
    if (Object.prototype.hasOwnProperty.call(row, key)) return key;
  }
  const keys = Object.keys(row);
  const fuzzy = keys.find((k) => /assign/i.test(k) && /to/i.test(k));
  return fuzzy || null;
}

function findAssignmentGroupKey(row) {
  if (!row || typeof row !== "object") return null;
  for (const key of ASSIGNMENT_GROUP_KEYS) {
    if (Object.prototype.hasOwnProperty.call(row, key)) return key;
  }
  const keys = Object.keys(row);
  return keys.find((k) => /assignment/i.test(k) && /group/i.test(k)) || null;
}

function filterRowsByAssignmentGroup(rows, assignmentGroup) {
  if (!rows.length || !assignmentGroup) return [];
  const groupKey = findAssignmentGroupKey(rows[0]);
  if (!groupKey) return [];
  const target = assignmentGroup.trim();
  return rows.filter((row) => String(row[groupKey] ?? "").trim() === target);
}

function normalizeAssigneeName(raw) {
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return "(未分配)";
  }
  return String(raw).trim();
}

/** 曾在 Campus 组出现过工单的员工（不含未分配） */
function getCampusAssignees(rows) {
  const filtered = filterRowsByAssignmentGroup(rows, CAMPUS_ASSIGNMENT_GROUP);
  if (!filtered.length) return new Set();

  const key = findAssigneeKey(filtered[0]);
  if (!key) return new Set();

  const names = new Set();
  for (const row of filtered) {
    const name = normalizeAssigneeName(row[key]);
    if (name !== "(未分配)") names.add(name);
  }
  return names;
}

function countByAssignee(rows, label, options = {}) {
  const { assignmentGroup = null, allowEmpty = false } = options;
  let workingRows = rows;

  if (assignmentGroup) {
    workingRows = filterRowsByAssignmentGroup(rows, assignmentGroup);
    if (!workingRows.length) return new Map();
  }

  if (!workingRows.length) {
    if (allowEmpty) return new Map();
    throw new Error(`${label} 文件没有数据行`);
  }

  const key = findAssigneeKey(workingRows[0]);
  if (!key) {
    throw new Error(
      `${label} 文件中未找到「Assigned To」列，请确认导出字段包含指派人`
    );
  }

  const counts = new Map();
  for (const row of workingRows) {
    const name = normalizeAssigneeName(row[key]);
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  return counts;
}

function mergeCounts(taskCounts, incCounts, employeeFilter = null) {
  const employees = employeeFilter
    ? [...employeeFilter]
    : [...new Set([...taskCounts.keys(), ...incCounts.keys()])];
  const rows = [];
  for (const employee of employees) {
    const task = taskCounts.get(employee) || 0;
    const incident = incCounts.get(employee) || 0;
    rows.push({ employee, task, incident, total: task + incident });
  }
  return sortSummaryRows(rows);
}

function sortSummaryRows(rows) {
  return [...rows].sort(
    (a, b) =>
      b.total - a.total ||
      b.task - a.task ||
      a.employee.localeCompare(b.employee, "zh-CN")
  );
}

function getFilteredRows() {
  const q = filterText.trim().toLowerCase();
  if (!q) return [...summaryRows];
  return summaryRows.filter((r) => r.employee.toLowerCase().includes(q));
}

function sortRows(rows) {
  const sorted = [...rows];
  const dir = sortDir === "asc" ? 1 : -1;
  sorted.sort((a, b) => {
    if (sortKey === "employee") {
      return dir * a.employee.localeCompare(b.employee, "zh-CN");
    }
    return dir * (a[sortKey] - b[sortKey]);
  });
  return sorted;
}

function renderTable() {
  const rows = sortRows(getFilteredRows());
  els.resultBody.innerHTML = rows
    .map(
      (r) => `
    <tr>
      <td>${escapeHtml(r.employee)}</td>
      <td class="num">${r.task}</td>
      <td class="num">${r.incident}</td>
      <td class="num"><strong>${r.total}</strong></td>
    </tr>`
    )
    .join("");

  document.querySelectorAll("#result-table th").forEach((th) => {
    th.classList.remove("sorted-asc", "sorted-desc");
    if (th.dataset.sort === sortKey) {
      th.classList.add(sortDir === "asc" ? "sorted-asc" : "sorted-desc");
    }
  });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderStats(meta) {
  els.statsBar.hidden = false;
  els.tableSection.hidden = false;
  els.statEmployees.textContent = summaryRows.length;
  els.statTaskRows.textContent = meta.taskRowCount;
  els.statIncRows.textContent = meta.incRowCount;
  els.statTotal.textContent = summaryRows.reduce((s, r) => s + r.total, 0);
}

async function runStats() {
  showError("");
  els.btnRun.disabled = true;
  els.btnRun.textContent = "统计中…";

  try {
    const [taskData, incData] = await Promise.all([
      taskFile ? readWorkbook(taskFile) : Promise.resolve(null),
      incidentFile ? readWorkbook(incidentFile) : Promise.resolve(null),
    ]);

    const taskCounts = taskData
      ? countByAssignee(taskData.rows, "TASK")
      : new Map();
    const incCounts = incData
      ? countByAssignee(incData.rows, "Incident")
      : new Map();
    summaryRows = mergeCounts(taskCounts, incCounts);

    const campusAssignees = new Set([
      ...(taskData ? getCampusAssignees(taskData.rows) : []),
      ...(incData ? getCampusAssignees(incData.rows) : []),
    ]);
    campusSummaryRows = mergeCounts(taskCounts, incCounts, campusAssignees);

    renderStats({
      taskRowCount: taskData ? taskData.rows.length : 0,
      incRowCount: incData ? incData.rows.length : 0,
      taskFileName: taskData ? taskData.fileName : "",
      incFileName: incData ? incData.fileName : "",
    });
    renderTable();
    els.btnExport.disabled = false;

    window.__exportMeta = {
      taskFileName: taskData ? taskData.fileName : "",
      incFileName: incData ? incData.fileName : "",
      taskRowCount: taskData ? taskData.rows.length : 0,
      incRowCount: incData ? incData.rows.length : 0,
      campusGroup: CAMPUS_ASSIGNMENT_GROUP,
      campusEmployeeCount: campusSummaryRows.length,
    };
  } catch (err) {
    showError(err.message || "统计失败，请检查文件格式");
    els.btnExport.disabled = true;
  } finally {
    els.btnRun.disabled = !(taskFile || incidentFile);
    els.btnRun.textContent = "开始统计";
  }
}

function createAutofilterSummarySheet(rows) {
  const sorted = sortSummaryRows(rows);
  const dataEndRow = sorted.length + 1;
  const totalRow = dataEndRow + 1;
  const aoa = [["员工", "TASK单量", "Incident单量", "合计"]];
  for (const r of sorted) {
    aoa.push([r.employee, r.task, r.incident, null]);
  }
  aoa.push(["合计", null, null, null]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);

  for (let i = 0; i < sorted.length; i++) {
    const rowNum = i + 2;
    ws[`D${rowNum}`] = { t: "n", f: `B${rowNum}+C${rowNum}` };
  }
  if (sorted.length) {
    ws[`B${totalRow}`] = { t: "n", f: `SUM(B2:B${dataEndRow})` };
    ws[`C${totalRow}`] = { t: "n", f: `SUM(C2:C${dataEndRow})` };
    ws[`D${totalRow}`] = { t: "n", f: `SUM(D2:D${dataEndRow})` };
  }

  ws["!autofilter"] = { ref: `A1:D${dataEndRow}` };
  ws["!cols"] = [{ wch: 24 }, { wch: 12 }, { wch: 14 }, { wch: 10 }];
  return ws;
}

function exportExcel() {
  if (!summaryRows.length && !campusSummaryRows.length) return;

  const meta = window.__exportMeta || {};
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    wb,
    createAutofilterSummarySheet(summaryRows),
    "全员单量汇总"
  );
  XLSX.utils.book_append_sheet(
    wb,
    createAutofilterSummarySheet(campusSummaryRows),
    "Campus单量汇总"
  );

  const infoSheet = XLSX.utils.json_to_sheet([
    { 项目: "统计时间", 内容: now.toLocaleString("zh-CN") },
    { 项目: "TASK 文件", 内容: meta.taskFileName || taskFile?.name || "" },
    { 项目: "Incident 文件", 内容: meta.incFileName || incidentFile?.name || "" },
    { 项目: "TASK 记录数", 内容: meta.taskRowCount ?? "" },
    { 项目: "Incident 记录数", 内容: meta.incRowCount ?? "" },
    {
      项目: "Campus 筛选组",
      内容: meta.campusGroup || CAMPUS_ASSIGNMENT_GROUP,
    },
    { 项目: "Campus 员工数", 内容: meta.campusEmployeeCount ?? campusSummaryRows.length },
    {
      项目: "说明",
      内容:
        "按 Assigned To 分组计数；合计列= TASK + Incident（Excel 公式）；表末合计行为 SUM 校验。Campus 表：曾在 Campus 组出现过工单的员工，统计其在两份导出中的全部单量。",
    },
  ]);
  XLSX.utils.book_append_sheet(wb, infoSheet, "说明");

  XLSX.writeFile(wb, `员工TASK与Incident单量统计_${dateStr}.xlsx`);
}

function resetAll() {
  taskFile = null;
  incidentFile = null;
  summaryRows = [];
  campusSummaryRows = [];
  filterText = "";
  els.taskInput.value = "";
  els.incidentInput.value = "";
  els.taskFilename.textContent = "未选择文件";
  els.incidentFilename.textContent = "未选择文件";
  els.taskCard.classList.remove("ready");
  els.incidentCard.classList.remove("ready");
  els.filterInput.value = "";
  els.statsBar.hidden = true;
  els.tableSection.hidden = true;
  els.resultBody.innerHTML = "";
  els.btnRun.disabled = true;
  els.btnExport.disabled = true;
  showError("");
}

setupDropzone(els.taskDropzone, els.taskInput, setTaskFile);
setupDropzone(els.incidentDropzone, els.incidentInput, setIncidentFile);

els.btnRun.addEventListener("click", runStats);
els.btnExport.addEventListener("click", exportExcel);
els.btnReset.addEventListener("click", resetAll);

els.filterInput.addEventListener("input", (e) => {
  filterText = e.target.value;
  renderTable();
});

document.querySelectorAll("#result-table th").forEach((th) => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (!key) return;
    if (sortKey === key) {
      sortDir = sortDir === "asc" ? "desc" : "asc";
    } else {
      sortKey = key;
      sortDir = key === "employee" ? "asc" : "desc";
    }
    renderTable();
  });
});
