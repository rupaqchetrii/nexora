import {
  Bell,
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { workspaceService } from '../../services/workspaceService';
import type { FocusSession, StudyReminder, StudyTask } from '../../types/workspace';

const TIMER_PRESETS = [
  { label: 'Focus (25m)', minutes: 25 },
  { label: 'Short Break (5m)', minutes: 5 },
  { label: 'Long Break (15m)', minutes: 15 },
];

export function StudyUtilitiesView() {
  const { session } = useAuth();
  const token = session?.access_token;

  // Focus Timer state
  const [presetMinutes, setPresetMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionLabel, setSessionLabel] = useState('');
  const [sessions, setSessions] = useState<FocusSession[]>(() =>
    workspaceService.listFocusSessions(),
  );

  // Tasks state
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Reminders state
  const [reminders, setReminders] = useState<StudyReminder[]>([]);
  const [remTitle, setRemTitle] = useState('');
  const [remDate, setRemDate] = useState('');

  useEffect(() => {
    workspaceService.listTasks(token).then(setTasks).catch(() => {});
    workspaceService.listReminders(token).then(setReminders).catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          const logged = workspaceService.logFocusSession(
            sessionLabel || `${presetMinutes}m Focus`,
            presetMinutes,
          );
          setSessions((s) => [logged, ...s]);
          toast.success('Focus timer complete! Session logged.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, presetMinutes, sessionLabel]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleSelectPreset = (minutes: number) => {
    setRunning(false);
    setPresetMinutes(minutes);
    setSecondsLeft(minutes * 60);
  };

  const handleAddTask = async (e: FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    const created = await workspaceService.createTask(
      { title: taskTitle, subject: taskSubject, priority: taskPriority },
      token,
    );
    setTasks((prev) => [created, ...prev]);
    setTaskTitle('');
    setTaskSubject('');
    toast.success('Study task added.');
  };

  const handleToggleTask = async (task: StudyTask) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    const updated = await workspaceService.toggleTask(task.id, nextStatus, token);
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
  };

  const handleDeleteTask = async (id: string) => {
    await workspaceService.deleteTask(id, token);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAddReminder = async (e: FormEvent) => {
    e.preventDefault();
    if (!remTitle.trim() || !remDate) return;
    const created = await workspaceService.createReminder(
      { title: remTitle, remindAt: new Date(remDate).toISOString() },
      token,
    );
    setReminders((prev) => [...prev, created]);
    setRemTitle('');
    setRemDate('');
    toast.success('Reminder scheduled.');
  };

  const handleDeleteReminder = async (id: string) => {
    await workspaceService.deleteReminder(id, token);
    setReminders((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold text-text-primary">Study Utilities</h1>
        <p className="text-sm text-text-secondary">
          Focus timer, manual task list, and study reminders — completely distraction-free.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Focus Timer */}
        <section className="rounded-panel border border-border bg-surface p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="font-heading text-base font-semibold text-text-primary">
              Focus Timer
            </h2>
          </div>

          <div className="flex gap-1.5">
            {TIMER_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleSelectPreset(p.minutes)}
                className={`flex-1 py-1.5 rounded-control text-[11px] font-medium border transition-colors ${
                  presetMinutes === p.minutes
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border bg-bg text-text-secondary hover:text-text-primary'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div
            data-testid="timer-display"
            className="py-6 text-center font-heading text-5xl font-bold tracking-tight text-text-primary"
          >
            {mins}:{secs}
          </div>

          <input
            type="text"
            value={sessionLabel}
            onChange={(e) => setSessionLabel(e.target.value)}
            placeholder="What are you studying? (optional)"
            className="w-full h-9 rounded-control border border-border bg-bg px-3 text-xs text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
          />

          <div className="flex items-center gap-2">
            <Button className="flex-1" onClick={() => setRunning((r) => !r)}>
              {running ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Start
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              aria-label="Reset timer"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(presetMinutes * 60);
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>

          {sessions.length > 0 && (
            <div className="pt-3 border-t border-border space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                Recent Sessions
              </span>
              <div className="max-h-32 overflow-y-auto space-y-1 text-xs">
                {sessions.slice(0, 5).map((s) => (
                  <div key={s.id} className="flex justify-between text-text-secondary">
                    <span className="truncate">{s.label}</span>
                    <span className="shrink-0">{s.durationMinutes}m</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Study Task List */}
        <section className="rounded-panel border border-border bg-surface p-5 space-y-4 lg:col-span-2">
          <h2 className="font-heading text-base font-semibold text-text-primary">Study Tasks</h2>

          <form onSubmit={handleAddTask} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add a study task..."
              className="flex-1 min-w-[180px] h-9 rounded-control border border-border bg-bg px-3 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <input
              type="text"
              value={taskSubject}
              onChange={(e) => setTaskSubject(e.target.value)}
              placeholder="Subject"
              className="w-28 h-9 rounded-control border border-border bg-bg px-2.5 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
            />
            <select
              aria-label="Task priority"
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="h-9 rounded-control border border-border bg-bg px-2.5 text-sm text-text-primary"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <Button type="submit" size="sm">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </form>

          {tasks.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No tasks yet. Add an assignment, reading, or practice set above.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-control border border-border bg-bg/40">
              {tasks.map((task) => (
                <div key={task.id} className="px-3 py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task)}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1"
                  >
                    {task.status === 'done' ? (
                      <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
                    ) : (
                      <Circle className="h-4 w-4 text-text-secondary shrink-0" />
                    )}
                    <span
                      className={`text-sm truncate ${
                        task.status === 'done'
                          ? 'line-through text-text-secondary'
                          : 'text-text-primary'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    {task.subject && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-surface border border-border text-text-secondary">
                        {task.subject}
                      </span>
                    )}
                    <span
                      className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded ${
                        task.priority === 'high'
                          ? 'bg-danger/15 text-danger'
                          : task.priority === 'low'
                            ? 'bg-success/15 text-success'
                            : 'bg-accent/15 text-accent'
                      }`}
                    >
                      {task.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      aria-label={`Delete task ${task.title}`}
                      className="p-1 text-text-secondary hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Reminders */}
      <section className="rounded-panel border border-border bg-surface p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="font-heading text-base font-semibold text-text-primary">Reminders</h2>
        </div>

        <form onSubmit={handleAddReminder} className="flex flex-wrap gap-2">
          <input
            type="text"
            value={remTitle}
            onChange={(e) => setRemTitle(e.target.value)}
            placeholder="Reminder title (e.g. Submit Lab Report)..."
            className="flex-1 min-w-[200px] h-9 rounded-control border border-border bg-bg px-3 text-sm text-text-primary focus:outline-none focus:ring-1 focus:ring-accent"
          />
          <input
            type="datetime-local"
            aria-label="Reminder date and time"
            value={remDate}
            onChange={(e) => setRemDate(e.target.value)}
            className="h-9 rounded-control border border-border bg-bg px-3 text-sm text-text-primary"
          />
          <Button type="submit" size="sm">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add reminder
          </Button>
        </form>

        {reminders.length === 0 ? (
          <p className="text-xs text-text-secondary py-4 text-center">
            No reminders scheduled.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {reminders.map((rem) => (
              <div
                key={rem.id}
                className="rounded-control border border-border bg-bg/50 px-3.5 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-text-primary truncate">{rem.title}</p>
                  <p className="text-[11px] text-text-secondary">
                    {new Date(rem.remind_at).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteReminder(rem.id)}
                  aria-label={`Delete reminder ${rem.title}`}
                  className="p-1 text-text-secondary hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
