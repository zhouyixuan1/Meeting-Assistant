import { useCallback, useEffect, useMemo, useState } from "react";
import type { MaterialItem, Meeting, Participant, TodoItem } from "./types";
import { ROLE_OPTIONS, type Role } from "./types";
import { loadMeetings, saveMeetings } from "./storage";
import { buildMinutesMarkdown, buildPreMeetingBrief, newId, roughStructureNotes } from "./minutes";
import "./App.css";

function emptyMeeting(): Meeting {
  const start = new Date();
  start.setMinutes(0, 0, 0);
  const end = new Date(start);
  end.setHours(end.getHours() + 1);
  return {
    id: newId(),
    title: "",
    startAt: toLocalInput(start),
    endAt: toLocalInput(end),
    link: "",
    participants: [],
    agenda: "",
    materials: [],
    questions: "",
    rawNotes: "",
    discussion: "",
    decisions: "",
    risks: "",
    nextMeeting: "",
    todos: [],
  };
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export default function App() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tab, setTab] = useState<"pre" | "post">("pre");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setMeetings(loadMeetings());
  }, []);

  useEffect(() => {
    saveMeetings(meetings);
  }, [meetings]);

  const selected = useMemo(
    () => meetings.find((m) => m.id === selectedId) ?? null,
    [meetings, selectedId],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const updateMeeting = useCallback((id: string, patch: Partial<Meeting>) => {
    setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const handleNew = () => {
    const m = emptyMeeting();
    setMeetings((prev) => [m, ...prev]);
    setSelectedId(m.id);
    setTab("pre");
    showToast("已创建会议，请补充信息");
  };

  const handleDelete = (id: string) => {
    if (!window.confirm("确定删除这场会议？")) return;
    setMeetings((prev) => prev.filter((m) => m.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  };

  const addParticipant = (meetingId: string) => {
    const p: Participant = { id: newId(), name: "", roles: ["参会人"] };
    setMeetings((prev) =>
      prev.map((m) => (m.id === meetingId ? { ...m, participants: [...m.participants, p] } : m)),
    );
  };

  const patchParticipant = (meetingId: string, pid: string, patch: Partial<Participant>) => {
    setMeetings((prev) =>
      prev.map((m) => {
        if (m.id !== meetingId) return m;
        return {
          ...m,
          participants: m.participants.map((x) => (x.id === pid ? { ...x, ...patch } : x)),
        };
      }),
    );
  };

  const removeParticipant = (meetingId: string, pid: string) => {
    setMeetings((prev) =>
      prev.map((m) =>
        m.id === meetingId ? { ...m, participants: m.participants.filter((x) => x.id !== pid) } : m,
      ),
    );
  };

  const toggleRole = (meetingId: string, pid: string, role: Role) => {
    setMeetings((prev) =>
      prev.map((m) => {
        if (m.id !== meetingId) return m;
        return {
          ...m,
          participants: m.participants.map((x) => {
            if (x.id !== pid) return x;
            const has = x.roles.includes(role);
            const roles = has ? x.roles.filter((r) => r !== role) : [...x.roles, role];
            return { ...x, roles: roles.length ? roles : (["参会人"] as Role[]) };
          }),
        };
      }),
    );
  };

  const addMaterial = (meetingId: string) => {
    const row: MaterialItem = { id: newId(), title: "", url: "" };
    setMeetings((prev) =>
      prev.map((m) => (m.id === meetingId ? { ...m, materials: [...m.materials, row] } : m)),
    );
  };

  const patchMaterial = (meetingId: string, mid: string, patch: Partial<MaterialItem>) => {
    setMeetings((prev) =>
      prev.map((m) => {
        if (m.id !== meetingId) return m;
        return {
          ...m,
          materials: m.materials.map((x) => (x.id === mid ? { ...x, ...patch } : x)),
        };
      }),
    );
  };

  const removeMaterial = (meetingId: string, mid: string) => {
    setMeetings((prev) =>
      prev.map((m) =>
        m.id === meetingId ? { ...m, materials: m.materials.filter((x) => x.id !== mid) } : m,
      ),
    );
  };

  const addTodo = (meetingId: string) => {
    const t: TodoItem = { id: newId(), text: "", assignee: "", dueDate: "", done: false };
    setMeetings((prev) =>
      prev.map((m) => (m.id === meetingId ? { ...m, todos: [...m.todos, t] } : m)),
    );
  };

  const patchTodo = (meetingId: string, tid: string, patch: Partial<TodoItem>) => {
    setMeetings((prev) =>
      prev.map((m) => {
        if (m.id !== meetingId) return m;
        return { ...m, todos: m.todos.map((x) => (x.id === tid ? { ...x, ...patch } : x)) };
      }),
    );
  };

  const removeTodo = (meetingId: string, tid: string) => {
    setMeetings((prev) =>
      prev.map((m) => (m.id === meetingId ? { ...m, todos: m.todos.filter((x) => x.id !== tid) } : m)),
    );
  };

  const participantNames = (meet: Meeting) =>
    meet.participants.map((p) => p.name.trim()).filter(Boolean);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden>
            ◉
          </span>
          <div>
            <h1>视频会议助手</h1>
            <p className="sub">会前准备 · 会后纪要 · 数据归档</p>
          </div>
        </div>
        <button type="button" className="btn primary" onClick={handleNew}>
          新建会议
        </button>
      </header>

      <div className="layout">
        <aside className="sidebar">
          <div className="side-head">会议列表</div>
          {meetings.length === 0 ? (
            <div className="empty-side">暂无会议，点击右上角新建</div>
          ) : (
            <ul className="meet-list">
              {meetings.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className={m.id === selectedId ? "meet active" : "meet"}
                    onClick={() => {
                      setSelectedId(m.id);
                    }}
                  >
                    <span className="meet-title">{m.title || "未命名会议"}</span>
                    <span className="meet-time">{formatListTime(m.startAt)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <main className="main">
          {!selected ? (
            <div className="empty-main">
              <h2>请选择或新建一场会议</h2>
              <p>在左侧列表中选择会议，或点击右上角「新建会议」开始。</p>
            </div>
          ) : (
            <MeetingWorkspace
              meeting={selected}
              tab={tab}
              setTab={setTab}
              onChange={(patch) => updateMeeting(selected.id, patch)}
              onDelete={() => handleDelete(selected.id)}
              onCopyPre={async () => {
                const ok = await copyText(buildPreMeetingBrief(selected));
                showToast(ok ? "会前简报已复制" : "复制失败，请手动选择文本");
              }}
              onCopyMinutes={async () => {
                const ok = await copyText(buildMinutesMarkdown(selected));
                showToast(ok ? "纪要 Markdown 已复制" : "复制失败，请手动选择文本");
              }}
              onRoughNotes={() => {
                const next = roughStructureNotes(selected.rawNotes);
                updateMeeting(selected.id, { discussion: next });
                showToast("已将笔记整理为列表并写入「讨论要点」");
              }}
              participantNames={participantNames(selected)}
              addParticipant={() => addParticipant(selected.id)}
              patchParticipant={(pid, p) => patchParticipant(selected.id, pid, p)}
              removeParticipant={(pid) => removeParticipant(selected.id, pid)}
              toggleRole={(pid, r) => toggleRole(selected.id, pid, r)}
              addMaterial={() => addMaterial(selected.id)}
              patchMaterial={(mid, p) => patchMaterial(selected.id, mid, p)}
              removeMaterial={(mid) => removeMaterial(selected.id, mid)}
              addTodo={() => addTodo(selected.id)}
              patchTodo={(tid, p) => patchTodo(selected.id, tid, p)}
              removeTodo={(tid) => removeTodo(selected.id, tid)}
            />
          )}
        </main>
      </div>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  );
}

function formatListTime(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

type WsProps = {
  meeting: Meeting;
  tab: "pre" | "post";
  setTab: (t: "pre" | "post") => void;
  onChange: (patch: Partial<Meeting>) => void;
  onDelete: () => void;
  onCopyPre: () => void;
  onCopyMinutes: () => void;
  onRoughNotes: () => void;
  participantNames: string[];
  addParticipant: () => void;
  patchParticipant: (pid: string, patch: Partial<Participant>) => void;
  removeParticipant: (pid: string) => void;
  toggleRole: (pid: string, role: Role) => void;
  addMaterial: () => void;
  patchMaterial: (mid: string, patch: Partial<MaterialItem>) => void;
  removeMaterial: (mid: string) => void;
  addTodo: () => void;
  patchTodo: (tid: string, patch: Partial<TodoItem>) => void;
  removeTodo: (tid: string) => void;
};

function MeetingWorkspace({
  meeting: m,
  tab,
  setTab,
  onChange,
  onDelete,
  onCopyPre,
  onCopyMinutes,
  onRoughNotes,
  participantNames,
  addParticipant,
  patchParticipant,
  removeParticipant,
  toggleRole,
  addMaterial,
  patchMaterial,
  removeMaterial,
  addTodo,
  patchTodo,
  removeTodo,
}: WsProps) {
  return (
    <div className="workspace">
      <div className="ws-head">
        <div className="fields-grid">
          <label className="field span-2">
            <span>会议主题</span>
            <input
              value={m.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="例如：Q2 产品评审会"
            />
          </label>
          <label className="field">
            <span>开始时间</span>
            <input type="datetime-local" value={m.startAt} onChange={(e) => onChange({ startAt: e.target.value })} />
          </label>
          <label className="field">
            <span>结束时间</span>
            <input type="datetime-local" value={m.endAt} onChange={(e) => onChange({ endAt: e.target.value })} />
          </label>
          <label className="field span-2">
            <span>视频会议链接</span>
            <input
              value={m.link}
              onChange={(e) => onChange({ link: e.target.value })}
              placeholder="https://..."
            />
          </label>
        </div>
        <div className="ws-actions">
          <div className="tabs">
            <button type="button" className={tab === "pre" ? "tab on" : "tab"} onClick={() => setTab("pre")}>
              会前准备
            </button>
            <button type="button" className={tab === "post" ? "tab on" : "tab"} onClick={() => setTab("post")}>
              会后跟进
            </button>
          </div>
          <button type="button" className="btn danger ghost" onClick={onDelete}>
            删除会议
          </button>
        </div>
      </div>

      {tab === "pre" ? (
        <section className="panel">
          <div className="panel-head">
            <h2>与会人</h2>
            <button type="button" className="btn sm" onClick={addParticipant}>
              添加人员
            </button>
          </div>
          <p className="hint">为每位同事勾选角色（可多选），便于生成会前简报与纪要抬头。</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: "22%" }}>姓名</th>
                  <th>角色</th>
                  <th style={{ width: "72px" }} />
                </tr>
              </thead>
              <tbody>
                {m.participants.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="muted">
                      暂无与会人
                    </td>
                  </tr>
                ) : (
                  m.participants.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <input
                          className="inline"
                          value={p.name}
                          onChange={(e) => patchParticipant(p.id, { name: e.target.value })}
                          placeholder="姓名"
                        />
                      </td>
                      <td>
                        <div className="roles">
                          {ROLE_OPTIONS.map((r) => (
                            <label key={r} className="chk">
                              <input
                                type="checkbox"
                                checked={p.roles.includes(r)}
                                onChange={() => toggleRole(p.id, r)}
                              />
                              {r}
                            </label>
                          ))}
                        </div>
                      </td>
                      <td>
                        <button type="button" className="btn sm danger ghost" onClick={() => removeParticipant(p.id)}>
                          移除
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="panel-head mt">
            <h2>议程与材料</h2>
            <button type="button" className="btn sm" onClick={addMaterial}>
              添加材料
            </button>
          </div>
          <label className="block-field">
            <span>议程要点</span>
            <textarea
              rows={5}
              value={m.agenda}
              onChange={(e) => onChange({ agenda: e.target.value })}
              placeholder={"按条列出议题与预计时间，例如：\n1. 上周结论回顾（5 分钟）\n2. 方案 A/B 对比（15 分钟）"}
            />
          </label>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>材料名称</th>
                  <th>链接</th>
                  <th style={{ width: "72px" }} />
                </tr>
              </thead>
              <tbody>
                {m.materials.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="muted">
                      暂无材料
                    </td>
                  </tr>
                ) : (
                  m.materials.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <input
                          className="inline"
                          value={row.title}
                          onChange={(e) => patchMaterial(row.id, { title: e.target.value })}
                          placeholder="例如：PRD v3"
                        />
                      </td>
                      <td>
                        <input
                          className="inline"
                          value={row.url}
                          onChange={(e) => patchMaterial(row.id, { url: e.target.value })}
                          placeholder="https://..."
                        />
                      </td>
                      <td>
                        <button type="button" className="btn sm danger ghost" onClick={() => removeMaterial(row.id)}>
                          移除
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <label className="block-field">
            <span>拟讨论问题</span>
            <textarea
              rows={4}
              value={m.questions}
              onChange={(e) => onChange({ questions: e.target.value })}
              placeholder="会前想对齐的关键问题…"
            />
          </label>

          <div className="bar">
            <button type="button" className="btn primary" onClick={onCopyPre}>
              复制会前简报
            </button>
            <span className="muted">可复制到日程备注、群公告或邮件正文</span>
          </div>
        </section>
      ) : (
        <section className="panel">
          <div className="panel-head">
            <h2>会议笔记与纪要</h2>
          </div>
          <label className="block-field">
            <span>原始笔记（会后速记）</span>
            <textarea
              rows={6}
              value={m.rawNotes}
              onChange={(e) => onChange({ rawNotes: e.target.value })}
              placeholder="开会时随手记要点，会后在此整理…"
            />
          </label>
          <div className="bar">
            <button type="button" className="btn" onClick={onRoughNotes}>
              将笔记整理为列表 → 讨论要点
            </button>
            <span className="muted">每行一条要点，将自动转为列表并写入讨论要点</span>
          </div>

          <label className="block-field">
            <span>讨论要点（对应纪要第二节）</span>
            <textarea rows={6} value={m.discussion} onChange={(e) => onChange({ discussion: e.target.value })} />
          </label>
          <label className="block-field">
            <span>决议事项</span>
            <textarea
              rows={4}
              value={m.decisions}
              onChange={(e) => onChange({ decisions: e.target.value })}
              placeholder="已拍板的结论，按条书写"
            />
          </label>

          <div className="panel-head mt">
            <h2>待办事项</h2>
            <button type="button" className="btn sm" onClick={addTodo}>
              添加待办
            </button>
          </div>
          <p className="hint">待办支持设置截止日期与负责人；完成后可复制纪要，同步到常用文档或任务工具。</p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: "44px" }}>完成</th>
                  <th>任务</th>
                  <th style={{ width: "22%" }}>负责人</th>
                  <th style={{ width: "160px" }}>截止日期</th>
                  <th style={{ width: "72px" }} />
                </tr>
              </thead>
              <tbody>
                {m.todos.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      暂无待办
                    </td>
                  </tr>
                ) : (
                  m.todos.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <input type="checkbox" checked={t.done} onChange={(e) => patchTodo(t.id, { done: e.target.checked })} />
                      </td>
                      <td>
                        <input
                          className="inline"
                          value={t.text}
                          onChange={(e) => patchTodo(t.id, { text: e.target.value })}
                          placeholder="任务描述"
                        />
                      </td>
                      <td>
                        <input
                          className="inline"
                          list={`names-${m.id}`}
                          value={t.assignee}
                          onChange={(e) => patchTodo(t.id, { assignee: e.target.value })}
                          placeholder="姓名"
                        />
                        <datalist id={`names-${m.id}`}>
                          {participantNames.map((n) => (
                            <option key={n} value={n} />
                          ))}
                        </datalist>
                      </td>
                      <td>
                        <input
                          type="date"
                          className="inline"
                          value={t.dueDate}
                          onChange={(e) => patchTodo(t.id, { dueDate: e.target.value })}
                        />
                      </td>
                      <td>
                        <button type="button" className="btn sm danger ghost" onClick={() => removeTodo(t.id)}>
                          移除
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <label className="block-field">
            <span>风险与遗留问题</span>
            <textarea rows={3} value={m.risks} onChange={(e) => onChange({ risks: e.target.value })} />
          </label>
          <label className="block-field">
            <span>下次会议</span>
            <textarea
              rows={2}
              value={m.nextMeeting}
              onChange={(e) => onChange({ nextMeeting: e.target.value })}
              placeholder="时间建议、议题预告…"
            />
          </label>

          <div className="bar">
            <button type="button" className="btn primary" onClick={onCopyMinutes}>
              复制中文纪要（Markdown）
            </button>
            <span className="muted">结构含六节：信息、讨论、决议、待办、风险、下次会议</span>
          </div>
        </section>
      )}
    </div>
  );
}
