import { useEffect, useReducer, useState } from "react";
import {
  Asterisk,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  DoorOpen,
  Flame,
  GraduationCap,
  Hash,
  Layers,
  Lightbulb,
  Lock,
  Plus,
  RotateCcw,
  Scale,
  ScrollText,
  SquareStack,
  Star,
  UnfoldVertical,
  Volume2,
  VolumeX,
  type LucideIcon,
} from "lucide-react";
import { playCorrect, playFanfare, playWrong, setMuted, unlockAudio } from "@/game/audio";
import { ORDINALS, choiceOrder, displayName, faNum } from "@/game/format";
import { STAGES, type LessonBlock, type Question } from "@/game/stages";
import {
  attemptOf,
  initialState,
  loadGame,
  reducer,
  saveGame,
  type GameState,
} from "@/game/state";
import { Rich, Tex } from "@/components/tex";

const ICONS: LucideIcon[] = [Layers, Plus, Asterisk, Hash, SquareStack, UnfoldVertical, Scale];

type Dispatch = (action: Parameters<typeof reducer>[1]) => void;

export function AlgebraQuest() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [hydrated, setHydrated] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const loaded = loadGame();
    if (loaded) dispatch({ type: "hydrate", state: loaded });
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveGame(state);
    setMuted(state.muted);
  }, [state, hydrated]);

  useEffect(() => {
    if (!note) return;
    const timer = window.setTimeout(() => setNote(null), 2600);
    return () => window.clearTimeout(timer);
  }, [note]);

  return (
    <div className="app-bg relative min-h-dvh overflow-x-clip" onPointerDown={() => unlockAudio()}>
      <div className="starfield pointer-events-none fixed inset-0" aria-hidden />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pt-5 pb-10">
        {state.screen === "intro" && <Intro state={state} dispatch={dispatch} />}
        {state.screen === "map" && <MapScreen state={state} dispatch={dispatch} setNote={setNote} />}
        {state.screen === "notebook" && <Notebook state={state} dispatch={dispatch} />}
        {state.screen === "lesson" && <Lesson state={state} dispatch={dispatch} />}
        {state.screen === "quiz" && <Quiz state={state} dispatch={dispatch} />}
        {state.screen === "fail" && <Fail state={state} dispatch={dispatch} />}
        {state.screen === "clear" && <Clear state={state} dispatch={dispatch} />}
        {state.screen === "passage" && <Passage dispatch={dispatch} stage={state.stage} />}
        {state.screen === "victory" && <Victory state={state} dispatch={dispatch} />}
      </div>
      {note ? (
        <p className="panel fixed inset-x-4 bottom-4 z-20 mx-auto max-w-xl px-4 py-3 text-center text-sm" role="status">
          {note}
        </p>
      ) : null}
    </div>
  );
}

function Intro({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const continued = state.cleared.length > 0 || Object.keys(state.attempts).length > 0;
  return (
    <div className="rise flex flex-1 flex-col">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gold">ریاضی هشتم · جبر و معادله</p>
        <MuteButton muted={state.muted} onMute={() => dispatch({ type: "toggle-mute" })} />
      </div>
      <GateMark className="mx-auto mt-2 h-20 text-gold" />
      <h1 className="font-display mt-1 text-center text-5xl text-gold">هفت‌خان جبر</h1>
      <div className="gold-rule mx-auto mt-2" />
      <p className="mt-3 text-center leading-relaxed">
        شب بر عددستان نشسته و هفت دروازهٔ زرین قفل است. هر دروازه یک راز از جبر را نگه می‌دارد. تو با سه چراغ
        وارد هر خان می‌شوی؛ اگر هر سه خاموش شود، همان خان را از نو می‌پیمایی. درس‌ها اما در دفترچه‌ات می‌مانند.
      </p>
      <label className="mt-4 block text-sm text-muted" htmlFor="hero-name">
        نام رهرو
      </label>
      <input
        id="hero-name"
        className="field mt-2"
        maxLength={24}
        value={state.name}
        placeholder="نامت را بنویس"
        onChange={(event) => dispatch({ type: "rename", name: event.target.value })}
      />
      <ul className="panel mt-4 px-3">
        <RuleRow icon={BookOpen} text="اول درس خان را بخوان. پرسش‌ها از یادآوری پارسال شروع می‌شوند و سخت می‌شوند." />
        <RuleRow icon={Flame} text="سه پاسخ نادرست در یک خان، یعنی بازگشت به آغاز همان خان." />
        <RuleRow icon={Lightbulb} text="بعد از هر پاسخ راه‌حل را می‌بینی. چراغ راهنما جواب را لو نمی‌دهد." />
        <RuleRow icon={ScrollText} text="ستاره‌ها، دفترچه و جای تو در سفر روی همین دستگاه می‌ماند." />
      </ul>
      <button type="button" className="gold-btn mt-4" onClick={() => dispatch({ type: "screen", screen: "map" })}>
        <DoorOpen className="size-5" />
        {continued ? "ادامهٔ سفر" : "ورود به نقشهٔ هفت خان"}
      </button>
    </div>
  );
}

function RuleRow({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <li className="flex items-start gap-3 border-b border-line py-2.5 last:border-b-0">
      <Icon className="mt-0.5 size-5 shrink-0 text-gold" />
      <span className="text-sm leading-relaxed">{text}</span>
    </li>
  );
}

function MapScreen({
  state,
  dispatch,
  setNote,
}: {
  state: GameState;
  dispatch: Dispatch;
  setNote: (note: string) => void;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  const sum = starTotal(state);
  return (
    <div className="rise">
      <TopBar
        eyebrow="نقشهٔ سفر"
        title={displayName(state.name)}
        muted={state.muted}
        onMute={() => dispatch({ type: "toggle-mute" })}
      />
      <div className="mt-4 flex items-center justify-between text-sm text-muted">
        <span>
          {faNum(state.cleared.length)} خان از {faNum(7)}
        </span>
        <span className="inline-flex items-center gap-1 text-gold">
          <Star className="size-4 fill-gold" aria-hidden />
          {faNum(sum)} از {faNum(21)}
        </span>
      </div>
      <ol className="relative mt-5 grid gap-3">
        <span className="absolute top-8 bottom-8 w-px bg-line" style={{ insetInlineStart: "1.7rem" }} aria-hidden />
        {STAGES.map((stage, index) => {
          const locked = index > 0 && !state.cleared.includes(index - 1);
          const cleared = state.cleared.includes(index);
          const current = !locked && !cleared;
          const Icon = ICONS[index] ?? Compass;
          return (
            <li key={stage.title}>
              <button
                type="button"
                className={`panel relative flex w-full items-center gap-3 px-3 py-3 text-start ${current ? "is-current" : ""} ${locked ? "opacity-55" : ""}`}
                onClick={() => {
                  if (locked) {
                    setNote("اول خان قبلی را فتح کن.");
                    return;
                  }
                  dispatch({ type: "goto-stage", stage: index });
                }}
              >
                <span
                  className={`grid size-12 shrink-0 place-items-center rounded-full border ${cleared ? "border-gold bg-gold text-ink" : "border-line bg-bg text-gold"} ${current ? "gate-live" : ""}`}
                >
                  {locked ? <Lock className="size-5" /> : cleared ? <Check className="size-5" /> : <Icon className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-gold">خان {ORDINALS[index]}</span>
                  <span className="font-display block text-2xl">{stage.title}</span>
                  <span className="block text-sm text-muted">{stage.epithet}</span>
                </span>
                {cleared ? <Stars n={state.stars[index] ?? 0} /> : null}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="mt-5 grid gap-3">
        <button type="button" className="ghost-btn" onClick={() => dispatch({ type: "screen", screen: "notebook" })}>
          <ScrollText className="size-5" />
          دفترچهٔ قانون‌ها
        </button>
        {state.cleared.length === 7 ? (
          <button type="button" className="gold-btn" onClick={() => dispatch({ type: "screen", screen: "victory" })}>
            <GraduationCap className="size-5" />
            گواهی پایان سفر
          </button>
        ) : null}
        {confirmReset ? (
          <div className="panel grid gap-3 px-4 py-4">
            <p className="text-sm">پیشرفت، ستاره‌ها و دفترچه پاک شود؟</p>
            <button type="button" className="gold-btn" onClick={() => dispatch({ type: "reset" })}>
              بله، سفر تازه
            </button>
            <button type="button" className="ghost-btn" onClick={() => setConfirmReset(false)}>
              نه، برگرد
            </button>
          </div>
        ) : (
          <button type="button" className="text-sm text-muted" onClick={() => setConfirmReset(true)}>
            شروع دوباره از خان اول
          </button>
        )}
      </div>
    </div>
  );
}

function Lesson({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const stage = STAGES[state.stage];
  if (!stage) return null;
  const stored = state.attempts[state.stage];
  const att = attemptOf(state);
  const failed = (stored?.mistakes ?? 0) >= 3;
  const inProgress = Boolean(stored) && !failed && (att.qIndex > 0 || att.mistakes > 0 || Boolean(att.picked));
  const cleared = state.cleared.includes(state.stage);
  let label = "آموختم؛ شروع پرسش‌ها";
  if (failed) label = "این تلاش تمام شد";
  else if (inProgress) label = `ادامه از پرسش ${faNum(att.qIndex + 1)}`;
  else if (cleared) label = "تمرین دوبارهٔ این خان";

  return (
    <div className="rise">
      <TopBar
        eyebrow={`خان ${ORDINALS[state.stage]} · ${stage.epithet}`}
        title={stage.title}
        onBack={() => dispatch({ type: "screen", screen: "map" })}
        muted={state.muted}
        onMute={() => dispatch({ type: "toggle-mute" })}
      />
      <article className="parchment mt-5 px-4 py-5">
        {stage.lesson.map((block, index) => (
          <LessonBit key={index} block={block} />
        ))}
      </article>
      <p className="mt-4 text-sm text-muted">هفت پرسش، از یادآوری آسان تا چالش آخر همین خان. سه چراغ داری.</p>
      {failed ? (
        <p className="mt-3 text-sm text-gold">سه چراغ این تلاش خاموش شده. درس را بخوان و خان را از پرسش اول از نو شروع کن.</p>
      ) : null}
      <div className="mt-4 grid gap-3">
        {failed ? (
          <button type="button" className="gold-btn" onClick={() => dispatch({ type: "restart-stage" })}>
            <RotateCcw className="size-5" />
            از نو، با چراغ‌های روشن
          </button>
        ) : (
          <button type="button" className="gold-btn" onClick={() => dispatch({ type: "start-quiz" })}>
            {label}
          </button>
        )}
        {inProgress ? (
          <button type="button" className="ghost-btn" onClick={() => dispatch({ type: "restart-stage" })}>
            <RotateCcw className="size-5" />
            از اول این خان
          </button>
        ) : null}
      </div>
    </div>
  );
}

function LessonBit({ block }: { block: LessonBlock }) {
  if (block.kind === "h") return <h2 className="font-display mt-4 text-2xl text-ink first:mt-0">{block.text}</h2>;
  if (block.kind === "math") return <Tex display source={block.latex} />;
  if (block.kind === "rule") return <p className="rule mt-3 text-sm leading-relaxed">{block.text}</p>;
  return (
    <p className="mt-2 leading-relaxed text-ink">
      <Rich text={block.text} />
    </p>
  );
}

function Quiz({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const stage = STAGES[state.stage];
  const att = attemptOf(state);
  const question = stage?.questions[att.qIndex];
  if (!stage || !question) return null;
  const order = choiceOrder((state.nonce[state.stage] ?? 1) * 10 + att.qIndex);
  return (
    <QuizCard
      key={`${state.stage}-${att.qIndex}-${state.nonce[state.stage] ?? 1}`}
      stageTitle={stage.title}
      stageIndex={state.stage}
      index={att.qIndex}
      total={stage.questions.length}
      mistakes={att.mistakes}
      picked={att.picked}
      question={question}
      order={order}
      muted={state.muted}
      onMute={() => dispatch({ type: "toggle-mute" })}
      onBack={() => dispatch({ type: "screen", screen: "lesson" })}
      onPick={(id) => {
        if (att.picked) return;
        if (id === question.answerId) playCorrect();
        else playWrong();
        dispatch({ type: "pick", id });
      }}
      onNext={() => {
        if (att.mistakes >= 3) dispatch({ type: "show-fail" });
        else if (att.qIndex >= stage.questions.length - 1) dispatch({ type: "succeed" });
        else dispatch({ type: "advance" });
      }}
    />
  );
}

function QuizCard({
  stageTitle,
  stageIndex,
  index,
  total,
  mistakes,
  picked,
  question,
  order,
  muted,
  onMute,
  onBack,
  onPick,
  onNext,
}: {
  stageTitle: string;
  stageIndex: number;
  index: number;
  total: number;
  mistakes: number;
  picked: string | null;
  question: Question;
  order: number[];
  muted: boolean;
  onMute: () => void;
  onBack: () => void;
  onPick: (id: string) => void;
  onNext: () => void;
}) {
  const [hint, setHint] = useState(false);
  const [armed, setArmed] = useState(false);
  const correct = picked === question.answerId;
  const done = picked !== null;
  const progress = ((index + (done ? 1 : 0)) / total) * 100;

  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setArmed(true), 420);
    return () => window.clearTimeout(timer);
  }, [done]);

  let nextLabel = "پرسش بعد";
  if (mistakes >= 3) nextLabel = "این خان باید از نو طی شود";
  else if (index >= total - 1) nextLabel = "گشودن دروازه";

  return (
    <div className="rise">
      <TopBar
        eyebrow={`خان ${ORDINALS[stageIndex]}`}
        title={stageTitle}
        onBack={onBack}
        muted={muted}
        onMute={onMute}
      />
      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">
          پرسش {faNum(index + 1)} از {faNum(total)}
        </p>
        <Lamps mistakes={mistakes} />
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
        <div className="h-full bg-gold" style={{ width: `${progress}%` }} />
      </div>
      <article className="parchment mt-4 px-4 py-4">
        <p className="text-sm text-ink-soft">{question.band}</p>
        <h2 className="mt-2 text-lg leading-relaxed font-semibold">
          <Rich text={question.prompt} />
        </h2>
        <div className="mt-4 grid gap-2">
          {order.map((choiceIndex) => {
            const choice = question.choices[choiceIndex];
            if (!choice) return null;
            const isRight = done && choice.id === question.answerId;
            const isWrong = done && picked === choice.id && !isRight;
            const tone = isRight ? "is-right" : isWrong ? "is-wrong" : "";
            return (
              <button
                key={choice.id}
                type="button"
                className={`choice ${tone}`}
                disabled={done}
                onClick={() => onPick(choice.id)}
              >
                <Tex source={choice.latex} />
              </button>
            );
          })}
        </div>
      </article>
      {!done ? (
        <button type="button" className="ghost-btn mt-3" onClick={() => setHint(true)} disabled={hint}>
          <Lightbulb className="size-5" />
          {hint ? "راهنما روشن است" : "چراغ راهنما"}
        </button>
      ) : null}
      {hint && !done ? <p className="panel mt-3 px-4 py-3 text-sm leading-relaxed">{question.hint}</p> : null}
      {done ? (
        <div className="mt-3 grid gap-3" aria-live="polite">
          <div className={`parchment px-4 py-4 ${correct ? "" : ""}`}>
            <p className={`font-display text-2xl ${correct ? "text-sage" : "text-cinnabar"}`}>
              {correct ? "درست است" : "این بار نه"}
            </p>
            <div className="mt-2 leading-relaxed text-ink">
              <Rich text={question.solution} />
            </div>
            <p className="rule mt-3 text-sm leading-relaxed">
              <Rich text={question.trap} />
            </p>
          </div>
          <button type="button" className="gold-btn" disabled={!armed} onClick={onNext}>
            {nextLabel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function Fail({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const stage = STAGES[state.stage];
  return (
    <div className="rise flex flex-1 flex-col">
      <TopBar
        eyebrow="چراغ‌ها خاموش شد"
        title={stage?.title ?? ""}
        muted={state.muted}
        onMute={() => dispatch({ type: "toggle-mute" })}
      />
      <GateMark className="mx-auto mt-8 h-32 text-muted" />
      <h2 className="font-display mt-4 text-center text-3xl">سه چراغ این خان خاموش شد</h2>
      <p className="mt-3 text-center leading-relaxed text-muted">
        خان {ORDINALS[state.stage]} هنوز فتح نشده. اشکالی ندارد؛ راه‌حل‌ها را دیدی. حالا درس را دوباره بخوان و از
        پرسش اول شروع کن. دفترچه پاک نمی‌شود.
      </p>
      <button type="button" className="gold-btn mt-6" onClick={() => dispatch({ type: "restart-stage" })}>
        <RotateCcw className="size-5" />
        بازگشت به آغاز خان
      </button>
      <button type="button" className="ghost-btn mt-3" onClick={() => dispatch({ type: "screen", screen: "map" })}>
        نقشهٔ سفر
      </button>
    </div>
  );
}

function Clear({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const stage = STAGES[state.stage];
  const slips = 3 - state.lastEarned;
  const line =
    slips === 0 ? "بی‌خطا. نگهبان دروازه تعظیم می‌کند." : slips === 1 ? "یک لغزش، و باز هم دروازه باز شد." : "دو لغزش. راه را پیدا کردی.";
  return (
    <div className="rise relative">
      <Confetti />
      <TopBar
        eyebrow="دروازه گشوده شد"
        title={stage?.title ?? ""}
        muted={state.muted}
        onMute={() => dispatch({ type: "toggle-mute" })}
      />
      <div className="mt-8 text-center">
        <p className="text-sm text-gold">خان {ORDINALS[state.stage]}</p>
        <h2 className="font-display mt-1 text-4xl">عبور کردی</h2>
        <div className="mt-4 flex justify-center">
          <Stars n={state.lastEarned} large />
        </div>
        <p className="mt-4 leading-relaxed">{line}</p>
        {state.lastReplay && state.lastEarned < state.lastBest ? (
          <p className="mt-2 text-sm text-muted">رکورد بهترت سر جایش ماند: {faNum(state.lastBest)} ستاره.</p>
        ) : null}
      </div>
      {!state.lastReplay && stage ? (
        <article className="parchment mt-5 px-4 py-4">
          <p className="text-sm text-ink-soft">به دفترچه اضافه شد</p>
          <p className="mt-2 leading-relaxed text-ink">{stage.notebook}</p>
        </article>
      ) : null}
      <button type="button" className="gold-btn mt-5" onClick={() => dispatch({ type: "screen", screen: "passage" })}>
        <DoorOpen className="size-5" />
        {state.stage < 6 ? "گذر به دروازهٔ بعد" : "گذر از دروازهٔ آخر"}
      </button>
    </div>
  );
}

function Passage({ stage, dispatch }: { stage: number; dispatch: Dispatch }) {
  const [moved, setMoved] = useState(false);
  const dest = stage < 6 ? stage + 1 : stage;
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMoved(true));
    playFanfare();
    return () => cancelAnimationFrame(frame);
  }, []);
  const spot = (index: number) => `calc(${6 + (index / 6) * 84}% - 0.55rem)`;
  const finished = stage >= 6;
  return (
    <div className="rise flex flex-1 flex-col">
      <p className="text-center text-sm text-gold">{finished ? "پایان سفر" : "گذر از دروازه"}</p>
      <h2 className="font-display mt-2 text-center text-4xl">
        {finished ? "هفت دروازه گشوده شد" : `خان ${ORDINALS[dest]} در پیش است`}
      </h2>
      <div dir="ltr" className="relative mt-8 h-16">
        <div className="absolute top-1/2 right-[8%] left-[8%] h-px bg-line" />
        {STAGES.map((item, index) => (
          <span
            key={item.title}
            className={`absolute top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full border text-xs ${index <= dest && moved ? "border-gold bg-gold text-ink" : "border-line bg-bg text-muted"} ${index <= stage ? "border-gold bg-gold text-ink" : ""}`}
            style={{ left: spot(index) }}
          >
            {faNum(index + 1)}
          </span>
        ))}
        <span
          className="traveler absolute top-1/2 size-4 -translate-y-6 rounded-full bg-gold"
          style={{ left: moved ? spot(dest) : spot(stage) }}
          aria-hidden
        />
      </div>
      <div className={`relative mx-auto mt-6 h-52 w-44 ${moved ? "doors-open" : ""}`}>
        <div className="absolute inset-x-3 top-0 h-28 rounded-t-full border-4 border-gold" />
        <div className="absolute inset-x-3 top-14 bottom-0 border-x-4 border-b-4 border-gold" />
        <div className="absolute inset-x-5 top-20 bottom-1 flex overflow-hidden">
          <div className="door-l h-full w-1/2" />
          <div className="door-r h-full w-1/2" />
        </div>
      </div>
      <p className="mt-4 text-center text-muted">
        {finished
          ? "فانوس از آخرین طاق گذشت. گواهی سفر آماده‌ است."
          : `فانوس از خان ${ORDINALS[stage]} به خان ${ORDINALS[dest]} می‌رود.`}
      </p>
      <button type="button" className="gold-btn mt-6" onClick={() => dispatch({ type: "passage-next" })}>
        {finished ? "دیدن گواهی" : `ورود به خان ${ORDINALS[dest]}`}
      </button>
    </div>
  );
}

function Notebook({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  return (
    <div className="rise">
      <TopBar
        eyebrow="دفترچه"
        title="قانون‌های فتح‌شده"
        onBack={() => dispatch({ type: "screen", screen: "map" })}
        muted={state.muted}
        onMute={() => dispatch({ type: "toggle-mute" })}
      />
      <p className="mt-4 text-sm text-muted">هر خان که فتح شود، قانونش اینجا مهر می‌شود.</p>
      <ol className="mt-4 grid gap-3">
        {STAGES.map((stage, index) => {
          const open = state.cleared.includes(index);
          return (
            <li key={stage.title} className={`panel px-4 py-4 ${open ? "" : "opacity-60"}`}>
              <p className="text-sm text-gold">خان {ORDINALS[index]}</p>
              <h2 className="font-display text-2xl">{stage.title}</h2>
              <p className="mt-2 text-sm leading-relaxed">{open ? stage.notebook : "این مهر بعد از فتح خان باز می‌شود."}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Victory({ state, dispatch }: { state: GameState; dispatch: Dispatch }) {
  const today = new Date().toLocaleDateString("fa-IR", { year: "numeric", month: "long", day: "numeric" });
  const sum = starTotal(state);
  return (
    <div className="rise">
      <TopBar
        eyebrow="پایان سفر"
        title="گواهی"
        onBack={() => dispatch({ type: "screen", screen: "map" })}
        muted={state.muted}
        onMute={() => dispatch({ type: "toggle-mute" })}
      />
      <article className="parchment mt-5 px-5 py-6 text-center">
        <GraduationCap className="mx-auto size-8 text-gold-deep" />
        <p className="mt-2 text-sm text-ink-soft">گواهی سفر آموزشی</p>
        <h2 className="font-display mt-1 text-4xl text-ink">هفت‌خان جبر</h2>
        <div className="gold-rule mx-auto my-4" />
        <p className="leading-relaxed text-ink">
          رهرو <span className="font-display text-2xl">{displayName(state.name)}</span> هفت دروازه را گشود و فصل جبر
          و معادله را پیمود.
        </p>
        <p className="mt-3 text-ink">
          {faNum(sum)} ستاره از {faNum(21)}
        </p>
        <ul className="mt-4 grid grid-cols-7 gap-1">
          {ORDINALS.map((label, index) => (
            <li key={label} className="grid justify-items-center gap-1">
              <span className="grid size-8 place-items-center rounded-full bg-gold text-sm text-ink">{faNum(index + 1)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-ink-soft">{today}</p>
      </article>
      <button type="button" className="gold-btn mt-5" onClick={() => dispatch({ type: "screen", screen: "map" })}>
        بازگشت به نقشه
      </button>
    </div>
  );
}

function TopBar({
  title,
  eyebrow,
  onBack,
  muted,
  onMute,
}: {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
  muted: boolean;
  onMute: () => void;
}) {
  return (
    <header className="flex items-start gap-3">
      {onBack ? (
        <button
          type="button"
          className="grid size-11 shrink-0 place-items-center rounded-full border border-line"
          onClick={onBack}
          aria-label="بازگشت"
        >
          <ChevronRight className="size-5" />
        </button>
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-gold">
          <Compass className="size-5" />
        </span>
      )}
      <div className="min-w-0 flex-1">
        {eyebrow ? <p className="text-sm text-gold">{eyebrow}</p> : null}
        <h1 className="font-display truncate text-3xl">{title}</h1>
      </div>
      <MuteButton muted={muted} onMute={onMute} />
    </header>
  );
}

function MuteButton({ muted, onMute }: { muted: boolean; onMute: () => void }) {
  return (
    <button
      type="button"
      className="grid size-11 shrink-0 place-items-center rounded-full border border-line"
      onClick={onMute}
      aria-pressed={muted}
      aria-label={muted ? "روشن کردن صدا" : "قطع صدا"}
    >
      {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
    </button>
  );
}

function Stars({ n, large = false }: { n: number; large?: boolean }) {
  const size = large ? "size-7" : "size-4";
  return (
    <span className="inline-flex gap-1" aria-label={`${faNum(n)} ستاره از ${faNum(3)}`}>
      {[0, 1, 2].map((i) => (
        <Star key={i} className={`${size} ${i < n ? "fill-gold text-gold" : "text-line"}`} />
      ))}
    </span>
  );
}

function Lamps({ mistakes }: { mistakes: number }) {
  const left = Math.max(0, 3 - mistakes);
  return (
    <span className="inline-flex items-center gap-1.5" aria-label={`${faNum(left)} چراغ مانده`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`lamp ${i < left ? "lamp-on" : "lamp-off"}`} />
      ))}
    </span>
  );
}

function Confetti() {
  return (
    <div className="confetti-layer" aria-hidden>
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="confetti"
          style={{
            left: `${(i * 7) % 100}%`,
            animationDelay: `${(i % 5) * 0.07}s`,
            background: i % 2 === 0 ? "var(--color-gold)" : "var(--color-parchment)",
          }}
        />
      ))}
    </div>
  );
}

function GateMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden>
      <path d="M16 140 V62 A44 44 0 0 1 104 62 V140" fill="none" stroke="currentColor" strokeWidth="4" />
      <path d="M16 140 H104" stroke="currentColor" strokeWidth="4" />
      <circle cx="60" cy="86" r="5" fill="currentColor" />
      <path d="M60 91 V118" stroke="currentColor" strokeWidth="2" />
      <circle cx="28" cy="22" r="1.4" fill="currentColor" />
      <circle cx="92" cy="30" r="1.2" fill="currentColor" />
      <circle cx="70" cy="14" r="1.1" fill="currentColor" />
    </svg>
  );
}

function starTotal(state: GameState) {
  return Object.values(state.stars).reduce<number>((sum, value) => sum + (value ?? 0), 0);
}
