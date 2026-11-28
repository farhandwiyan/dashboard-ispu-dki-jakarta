import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { STATIONS } from '../src/utils/dataParser';
import {
  createInitialDashboardFilterState,
  reduceDashboardFilterState
} from '../src/utils/dashboardFilterState';

describe('dashboardFilterState synchronization', () => {
  it('clears active station and searchQuery when clearSearch or resetAll is triggered', () => {
    const dki3 = STATIONS.find((s) => s.id === 'DKI3')!;
    let state = createInitialDashboardFilterState('?uji=B1');
    assert.equal(state.selectedStation?.id ?? null, null);

    state = reduceDashboardFilterState(state, { type: 'searchChange', query: 'Jagakarsa' });
    state = reduceDashboardFilterState(state, {
      type: 'selectResult',
      station: dki3,
      kecamatan: 'JAGAKARSA',
      displayQuery: 'Jagakarsa'
    });
    assert.equal(state.selectedStation?.id, 'DKI3');
    assert.equal(state.searchQuery, 'Jagakarsa');

    state = reduceDashboardFilterState(state, { type: 'clearSearch' });
    assert.equal(state.selectedStation, null);
    assert.equal(state.selectedKecamatan, null);
    assert.equal(state.searchQuery, '');
    assert.equal(state.resetCount, 1);

    state = reduceDashboardFilterState(state, {
      type: 'selectResult',
      station: dki3,
      kecamatan: 'JAGAKARSA',
      displayQuery: 'Jagakarsa'
    });
    state = reduceDashboardFilterState(state, { type: 'resetAll' });
    assert.equal(state.selectedStation, null);
    assert.equal(state.searchQuery, '');
    assert.equal(state.resetCount, 2);
  });

  it('pre-filters to DKI3 on ?uji=B2', () => {
    const b2 = createInitialDashboardFilterState('?uji=B2');
    assert.equal(b2.selectedStation?.id, 'DKI3');
    assert.equal(b2.selectedKecamatan, 'JAGAKARSA');
  });
});
