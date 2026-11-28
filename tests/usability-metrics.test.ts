import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CbqCode, KpiCode, QuizSubmissionPayload } from '../src/utils/quizConfig';
import {
  computeFleissKappa,
  computeAggregateMetrics,
  generateExcelCsv
} from '../src/utils/usabilityMetrics';

function makePayload(
  id: string,
  persona: 'A' | 'B',
  cbqs: [CbqCode, CbqCode, CbqCode],
  opts?: {
    kpis?: [KpiCode, KpiCode, KpiCode];
    latencies?: [number, number, number];
    confidences?: [number, number, number];
    susScore?: number;
    l4?: QuizSubmissionPayload['l4'];
    comment?: string;
  }
): QuizSubmissionPayload {
  const kpis = opts?.kpis ?? ['KPI-1', 'KPI-2', 'KPI-3'];
  const latencies = opts?.latencies ?? [5, 6, 7];
  const confidences = opts?.confidences ?? [4, 4, 4];
  const truths: Array<{ d: 'D1' | 'D2' | 'D3'; k: KpiCode; c: CbqCode }> = [
    { d: 'D1', k: 'KPI-1', c: 'CBQ-1' },
    { d: 'D2', k: 'KPI-2', c: 'CBQ-2' },
    { d: 'D3', k: 'KPI-3', c: 'CBQ-3' }
  ];

  return {
    version: 1,
    id,
    startedAt: '2026-11-28T04:00:00.000Z',
    submittedAt: '2026-11-28T04:05:00.000Z',
    durationSec: 250,
    profile: {
      name: `Responden ${id}`,
      persona,
      age: '20–29',
      literacy: 4,
      mode: 'Tatap muka 1-on-1'
    },
    consent: { agreed: true, at: '2026-11-28T04:00:10.000Z' },
    l3: truths.map((t, idx) => {
      const kpiOk = kpis[idx] === t.k;
      const cbqOk = cbqs[idx] === t.c;
      const e2e = kpiOk && cbqOk;
      return {
        diagram: t.d,
        order: idx + 1,
        kpi: kpis[idx],
        cbq: cbqs[idx],
        kpiOk,
        cbqOk,
        e2e,
        latency: latencies[idx],
        confidence: confidences[idx],
        lucky: e2e && confidences[idx] <= 2
      };
    }),
    l4: opts?.l4 ?? [
      {
        task: persona === 'A' ? 'A1' : 'B1',
        order: 1,
        success: true,
        gaveUp: false,
        time: 20,
        wrongSubmits: 0,
        clicks: 4,
        deadClicks: 0,
        filterChanges: 1,
        crossfilter: true,
        resetUsed: false,
        answers: {},
        log: ''
      },
      {
        task: persona === 'A' ? 'A2' : 'B2',
        order: 2,
        success: true,
        gaveUp: false,
        time: 24,
        wrongSubmits: 1,
        clicks: 5,
        deadClicks: 1,
        filterChanges: 1,
        crossfilter: null,
        resetUsed: persona === 'B',
        answers: {},
        log: ''
      }
    ],
    sus: [4, 2, 4, 2, 4, 2, 4, 2, 4, 2],
    susScore: opts?.susScore ?? 75,
    comment: opts?.comment ?? ''
  };
}

describe('usabilityMetrics & Fleiss Kappa', () => {
  it('computes Fleiss Kappa = 1.0 when all raters agree on ground truth', () => {
    const data = [
      makePayload('A-1', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3']),
      makePayload('A-2', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3']),
      makePayload('B-1', 'B', ['CBQ-1', 'CBQ-2', 'CBQ-3']),
      makePayload('B-2', 'B', ['CBQ-1', 'CBQ-2', 'CBQ-3'])
    ];

    const fk = computeFleissKappa(data);
    assert.equal(fk.nRaters, 4);
    assert.ok(Math.abs((fk.kappa ?? 0) - 1) < 1e-9);
    assert.ok(Math.abs((fk.pBar ?? 0) - 1) < 1e-9);
  });

  it('matches hand-calculated Fleiss Kappa (23/47) for mixed 4-rater matrix', () => {
    const data = [
      makePayload('A-1', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3']),
      makePayload('A-2', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3']),
      makePayload('B-1', 'B', ['CBQ-1', 'CBQ-2', 'CBQ-3']),
      makePayload('B-2', 'B', ['CBQ-2', 'CBQ-2', 'CBQ-1'])
    ];

    const fk = computeFleissKappa(data);
    assert.ok(Math.abs((fk.pBar ?? 0) - 2 / 3) < 1e-6);
    assert.ok(Math.abs((fk.peBar ?? 0) - 25 / 72) < 1e-6);
    assert.ok(Math.abs((fk.kappa ?? 0) - 23 / 47) < 1e-6);
    assert.equal(fk.rows[0].majorityCategory, 'CBQ-1');
    assert.equal(fk.rows[0].majorityCount, 3);
    assert.equal(fk.rows[0].majorityPercent, 75);
  });

  it('handles empty, single-rater, and degenerate Pe=1 cases without NaN', () => {
    const emptyFk = computeFleissKappa([]);
    assert.equal(emptyFk.kappa, null);

    const singleFk = computeFleissKappa([
      makePayload('A-1', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3'])
    ]);
    assert.equal(singleFk.kappa, null);

    const allSameCat = [
      makePayload('A-1', 'A', ['CBQ-1', 'CBQ-1', 'CBQ-1']),
      makePayload('A-2', 'A', ['CBQ-1', 'CBQ-1', 'CBQ-1'])
    ];
    const degFk = computeFleissKappa(allSameCat);
    assert.equal(degFk.kappa, 1);
  });

  it('computes aggregate metrics, lucky guesses, time-on-task split, error rate, and diagnosis', () => {
    const p1 = makePayload('A-1', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3'], {
      confidences: [2, 5, 5], // D1 is a lucky guess (e2e true + conf <= 2)
      latencies: [4, 8, 12],
      susScore: 80,
      l4: [
        {
          task: 'A1',
          order: 1,
          success: true,
          gaveUp: false,
          time: 18,
          wrongSubmits: 0,
          clicks: 3,
          deadClicks: 0,
          filterChanges: 1,
          crossfilter: true,
          resetUsed: false,
          answers: {},
          log: ''
        },
        {
          task: 'A2',
          order: 2,
          success: false,
          gaveUp: true,
          time: 60,
          wrongSubmits: 2,
          clicks: 8,
          deadClicks: 1,
          filterChanges: 0,
          crossfilter: null,
          resetUsed: false,
          answers: {},
          log: ''
        }
      ]
    });
    const p2 = makePayload('B-1', 'B', ['CBQ-2', 'CBQ-2', 'CBQ-3'], {
      kpis: ['KPI-2', 'KPI-2', 'KPI-3'],
      confidences: [4, 4, 4],
      latencies: [6, 10, 8],
      susScore: 70
    });

    const report = computeAggregateMetrics([p1, p2]);
    assert.equal(report.total.count, 2);
    assert.equal(report.personaA.count, 1);
    assert.equal(report.personaB.count, 1);
    assert.equal(report.total.luckyGuessCount, 1);
    assert.equal(report.total.accE2E, (5 / 6) * 100);
    assert.equal(report.total.completionRate, 75);
    assert.equal(report.total.meanTimeSuccess, (18 + 20 + 24) / 3);
    assert.equal(report.total.meanTimeAll, (18 + 60 + 20 + 24) / 4);
    assert.equal(report.total.meanWrongSubmits, (0 + 2 + 0 + 1) / 4);
    assert.equal(report.total.meanDeadClicks, (0 + 1 + 0 + 1) / 4);
    assert.equal(report.total.meanErrorRate, (0 + 3 + 0 + 2) / 4);
    assert.equal(report.total.meanSus, 75);
    assert.ok(report.diagnosis.some((d) => d.diagram === 'D1'));
  });

  it('generates UTF-8 BOM CSV with escaped values and all practicum report sections', () => {
    const p1 = makePayload('A-1', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3'], {
      comment: 'Bagian "peta", butuh label'
    });
    const csv = generateExcelCsv([p1]);
    assert.ok(csv.startsWith('\uFEFF'));
    assert.match(csv, /"Bagian ""peta"", butuh label"/);
    assert.match(csv, /MATRIKS FLEISS' KAPPA/);
    assert.match(csv, /KOMPARASI ANTAR PERSONA/);
    assert.match(csv, /LOG LEVEL 3/);
    assert.match(csv, /LOG LEVEL 4/);
  });

  it('diagnoses every Level 4 task below 90% completion even when another task has higher errorRate', () => {
    const p1 = makePayload('A-1', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3'], {
      l4: [
        {
          task: 'A1',
          order: 1,
          success: false,
          gaveUp: true,
          time: 40,
          wrongSubmits: 0,
          clicks: 2,
          deadClicks: 0,
          filterChanges: 0,
          crossfilter: false,
          resetUsed: false,
          answers: {},
          log: ''
        },
        {
          task: 'A2',
          order: 2,
          success: true,
          gaveUp: false,
          time: 20,
          wrongSubmits: 0,
          clicks: 3,
          deadClicks: 1,
          filterChanges: 0,
          crossfilter: null,
          resetUsed: false,
          answers: {},
          log: ''
        }
      ]
    });
    const p2 = makePayload('A-2', 'A', ['CBQ-1', 'CBQ-2', 'CBQ-3'], {
      l4: [
        {
          task: 'A1',
          order: 1,
          success: false,
          gaveUp: true,
          time: 45,
          wrongSubmits: 0,
          clicks: 2,
          deadClicks: 0,
          filterChanges: 0,
          crossfilter: false,
          resetUsed: false,
          answers: {},
          log: ''
        },
        {
          task: 'A2',
          order: 2,
          success: true,
          gaveUp: false,
          time: 18,
          wrongSubmits: 0,
          clicks: 2,
          deadClicks: 0,
          filterChanges: 0,
          crossfilter: null,
          resetUsed: false,
          answers: {},
          log: ''
        }
      ]
    });

    const report = computeAggregateMetrics([p1, p2]);
    assert.ok(
      report.diagnosis.some((d) => d.task === 'A1'),
      'Expected Task A1 (0% completion) to be diagnosed even with 0 errorRate'
    );
  });
});
