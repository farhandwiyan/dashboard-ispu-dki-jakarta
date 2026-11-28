import {
  CBQ_OPTIONS,
  CbqCode,
  DiagramId,
  L3_DIAGRAMS,
  QuizSubmissionPayload,
  TaskId,
  getSusGrade
} from './quizConfig';

const CBQ_CODES: CbqCode[] = ['CBQ-1', 'CBQ-2', 'CBQ-3'];

export interface FleissDiagramRow {
  diagram: DiagramId;
  idiom: string;
  groundTruthCbq: CbqCode;
  counts: Record<CbqCode, number>;
  total: number;
  pi: number | null;
  majorityCategory: CbqCode | null;
  majorityCount: number;
  majorityPercent: number;
  matchesTruth: boolean;
  e2eRate: number;
  avgLatency: number;
  avgConfidence: number;
  luckyCount: number;
}

export interface FleissKappaResult {
  nRaters: number;
  rows: FleissDiagramRow[];
  pBar: number | null;
  peBar: number | null;
  kappa: number | null;
}

export interface GroupUsabilityMetrics {
  count: number;
  accE2E: number;
  latencyMean: number;
  latencySd: number;
  confidenceMean: number;
  luckyGuessCount: number;
  completionRate: number;
  meanTimeSuccess: number;
  meanTimeAll: number;
  meanWrongSubmits: number;
  meanDeadClicks: number;
  meanErrorRate: number;
  meanSus: number;
  susGrade: { grade: string; label: string };
  fleissKappa: FleissKappaResult;
}

export interface DiagnosisItem {
  severity: 'critical' | 'warning' | 'ok';
  diagram?: DiagramId;
  task?: TaskId;
  title: string;
  detail: string;
  recommendation: string;
}

export interface AggregateUsabilityReport {
  total: GroupUsabilityMetrics;
  personaA: GroupUsabilityMetrics;
  personaB: GroupUsabilityMetrics;
  diagnosis: DiagnosisItem[];
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function sampleSd(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance =
    values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function computeFleissKappa(
  responses: QuizSubmissionPayload[]
): FleissKappaResult {
  const nRaters = responses.length;

  const rows: FleissDiagramRow[] = L3_DIAGRAMS.map((spec) => {
    const counts: Record<CbqCode, number> = {
      'CBQ-1': 0,
      'CBQ-2': 0,
      'CBQ-3': 0
    };
    const itemsForDiagram = responses
      .map((r) => r.l3.find((x) => x.diagram === spec.id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    for (const item of itemsForDiagram) {
      if (item.cbq in counts) {
        counts[item.cbq]++;
      }
    }

    const total = itemsForDiagram.length;
    let pi: number | null = null;
    if (total >= 2) {
      const sumPairs = CBQ_CODES.reduce(
        (acc, code) => acc + counts[code] * (counts[code] - 1),
        0
      );
      pi = sumPairs / (total * (total - 1));
    }

    let majorityCategory: CbqCode | null = null;
    let majorityCount = 0;
    for (const code of CBQ_CODES) {
      if (counts[code] > majorityCount) {
        majorityCount = counts[code];
        majorityCategory = code;
      }
    }

    const majorityPercent = total > 0 ? (majorityCount / total) * 100 : 0;
    const e2eOk = itemsForDiagram.filter((x) => x.e2e).length;

    return {
      diagram: spec.id,
      idiom: spec.idiom,
      groundTruthCbq: spec.key.cbq,
      counts,
      total,
      pi,
      majorityCategory,
      majorityCount,
      majorityPercent,
      matchesTruth: majorityCategory === spec.key.cbq && total > 0,
      e2eRate: total > 0 ? (e2eOk / total) * 100 : 0,
      avgLatency: mean(itemsForDiagram.map((x) => x.latency)),
      avgConfidence: mean(itemsForDiagram.map((x) => x.confidence)),
      luckyCount: itemsForDiagram.filter((x) => x.lucky).length
    };
  });

  const validRows = rows.filter((r) => r.pi !== null && r.total >= 2);
  if (nRaters < 2 || validRows.length === 0) {
    return { nRaters, rows, pBar: null, peBar: null, kappa: null };
  }

  const pBar = mean(validRows.map((r) => r.pi as number));
  const grandTotalRatings = validRows.reduce((acc, r) => acc + r.total, 0);
  if (grandTotalRatings === 0) {
    return { nRaters, rows, pBar: null, peBar: null, kappa: null };
  }

  const peBar = CBQ_CODES.reduce((acc, code) => {
    const colSum = validRows.reduce((s, r) => s + r.counts[code], 0);
    const pj = colSum / grandTotalRatings;
    return acc + pj * pj;
  }, 0);

  let kappa: number;
  if (Math.abs(1 - peBar) < 1e-12) {
    kappa = 1;
  } else {
    kappa = (pBar - peBar) / (1 - peBar);
  }

  return { nRaters, rows, pBar, peBar, kappa };
}

function computeGroupMetrics(
  responses: QuizSubmissionPayload[]
): GroupUsabilityMetrics {
  const allL3 = responses.flatMap((r) => r.l3);
  const allL4 = responses.flatMap((r) => r.l4);
  const l4Success = allL4.filter((t) => t.success && !t.gaveUp);
  const latencies = allL3.map((x) => x.latency);
  const meanSusVal = mean(responses.map((r) => r.susScore));

  return {
    count: responses.length,
    accE2E:
      allL3.length > 0
        ? (allL3.filter((x) => x.e2e).length / allL3.length) * 100
        : 0,
    latencyMean: mean(latencies),
    latencySd: sampleSd(latencies),
    confidenceMean: mean(allL3.map((x) => x.confidence)),
    luckyGuessCount: allL3.filter((x) => x.lucky).length,
    completionRate:
      allL4.length > 0 ? (l4Success.length / allL4.length) * 100 : 0,
    meanTimeSuccess: mean(l4Success.map((t) => t.time)),
    meanTimeAll: mean(allL4.map((t) => t.time)),
    meanWrongSubmits: mean(allL4.map((t) => t.wrongSubmits)),
    meanDeadClicks: mean(allL4.map((t) => t.deadClicks)),
    meanErrorRate: mean(allL4.map((t) => t.wrongSubmits + t.deadClicks)),
    meanSus: meanSusVal,
    susGrade: getSusGrade(meanSusVal),
    fleissKappa: computeFleissKappa(responses)
  };
}

function diagnoseIssues(
  total: GroupUsabilityMetrics,
  personaA: GroupUsabilityMetrics,
  personaB: GroupUsabilityMetrics,
  responses: QuizSubmissionPayload[]
): DiagnosisItem[] {
  if (responses.length === 0) return [];

  const items: DiagnosisItem[] = [];
  const rows = total.fleissKappa.rows;

  for (const row of rows) {
    if (!row.matchesTruth || row.majorityPercent < 85 || row.e2eRate < 85) {
      const severity: DiagnosisItem['severity'] = !row.matchesTruth
        ? 'critical'
        : 'warning';
      const defaultRec =
        row.diagram === 'D1'
          ? 'Perjelas legenda kepekatan warna koroplet dan beri label batas kategori nilai ISPU.'
          : row.diagram === 'D2'
          ? 'Pertegas label sumbu waktu/ISPU, garis ambang batas, dan penanda puncak bulanan.'
          : 'Perjelas judul metrik pada diagram batang peringkat dan lengkapi keterangan sumbu X.';

      items.push({
        severity,
        diagram: row.diagram,
        title: `${row.diagram} (${row.idiom}) di bawah target validasi Level 3`,
        detail: `Modus ${row.majorityCategory ?? '-'} (${row.majorityPercent.toFixed(
          1
        )}% vs kunci ${row.groundTruthCbq}), Acc_E2E ${row.e2eRate.toFixed(
          1
        )}%, rata-rata keyakinan ${row.avgConfidence.toFixed(2)}/5.`,
        recommendation: defaultRec
      });
    }
  }

  if (
    total.fleissKappa.kappa !== null &&
    total.fleissKappa.kappa < 0.75
  ) {
    const lowestPiRow = [...rows]
      .filter((r) => r.pi !== null)
      .sort((a, b) => (a.pi ?? 1) - (b.pi ?? 1))[0];
    items.push({
      severity: 'warning',
      diagram: lowestPiRow?.diagram,
      title: `Reliabilitas Fleiss' Kappa Total (${total.fleissKappa.kappa.toFixed(
        2
      )}) di bawah target ≥ 0.75`,
      detail: lowestPiRow
        ? `Kesepakatan terendah terjadi pada ${lowestPiRow.diagram} (P_i = ${(
            lowestPiRow.pi ?? 0
          ).toFixed(2)}).`
        : 'Terdapat variasi interpretasi antar responden.',
      recommendation:
        'Kurangi ambiguitas visual pada komponen dengan P_i terendah agar operator maupun warga menangkap pesan yang sama.'
    });
  }

  const allL4 = responses.flatMap((r) => r.l4);
  const byTask = new Map<TaskId, typeof allL4>();
  for (const t of allL4) {
    const list = byTask.get(t.task) ?? [];
    list.push(t);
    byTask.set(t.task, list);
  }
  const failingTasks: Array<{
    task: TaskId;
    errorRate: number;
    completion: number;
  }> = [];
  for (const [taskId, list] of byTask.entries()) {
    const err = mean(list.map((t) => t.wrongSubmits + t.deadClicks));
    const comp =
      (list.filter((t) => t.success && !t.gaveUp).length / list.length) * 100;
    if (comp < 90 || err > 0.5) {
      failingTasks.push({ task: taskId, errorRate: err, completion: comp });
    }
  }

  failingTasks.sort(
    (a, b) => a.completion - b.completion || b.errorRate - a.errorRate
  );

  for (const t of failingTasks) {
    items.push({
      severity: t.completion < 90 ? 'critical' : 'warning',
      task: t.task,
      title: `Hambatan interaksi pada Task ${t.task}`,
      detail: `Tingkat keberhasilan ${t.completion.toFixed(
        1
      )}%, rata-rata error & dead-click ${t.errorRate.toFixed(2)} per sesi.`,
      recommendation:
        t.task === 'B2'
          ? 'Buat tombol Reset Filter lebih kontras dan lengkapi label penanda filter aktif.'
          : 'Tambahkan petunjuk visual klik peta/pencarian untuk memicu cross-filter secara lebih intuitif.'
    });
  }

  if (personaA.count > 0 && personaB.count > 0) {
    const gapE2E = Math.abs(personaA.accE2E - personaB.accE2E);
    if (gapE2E >= 15) {
      items.push({
        severity: 'warning',
        title: `Kesenjangan literasi visual antar persona (${gapE2E.toFixed(1)} poin)`,
        detail: `Acc_E2E Operator Internal ${personaA.accE2E.toFixed(
          1
        )}% vs Warga Publik ${personaB.accE2E.toFixed(1)}%.`,
        recommendation:
          'Sederhanakan istilah teknis dan perjelas narasi ringkas pada tooltip serta kartu metrik untuk pengguna publik.'
      });
    }
  }

  if (items.length === 0) {
    items.push({
      severity: 'ok',
      title: 'Seluruh indikator Level 3 dan Level 4 memenuhi target kelulusan',
      detail: `Acc_E2E ${total.accE2E.toFixed(1)}%, Completion ${total.completionRate.toFixed(
        1
      )}%, SUS ${total.meanSus.toFixed(1)} (${total.susGrade.grade}).`,
      recommendation:
        'Pertahankan hierarki 3 zona Aqua Bento dan pantau konsistensi skor saat jumlah responden mencapai N = 20.'
    });
  }

  return items;
}

export function computeAggregateMetrics(
  responses: QuizSubmissionPayload[]
): AggregateUsabilityReport {
  const personaAResponses = responses.filter((r) => r.profile.persona === 'A');
  const personaBResponses = responses.filter((r) => r.profile.persona === 'B');

  const total = computeGroupMetrics(responses);
  const personaA = computeGroupMetrics(personaAResponses);
  const personaB = computeGroupMetrics(personaBResponses);
  const diagnosis = diagnoseIssues(total, personaA, personaB, responses);

  return { total, personaA, personaB, diagnosis };
}

function csvCell(val: string | number | boolean | null | undefined): string {
  const raw = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
}

function csvRow(cells: Array<string | number | boolean | null | undefined>): string {
  return cells.map(csvCell).join(',');
}

export function generateExcelCsv(responses: QuizSubmissionPayload[]): string {
  const report = computeAggregateMetrics(responses);
  const lines: string[] = [];

  lines.push(csvRow(['REKAPITULASI USABILITY TESTING DASHBOARD ISPU DKI JAKARTA']));
  lines.push(csvRow(['Tanggal Ekspor', new Date().toISOString(), 'Total Responden', responses.length]));
  lines.push('');

  lines.push(csvRow(['KOMPARASI ANTAR PERSONA (LEVEL 3 & LEVEL 4)']));
  lines.push(
    csvRow([
      'Metrik',
      'Target Kelulusan',
      'Total (N)',
      'Persona A (Operator Internal)',
      'Persona B (Warga Publik)'
    ])
  );
  const groups = [report.total, report.personaA, report.personaB] as const;
  lines.push(csvRow(['Jumlah Responden', 'N = 20 (10 A + 10 B)', ...groups.map((g) => g.count)]));
  lines.push(csvRow(['E2E Chain Accuracy (%)', '>= 85%', ...groups.map((g) => g.accE2E.toFixed(2))]));
  lines.push(
    csvRow([
      'Decode Latency Mean ± SD (dtk)',
      '<= 10 dtk',
      ...groups.map((g) => `${g.latencyMean.toFixed(2)} ± ${g.latencySd.toFixed(2)}`)
    ])
  );
  lines.push(
    csvRow([
      "Fleiss' Kappa (κ)",
      '>= 0.75',
      ...groups.map((g) =>
        g.fleissKappa.kappa !== null ? g.fleissKappa.kappa.toFixed(4) : 'N/A (n<2)'
      )
    ])
  );
  lines.push(
    csvRow(['Confidence Score Mean (1-5)', '-', ...groups.map((g) => g.confidenceMean.toFixed(2))])
  );
  lines.push(
    csvRow(['Anomali Lucky Guess (E2E & Conf<=2)', '0', ...groups.map((g) => g.luckyGuessCount)])
  );
  lines.push(
    csvRow(['Task Completion Rate (%)', '>= 90%', ...groups.map((g) => g.completionRate.toFixed(2))])
  );
  lines.push(
    csvRow([
      'Time-on-Task Mean Sukses (dtk)',
      '<= 30 dtk',
      ...groups.map((g) => g.meanTimeSuccess.toFixed(2))
    ])
  );
  lines.push(
    csvRow([
      'Time-on-Task Mean Semua Percobaan (dtk)',
      '-',
      ...groups.map((g) => g.meanTimeAll.toFixed(2))
    ])
  );
  lines.push(
    csvRow([
      'Mean Error Rate (WrongSubmits + DeadClicks)',
      '-',
      ...groups.map((g) => g.meanErrorRate.toFixed(2))
    ])
  );
  lines.push(
    csvRow(['Mean Wrong Submits / Task', '-', ...groups.map((g) => g.meanWrongSubmits.toFixed(2))])
  );
  lines.push(
    csvRow(['Mean Dead Clicks / Task', '-', ...groups.map((g) => g.meanDeadClicks.toFixed(2))])
  );
  lines.push(
    csvRow([
      'System Usability Scale (SUS)',
      '>= 75 (Grade B)',
      ...groups.map((g) => `${g.meanSus.toFixed(1)} (${g.susGrade.grade})`)
    ])
  );
  lines.push('');

  const addMatrixBlock = (label: string, fk: FleissKappaResult) => {
    lines.push(csvRow([`MATRIKS FLEISS' KAPPA — ${label}`]));
    lines.push(
      csvRow([
        'Diagram',
        'Idiom',
        `CBQ-1 (${CBQ_OPTIONS['CBQ-1'].tag})`,
        `CBQ-2 (${CBQ_OPTIONS['CBQ-2'].tag})`,
        `CBQ-3 (${CBQ_OPTIONS['CBQ-3'].tag})`,
        'Total',
        'P_i',
        'Modus (Majority Vote)',
        'Modus (%)',
        'Kunci (Ground Truth)',
        'Cocok Kunci?',
        'Acc_E2E (%)',
        'Mean Latency (dtk)',
        'Mean Confidence',
        'Lucky Guess'
      ])
    );
    for (const r of fk.rows) {
      lines.push(
        csvRow([
          r.diagram,
          r.idiom,
          r.counts['CBQ-1'],
          r.counts['CBQ-2'],
          r.counts['CBQ-3'],
          r.total,
          r.pi !== null ? r.pi.toFixed(4) : 'N/A',
          r.majorityCategory ?? '-',
          r.majorityPercent.toFixed(1),
          r.groundTruthCbq,
          r.matchesTruth ? 'YA' : 'TIDAK',
          r.e2eRate.toFixed(1),
          r.avgLatency.toFixed(2),
          r.avgConfidence.toFixed(2),
          r.luckyCount
        ])
      );
    }
    lines.push(
      csvRow([
        'Ringkasan Kappa',
        `n=${fk.nRaters}`,
        'P_bar',
        fk.pBar !== null ? fk.pBar.toFixed(4) : 'N/A',
        'Pe_bar',
        fk.peBar !== null ? fk.peBar.toFixed(4) : 'N/A',
        'Kappa (κ)',
        fk.kappa !== null ? fk.kappa.toFixed(4) : 'N/A'
      ])
    );
    lines.push('');
  };

  addMatrixBlock('TOTAL RESPONDEN', report.total.fleissKappa);
  addMatrixBlock('PERSONA A (OPERATOR INTERNAL)', report.personaA.fleissKappa);
  addMatrixBlock('PERSONA B (WARGA PUBLIK)', report.personaB.fleissKappa);

  lines.push(csvRow(['REKAP RESPONDEN MENTAH']));
  lines.push(
    csvRow([
      'Kode',
      'Waktu Submit',
      'Nama',
      'Persona',
      'Usia',
      'Literasi (1-5)',
      'Mode',
      'Durasi Sesi (dtk)',
      'Acc_E2E (%)',
      'Mean Latency (dtk)',
      'Task Sukses',
      'Skor SUS',
      'Grade SUS',
      'Saran / Catatan'
    ])
  );
  for (const r of responses) {
    const e2ePct =
      r.l3.length > 0
        ? ((r.l3.filter((x) => x.e2e).length / r.l3.length) * 100).toFixed(1)
        : '0.0';
    const latAvg = mean(r.l3.map((x) => x.latency)).toFixed(2);
    const okTasks = `${r.l4.filter((t) => t.success && !t.gaveUp).length}/${r.l4.length}`;
    const grade = getSusGrade(r.susScore).grade;
    lines.push(
      csvRow([
        r.id,
        r.submittedAt,
        r.profile.name,
        r.profile.persona,
        r.profile.age,
        r.profile.literacy,
        r.profile.mode,
        r.durationSec,
        e2ePct,
        latAvg,
        okTasks,
        r.susScore,
        grade,
        r.comment
      ])
    );
  }
  lines.push('');

  lines.push(csvRow(['LOG LEVEL 3 (VISUAL REVERSE-MAPPING)']));
  lines.push(
    csvRow([
      'Kode Responden',
      'Persona',
      'Diagram',
      'Urutan Tampil',
      'KPI Dipilih',
      'CBQ Dipilih',
      'KPI Benar',
      'CBQ Benar',
      'E2E Benar',
      'Decode Latency (dtk)',
      'Confidence (1-5)',
      'Lucky Guess'
    ])
  );
  for (const r of responses) {
    for (const item of r.l3) {
      lines.push(
        csvRow([
          r.id,
          r.profile.persona,
          item.diagram,
          item.order,
          item.kpi,
          item.cbq,
          item.kpiOk ? 1 : 0,
          item.cbqOk ? 1 : 0,
          item.e2e ? 1 : 0,
          item.latency.toFixed(2),
          item.confidence,
          item.lucky ? 1 : 0
        ])
      );
    }
  }
  lines.push('');

  lines.push(csvRow(['LOG LEVEL 4 (TASK-BASED USABILITY)']));
  lines.push(
    csvRow([
      'Kode Responden',
      'Persona',
      'Task',
      'Urutan',
      'Sukses',
      'Menyerah',
      'Time-on-Task (dtk)',
      'Wrong Submits',
      'Total Klik',
      'Dead Clicks',
      'Filter Changes',
      'Cross-Filter',
      'Reset Filter',
      'Jawaban'
    ])
  );
  for (const r of responses) {
    for (const t of r.l4) {
      lines.push(
        csvRow([
          r.id,
          r.profile.persona,
          t.task,
          t.order,
          t.success ? 1 : 0,
          t.gaveUp ? 1 : 0,
          t.time.toFixed(2),
          t.wrongSubmits,
          t.clicks,
          t.deadClicks,
          t.filterChanges,
          t.crossfilter === null ? '-' : t.crossfilter ? 1 : 0,
          t.resetUsed ? 1 : 0,
          JSON.stringify(t.answers)
        ])
      );
    }
  }

  return `\uFEFF${lines.join('\r\n')}`;
}
