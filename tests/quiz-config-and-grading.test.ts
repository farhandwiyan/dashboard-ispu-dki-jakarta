import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  L3_DIAGRAMS,
  L4_TASKS,
  KPI_OPTIONS,
  CBQ_OPTIONS,
  SUS_STATEMENTS,
  getTasksForPersona,
  parseNumericInput,
  checkFieldAnswer,
  computeSusScore,
  getSusGrade,
  generateRespondentId,
  shuffleArray,
  sanitizeText,
  formatSummaryText,
  getBlindedBarLabel,
  type QuizSubmissionPayload
} from '../src/utils/quizConfig';

describe('quizConfig domain items & ordering', () => {
  it('defines 3 blinded diagrams, 3 KPIs, 3 CBQs, 10 SUS statements, and 2 tasks per persona', () => {
    assert.equal(L3_DIAGRAMS.length, 3);
    assert.equal(Object.keys(KPI_OPTIONS).length, 3);
    assert.equal(Object.keys(CBQ_OPTIONS).length, 3);
    assert.equal(SUS_STATEMENTS.length, 10);
    assert.equal(getTasksForPersona('A').map((t) => t.id).join(','), 'A1,A2');
    assert.equal(getTasksForPersona('B').map((t) => t.id).join(','), 'B1,B2');
    assert.equal(L4_TASKS.length, 4);
  });

  it('parses decimal inputs with Indonesian comma or dot and optional unit', () => {
    assert.equal(parseNumericInput('101,4'), 101.4);
    assert.equal(parseNumericInput('72.45 ISPU'), 72.45);
    assert.equal(parseNumericInput('71.4%'), 71.4);
    assert.equal(parseNumericInput('abc'), null);
    assert.equal(parseNumericInput(''), null);
  });

  it('validates Task A1 and B1 field answers including numeric tolerances', () => {
    const taskA1 = L4_TASKS.find((t) => t.id === 'A1')!;
    const fStation = taskA1.fields.find((f) => f.key === 'stasiun')!;
    const fMonth = taskA1.fields.find((f) => f.key === 'bulan_puncak')!;
    const fPeakVal = taskA1.fields.find((f) => f.key === 'nilai_puncak')!;

    assert.equal(checkFieldAnswer(fStation, 'DKI5 (Kebon Jeruk)'), true);
    assert.equal(checkFieldAnswer(fStation, 'DKI1 (Bundaran HI)'), false);
    assert.equal(checkFieldAnswer(fMonth, 'Juni 2025'), true);
    assert.equal(checkFieldAnswer(fPeakVal, '101,4'), true);
    assert.equal(checkFieldAnswer(fPeakVal, '101.37'), true);
    assert.equal(checkFieldAnswer(fPeakVal, '94.8'), false);

    const taskB1 = L4_TASKS.find((t) => t.id === 'B1')!;
    const fMeanB1 = taskB1.fields.find((f) => f.key === 'mean_stasiun')!;
    assert.equal(checkFieldAnswer(fMeanB1, '72,5'), true);
    assert.equal(checkFieldAnswer(fMeanB1, '72.45'), true);
    assert.equal(checkFieldAnswer(fMeanB1, '72.4'), true);
    assert.equal(checkFieldAnswer(fMeanB1, '70.8'), false);
  });

  it('computes SUS scores accurately and rejects incomplete arrays', () => {
    assert.equal(computeSusScore([5, 1, 5, 1, 5, 1, 5, 1, 5, 1]), 100);
    assert.equal(computeSusScore([1, 5, 1, 5, 1, 5, 1, 5, 1, 5]), 0);
    assert.equal(computeSusScore([3, 3, 3, 3, 3, 3, 3, 3, 3, 3]), 50);
    assert.equal(computeSusScore([5, 5, 5, 5, 5, 5, 5, 5, 5, 5]), 50);
    assert.equal(computeSusScore([4, 2, 4, 2, 4, 2, 4, 2, 4]), null);
    assert.equal(computeSusScore([4, 2, 0, 2, 4, 2, 4, 2, 4, 2]), null);

    assert.equal(getSusGrade(85).grade, 'A');
    assert.equal(getSusGrade(75).grade, 'B');
    assert.equal(getSusGrade(69).grade, 'C');
    assert.equal(getSusGrade(55).grade, 'D');
    assert.equal(getSusGrade(40).grade, 'F');
  });

  it('generates respondent IDs, deterministic shuffles, sanitized text, and summary text', () => {
    assert.match(generateRespondentId('A', () => 0.25), /^A-[A-Z2-9]{4}$/);
    assert.match(generateRespondentId('B', () => 0.75), /^B-[A-Z2-9]{4}$/);
    assert.deepEqual(shuffleArray([1, 2, 3], () => 0).sort(), [1, 2, 3]);
    assert.equal(sanitizeText('  halo\t\ndunia | test;ok  ', 20), 'halo dunia test ok');

    const samplePayload: QuizSubmissionPayload = {
      version: 1,
      id: 'A-9K2M',
      startedAt: '2026-11-28T04:00:00.000Z',
      submittedAt: '2026-11-28T04:05:00.000Z',
      durationSec: 300,
      profile: {
        name: 'Andi',
        persona: 'A',
        age: '20–29',
        literacy: 4,
        mode: 'Tatap muka 1-on-1'
      },
      consent: { agreed: true, at: '2026-11-28T04:00:10.000Z' },
      l3: [
        {
          diagram: 'D1',
          order: 1,
          kpi: 'KPI-1',
          cbq: 'CBQ-1',
          kpiOk: true,
          cbqOk: true,
          e2e: true,
          latency: 4.5,
          confidence: 5,
          lucky: false
        }
      ],
      l4: [
        {
          task: 'A1',
          order: 1,
          success: true,
          gaveUp: false,
          time: 18.2,
          wrongSubmits: 0,
          clicks: 4,
          deadClicks: 0,
          filterChanges: 1,
          crossfilter: true,
          resetUsed: false,
          answers: { stasiun: 'DKI5 (Kebon Jeruk)' },
          log: '2.1s klik DKI5'
        }
      ],
      sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2],
      susScore: 75,
      comment: 'Jelas'
    };

    const summary = formatSummaryText(samplePayload);
    assert.match(summary, /A-9K2M/);
    assert.match(summary, /\[L3\];D1/);
    assert.match(summary, /\[L4\];A1/);
    assert.match(summary, /\[SUS\];.*skor 75/);
  });

  it('provides neutral blinded bar labels without KPI/CBQ keywords', () => {
    const labels = [0, 1, 2, 3, 4].map((i) => getBlindedBarLabel(i));
    assert.deepEqual(labels, ['Baris A', 'Baris B', 'Baris C', 'Baris D', 'Baris E']);
    for (const lbl of labels) {
      assert.doesNotMatch(lbl, /titik pantau|ispu|dki/i);
    }
  });
});
