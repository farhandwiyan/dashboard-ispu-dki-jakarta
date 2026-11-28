import React, { useEffect, useState } from 'react';
import {
  CBQ_OPTIONS,
  CbqCode,
  KPI_OPTIONS,
  KpiCode,
  L3DiagramSpec,
  L3_DIAGRAMS,
  Level3ItemResult,
  Level4TaskResult,
  PersonaCode,
  QuizSubmissionPayload,
  RespondentProfile,
  computeSusScore,
  generateRespondentId,
  getTasksForPersona,
  sanitizeText,
  shuffleArray
} from '../utils/quizConfig';
import { QuizRail } from '../components/quiz/QuizRail';
import {
  ConsentStep,
  PrintableConsent,
  ProfileStep,
  WelcomeStep
} from '../components/quiz/QuizStepsIntro';
import {
  Level3DiagramStep,
  Level3IntroStep
} from '../components/quiz/Level3Section';
import {
  Level4IntroStep,
  Level4TaskStep
} from '../components/quiz/Level4Section';
import {
  CommentStep,
  DoneStep,
  SubmitStatus,
  SusStep
} from '../components/quiz/SusAndFinishSection';

type QuizPhase =
  | 'welcome'
  | 'profile'
  | 'consent'
  | 'l3intro'
  | 'l3'
  | 'l4intro'
  | 'task'
  | 'sus'
  | 'finish'
  | 'done';

interface ActiveQuizSession {
  id: string;
  profile: RespondentProfile;
  startedAt: string;
  t0: number;
  consentAt: string;
  order: L3DiagramSpec[];
  kpiOrder: KpiCode[];
  cbqOrder: CbqCode[];
  l3: Level3ItemResult[];
  l4: Level4TaskResult[];
  sus: number[];
  comment: string;
}

const PHASE_STEP_INDEX: Record<QuizPhase, number> = {
  welcome: -1,
  profile: 0,
  consent: 1,
  l3intro: 2,
  l3: 2,
  l4intro: 3,
  task: 3,
  sus: 4,
  finish: 4,
  done: 5
};

async function submitQuizResult(
  payload: QuizSubmissionPayload
): Promise<SubmitStatus> {
  try {
    localStorage.setItem(`ispu_uji_${payload.id}`, JSON.stringify(payload));
  } catch {
    // ignore storage quota failures
  }

  try {
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) return 'fail';
    const data = (await res.json()) as { status?: string; ok?: boolean };
    if (data.status === 'not_configured') return 'not_configured';
    return data.ok ? 'ok' : 'fail';
  } catch {
    return 'fail';
  }
}

export const QuizPage: React.FC = () => {
  const params =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : new URLSearchParams();
  const rawPersona = params.get('persona')?.toUpperCase();
  const lockedPersona: PersonaCode | null =
    rawPersona === 'A' ? 'A' : rawPersona === 'B' ? 'B' : null;
  const sessionMode =
    params.get('mode')?.toLowerCase() === 'mandiri'
      ? 'Mandiri (daring)'
      : 'Tatap muka 1-on-1';

  const [phase, setPhase] = useState<QuizPhase>('welcome');
  const [session, setSession] = useState<ActiveQuizSession | null>(null);
  const [l3Index, setL3Index] = useState(0);
  const [taskIndex, setTaskIndex] = useState(0);
  const [finalPayload, setFinalPayload] = useState<QuizSubmissionPayload | null>(
    null
  );
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('sending');

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (session && phase !== 'done') {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [session, phase]);

  useEffect(() => {
    if (phase !== 'task') {
      window.scrollTo(0, 0);
    }
  }, [phase, l3Index]);

  const tasks = session ? getTasksForPersona(session.profile.persona) : [];

  const patchSession = (patch: Partial<ActiveQuizSession>) => {
    setSession((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleProfileNext = (profile: RespondentProfile) => {
    setSession((prev) => {
      const nextId =
        prev && prev.profile.persona === profile.persona
          ? prev.id
          : generateRespondentId(profile.persona);
      if (prev) {
        return { ...prev, id: nextId, profile };
      }
      return {
        id: nextId,
        profile,
        startedAt: new Date().toISOString(),
        t0: performance.now(),
        consentAt: '',
        order: shuffleArray(L3_DIAGRAMS),
        kpiOrder: shuffleArray(Object.keys(KPI_OPTIONS) as KpiCode[]),
        cbqOrder: shuffleArray(Object.keys(CBQ_OPTIONS) as CbqCode[]),
        l3: [],
        l4: [],
        sus: [],
        comment: ''
      };
    });
    setPhase('consent');
  };

  const handleFinalSend = async (commentRaw: string) => {
    if (!session) return;
    const cleanComment = sanitizeText(commentRaw, 300);
    const updatedSession = { ...session, comment: cleanComment };
    const payload: QuizSubmissionPayload = {
      version: 1,
      id: updatedSession.id,
      startedAt: updatedSession.startedAt,
      submittedAt: new Date().toISOString(),
      durationSec: Math.max(
        1,
        Math.round((performance.now() - updatedSession.t0) / 1000)
      ),
      profile: updatedSession.profile,
      consent: {
        agreed: true,
        at: updatedSession.consentAt
      },
      l3: updatedSession.l3,
      l4: updatedSession.l4,
      sus: updatedSession.sus,
      susScore: computeSusScore(updatedSession.sus) ?? 0,
      comment: cleanComment,
      device: {
        screen: `${window.screen.width}x${window.screen.height}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        userAgent: navigator.userAgent.slice(0, 160)
      }
    };

    setSession(updatedSession);
    setFinalPayload(payload);
    setSubmitStatus('sending');
    setPhase('done');
    const status = await submitQuizResult(payload);
    setSubmitStatus(status);
  };

  if (phase === 'task' && session && tasks[taskIndex]) {
    const activeTask = tasks[taskIndex];
    return (
      <Level4TaskStep
        key={activeTask.id}
        task={activeTask}
        index={taskIndex}
        total={tasks.length}
        onDone={(result) => {
          patchSession({ l4: [...session.l4, result] });
          if (taskIndex + 1 < tasks.length) {
            setTaskIndex((i) => i + 1);
          } else {
            setPhase('sus');
          }
        }}
      />
    );
  }

  return (
    <>
      <div className="no-print aqua-bento-bg min-h-screen py-5 sm:py-8 px-3 sm:px-6 lg:px-8 font-poppins">
        <div className="aqua-frame max-w-[1360px] mx-auto p-3 sm:p-5 flex flex-col lg:flex-row gap-5 items-stretch">
          <QuizRail
            currentStepIndex={PHASE_STEP_INDEX[phase]}
            respondentId={session?.id ?? null}
            persona={session?.profile.persona ?? null}
          />

          <main className="flex-1 min-w-0">
            {phase === 'welcome' && (
              <WelcomeStep onStart={() => setPhase('profile')} />
            )}

            {phase === 'profile' && (
              <ProfileStep
                initial={session?.profile ?? null}
                lockedPersona={lockedPersona}
                sessionMode={sessionMode}
                onNext={handleProfileNext}
              />
            )}

            {phase === 'consent' && session && (
              <ConsentStep
                profile={session.profile}
                onBack={() => setPhase('profile')}
                onNext={() => {
                  patchSession({ consentAt: new Date().toISOString() });
                  setPhase('l3intro');
                }}
              />
            )}

            {phase === 'l3intro' && session && (
              <Level3IntroStep
                persona={session.profile.persona}
                kpiOrder={session.kpiOrder}
                cbqOrder={session.cbqOrder}
                onNext={() => {
                  setL3Index(0);
                  setPhase('l3');
                }}
              />
            )}

            {phase === 'l3' && session && session.order[l3Index] && (
              <Level3DiagramStep
                key={session.order[l3Index].id}
                diagram={session.order[l3Index]}
                index={l3Index}
                persona={session.profile.persona}
                kpiOrder={session.kpiOrder}
                cbqOrder={session.cbqOrder}
                onDone={(itemResult) => {
                  patchSession({ l3: [...session.l3, itemResult] });
                  if (l3Index + 1 < session.order.length) {
                    setL3Index((i) => i + 1);
                  } else {
                    setPhase('l4intro');
                  }
                }}
              />
            )}

            {phase === 'l4intro' && session && (
              <Level4IntroStep
                persona={session.profile.persona}
                tasks={tasks}
                onNext={() => {
                  setTaskIndex(0);
                  setPhase('task');
                }}
              />
            )}

            {phase === 'sus' && (
              <SusStep
                onNext={(sus) => {
                  patchSession({ sus });
                  setPhase('finish');
                }}
              />
            )}

            {phase === 'finish' && <CommentStep onSend={handleFinalSend} />}

            {phase === 'done' && finalPayload && (
              <DoneStep payload={finalPayload} status={submitStatus} />
            )}
          </main>
        </div>
      </div>

      {session?.consentAt && (
        <PrintableConsent
          respondentId={session.id}
          profile={session.profile}
          consentAt={session.consentAt}
        />
      )}
    </>
  );
};
