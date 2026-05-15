import type { Meeting, Participant, Role } from "./types";

export function newId(): string {
  return crypto.randomUUID();
}

function formatDt(iso: string): string {
  if (!iso) return "（未填写）";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function roleLabel(r: Role): string {
  return r;
}

function formatParticipants(ps: Participant[]): string {
  if (!ps.length) return "（未添加与会人）";
  return ps
    .map((p) => {
      const rs = p.roles.length ? p.roles.map(roleLabel).join("、") : "未分配角色";
      return `- ${p.name}（${rs}）`;
    })
    .join("\n");
}

function findByRole(ps: Participant[], role: Role): string {
  const names = ps.filter((p) => p.roles.includes(role)).map((p) => p.name);
  return names.length ? names.join("、") : "（未指定）";
}

export function buildPreMeetingBrief(m: Meeting): string {
  const lines: string[] = [];
  lines.push(`【会议】${m.title || "（无标题）"}`);
  lines.push(`【时间】${formatDt(m.startAt)}${m.endAt ? ` - ${formatDt(m.endAt)}` : ""}`);
  if (m.link) lines.push(`【入会链接】${m.link}`);
  lines.push("");
  lines.push("【与会人】");
  lines.push(formatParticipants(m.participants));
  lines.push("");
  lines.push("【议程要点】");
  lines.push(m.agenda.trim() || "（待补充）");
  lines.push("");
  lines.push("【会前材料】");
  if (m.materials.length) {
    m.materials.forEach((x, i) => {
      const u = x.url?.trim();
      lines.push(`${i + 1}. ${x.title || "未命名材料"}${u ? ` ${u}` : ""}`);
    });
  } else {
    lines.push("（暂无）");
  }
  lines.push("");
  lines.push("【拟讨论问题】");
  lines.push(m.questions.trim() || "（待补充）");
  lines.push("");
  lines.push(`记录人建议：${findByRole(m.participants, "记录人")}`);
  lines.push(`决策关注人：${findByRole(m.participants, "决策人")}`);
  return lines.join("\n");
}

export function buildMinutesMarkdown(m: Meeting): string {
  const host = findByRole(m.participants, "主持人");
  const recorder = findByRole(m.participants, "记录人");

  const todoRows = m.todos.length
    ? m.todos
        .map(
          (t, i) =>
            `| ${i + 1} | ${escapePipe(t.text)} | ${escapePipe(t.assignee || "待指派")} | ${t.dueDate || "—"} | ${t.done ? "已完成" : "未完成"} |`,
        )
        .join("\n")
    : "| — | （暂无待办） | — | — | — |";

  return `# 会议纪要

## 一、会议信息
- **会议主题**：${m.title || "（未填写）"}
- **会议时间**：${formatDt(m.startAt)}${m.endAt ? ` - ${formatDt(m.endAt)}` : ""}
- **会议地点 / 视频会议链接**：${m.link || "（未填写）"}
- **主持人**：${host}
- **记录人**：${recorder}

### 参会人员
${formatParticipants(m.participants)}

## 二、会议议程与讨论要点
${m.discussion.trim() || m.rawNotes.trim() || "（待补充）"}

## 三、决议事项
${m.decisions.trim() || "（待补充）"}

## 四、待办事项
| 序号 | 任务描述 | 负责人 | 截止时间 | 状态 |
|------|----------|--------|----------|------|
${todoRows}

## 五、风险与遗留问题
${m.risks.trim() || "（无）"}

## 六、下次会议
${m.nextMeeting.trim() || "（未安排）"}
`;
}

function escapePipe(s: string): string {
  return s.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

/** 将非结构化笔记按行整理为列表，便于粘贴进「讨论要点」 */
export function roughStructureNotes(raw: string): string {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return "";
  return lines.map((l) => (l.startsWith("-") || /^\d+[\.、]/.test(l) ? l : `- ${l}`)).join("\n");
}
