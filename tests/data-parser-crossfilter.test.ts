import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MONTHLY_TRENDS,
  YOY_BREAKDOWN,
  SUB_INDICES,
  getStationFilteredRows,
  getMonthlyTrendsForStation,
  getDailyPeakSeriesForStation,
  getTopAnomaliesForStation,
  getYoYBreakdownForStation,
  getSubIndicesForStation
} from '../src/utils/dataParser';

describe('dataParser station cross-filtering', () => {
  it('returns city-wide baseline aggregates when stationName is null or empty', () => {
    assert.deepEqual(getMonthlyTrendsForStation(null), MONTHLY_TRENDS);
    assert.deepEqual(getYoYBreakdownForStation(''), YOY_BREAKDOWN);
    assert.deepEqual(getSubIndicesForStation(undefined), SUB_INDICES);
  });

  it('filters monthly trends for DKI5 (Kebon Jeruk) with June 2025 peak around 101.4', () => {
    const dki5Rows = getStationFilteredRows('DKI5 (Kebon Jeruk)');
    assert.equal(dki5Rows.length, 698);

    const trends = getMonthlyTrendsForStation('DKI5 (Kebon Jeruk)');
    assert.equal(trends.length, 23);

    const peakMonth = [...trends].sort((a, b) => b.avgIspu - a.avgIspu)[0];
    assert.equal(peakMonth.period, '2025-06');
    assert.equal(peakMonth.label, 'Jun 2025');
    assert.ok(Math.abs(peakMonth.avgIspu - 101.37) < 0.05);
  });

  it('filters monthly trends for DKI3 (Jagakarsa) showing downward improvement across Sep-Nov 2025', () => {
    const trends = getMonthlyTrendsForStation('DKI3 (Jagakarsa)');
    const sep = trends.find((t) => t.period === '2025-09');
    const oct = trends.find((t) => t.period === '2025-10');
    const nov = trends.find((t) => t.period === '2025-11');

    assert.ok(sep && oct && nov);
    assert.ok(sep.avgIspu > oct.avgIspu);
    assert.ok(oct.avgIspu > nov.avgIspu);
    assert.ok(Math.abs(nov.avgIspu - 57.28) < 0.05);
  });

  it('filters daily peaks, YoY breakdown, and sub-indices per station', () => {
    const dki4YoY = getYoYBreakdownForStation('DKI4 (Lubang Buaya)');
    assert.equal(dki4YoY[2024].totalDays, 362);
    assert.equal(dki4YoY[2025].totalDays, 328);

    const dki3Daily = getDailyPeakSeriesForStation('DKI3 (Jagakarsa)');
    assert.equal(dki3Daily.length, 696);
    const dki3Top = getTopAnomaliesForStation('DKI3 (Jagakarsa)', 3);
    assert.equal(dki3Top[0].maxIspu, 202);
    assert.equal(dki3Top[0].period, '2024-02');

    const dki5Subs = getSubIndicesForStation('DKI5 (Kebon Jeruk)');
    assert.equal(dki5Subs.length, 6);
    const pm25 = dki5Subs.find((s) => s.code === 'PM2.5');
    assert.ok(pm25 && pm25.validCount <= 698);
  });
});
