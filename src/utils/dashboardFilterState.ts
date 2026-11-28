import { STATIONS, StationData } from './dataParser';

export interface DashboardFilterState {
  ujiTask: string | null;
  searchQuery: string;
  selectedStation: StationData | null;
  selectedKecamatan: string | null;
  modalStation: StationData | null;
  resetCount: number;
}

export type DashboardFilterAction =
  | { type: 'searchChange'; query: string }
  | {
      type: 'selectResult';
      station: StationData;
      kecamatan?: string;
      displayQuery?: string;
    }
  | { type: 'selectStation'; station: StationData; kecamatan?: string }
  | { type: 'openModal'; station: StationData; kecamatan?: string }
  | { type: 'closeModal' }
  | { type: 'clearSearch' }
  | { type: 'resetAll' };

export function createInitialDashboardFilterState(
  searchStr: string = ''
): DashboardFilterState {
  const params = new URLSearchParams(searchStr);
  const ujiTask = params.get('uji')?.toUpperCase() || null;
  if (ujiTask === 'B2') {
    const dki3 = STATIONS.find((s) => s.id === 'DKI3') || null;
    return {
      ujiTask,
      searchQuery: '',
      selectedStation: dki3,
      selectedKecamatan: 'JAGAKARSA',
      modalStation: null,
      resetCount: 0
    };
  }
  return {
    ujiTask,
    searchQuery: '',
    selectedStation: null,
    selectedKecamatan: null,
    modalStation: null,
    resetCount: 0
  };
}

export function reduceDashboardFilterState(
  state: DashboardFilterState,
  action: DashboardFilterAction
): DashboardFilterState {
  switch (action.type) {
    case 'searchChange':
      return { ...state, searchQuery: action.query };
    case 'selectResult':
      return {
        ...state,
        searchQuery: action.displayQuery ?? state.searchQuery,
        selectedStation: action.station,
        selectedKecamatan: action.kecamatan || null
      };
    case 'selectStation':
      return {
        ...state,
        selectedStation: action.station,
        selectedKecamatan: action.kecamatan || null
      };
    case 'openModal':
      return {
        ...state,
        selectedStation: action.station,
        selectedKecamatan: action.kecamatan || null,
        modalStation: action.station
      };
    case 'closeModal':
      return { ...state, modalStation: null };
    case 'clearSearch':
    case 'resetAll':
      return {
        ...state,
        searchQuery: '',
        selectedStation: null,
        selectedKecamatan: null,
        modalStation: null,
        resetCount: state.resetCount + 1
      };
    default:
      return state;
  }
}
