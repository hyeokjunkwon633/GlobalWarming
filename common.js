/* ============================================================================
   common.js — index.html(학생) / teacher.html(교사) 공유 모듈
   ----------------------------------------------------------------------------
   교사학생분리_계획.md §3-3 사양대로, 두 페이지가 함께 쓰는 코드를 이 파일 하나로
   모았습니다. ES 모듈이므로 각 HTML에서는 <script type="module" src="common.js">
   가 아니라 각 페이지 전용 스크립트에서 `import ... from './common.js'` 형태로
   가져다 씁니다(Firebase JS SDK 자체가 모듈 방식이라 자연스럽게 맞춰짐).
   ============================================================================ */

/* ----------------------------------------------------------------------------
   0. Firebase 초기화 (App / Analytics / Firestore / Auth)
   ---------------------------------------------------------------------------- */
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js";
import { getAnalytics, isSupported as analyticsIsSupported } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-analytics.js";
import {
  getFirestore, collection, doc, setDoc, updateDoc, onSnapshot,
  serverTimestamp, query, where, orderBy, getDocs, writeBatch
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import {
  getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";

// 기존 index.html(단일 파일 버전)에서 쓰던 것과 동일한 프로젝트 설정입니다.
export const firebaseConfig = {
  apiKey: "AIzaSyABvqErcLuLKMPffiCkdac-3uZKZRxSz2Q",
  authDomain: "globalwarming-c9ed2.firebaseapp.com",
  projectId: "globalwarming-c9ed2",
  storageBucket: "globalwarming-c9ed2.firebasestorage.app",
  messagingSenderId: "80388857441",
  appId: "1:80388857441:web:428eb46f2ccb991c255420",
  measurementId: "G-FT8MGPP9R4"
};

export const app = initializeApp(firebaseConfig);
export const db = getAuthSafeFirestore();
export const auth = getAuth(app);

function getAuthSafeFirestore(){
  // Firestore 초기화 자체는 항상 시도합니다. 콘솔에서 Firestore Database를
  // 아직 활성화하지 않았다면 실제 읽기/쓰기 시점에 오류가 나며, 각 유틸
  // 함수에서 이를 잡아 showToast로 안내합니다(§6 Firebase 사전 준비 참고).
  return getFirestore(app);
}

// Analytics는 브라우저 환경(광고 차단기·시크릿 모드 등)에 따라 지원되지
// 않을 수 있어 isSupported()로 감싸 조용히 무시합니다.
analyticsIsSupported().then((ok)=>{ if(ok) getAnalytics(app); }).catch(()=>{});

// 지도교사 이메일 — 화면 표시(안내 문구 등)에만 사용합니다.
// 실제 교사 권한은 더 이상 이메일로 판별하지 않고, Firestore의 roles/{uid} 문서로 판별합니다(§6).
export const TEACHER_EMAIL = 'hyeokjunkwon63@gmail.com';

/* ----------------------------------------------------------------------------
   1. SITE_DATA — 교사가 수정할 값은 이 객체 안에서만 관리합니다.
   ---------------------------------------------------------------------------- */
export const SITE_DATA = {
  notices: [
    { date: '2026-07-25', title: '2차시 탐구 활동을 시작합니다. 시뮬레이터를 먼저 살펴보세요!' },
    { date: '2026-07-22', title: '모둠 편성표가 업데이트되었습니다 (1~5모둠, 총 25명).' },
    { date: '2026-07-18', title: '정책 제안서·성찰일지는 이번 차시 정리 단계까지 제출해주세요.' },
    { date: '2026-07-10', title: '2/4차시 「데이터 시뮬레이션 기반 인간의 활동과 지구온난화」 안내' }
  ],
  videos: {
    disasterVideoId: 'dQw4w9WgXcQ', // TODO: 전 지구적 기상 재난 영상 ID로 교체
    disasterVideoTitle: '전 지구적 기상 재난 영상 (플레이스홀더)'
  },
  groups: ['1모둠', '2모둠', '3모둠', '4모둠', '5모둠'],
  terms: [
    { term: '열수지 (Heat Budget)', def: '지구가 태양으로부터 받는 에너지와 우주로 내보내는 에너지의 균형 관계. 두 값이 같으면 기온이 일정하게 유지됩니다.' },
    { term: '복사평형 (Radiative Equilibrium)', def: '흡수하는 태양복사 에너지와 방출하는 지구복사 에너지가 같아 온도가 더 이상 변하지 않는 상태.' },
    { term: '온실효과 (Greenhouse Effect)', def: '대기 중 온실기체가 지표에서 방출된 적외선의 일부를 흡수했다가 다시 지표로 재복사하여 지표 온도를 높이는 현상.' },
    { term: '알베도 (Albedo)', def: '지표나 대기가 받은 태양복사 에너지 중 반사시키는 비율. 눈·구름은 알베도가 높고, 숲·바다는 낮습니다.' },
    { term: '복사강제력 (Radiative Forcing)', def: '온실기체 등의 변화로 인해 지구 에너지 균형이 얼마나 더해지거나 줄어드는지를 나타내는 값(W/m²).' },
    { term: '기후민감도 (Climate Sensitivity)', def: '대기 중 CO₂ 농도가 2배가 되었을 때 지구 평균 기온이 얼마나 상승하는지를 나타내는 지표.' },
    { term: '티핑포인트 (Tipping Point)', def: '작은 변화가 누적되다가 특정 임계점을 넘으면 되돌릴 수 없는 큰 변화로 이어지는 지점.' }
  ],
  links: [
    { title: '기상청 기후정보포털', url: 'https://climate.go.kr' },
    { title: 'IPCC (Intergovernmental Panel on Climate Change)', url: 'https://www.ipcc.ch' },
    { title: 'NASA Climate Change', url: 'https://climate.nasa.gov' },
    { title: 'NOAA GML — 실측 CO₂ 농도 데이터', url: 'https://gml.noaa.gov/ccgg/trends/data.html' },
    { title: 'NASA GISS GISTEMP — 실측 전지구 기온 데이터', url: 'https://data.giss.nasa.gov/gistemp/' }
  ]
};

/* ----------------------------------------------------------------------------
   2. 기후 계산 엔진 (0차원 에너지 수지 모델) — 순수 함수
   ---------------------------------------------------------------------------- */
export const CLIMATE = {
  S0: 1361,
  SIGMA: 5.67e-8,
  C0: 280,
  M0: 722,
  N0: 270,
  LAMBDA: 0.62,
  PPM_PER_GTC: 1 / 2.13,
  START_YEAR: 2025,
  END_YEAR: 2100,
  C_START: 425,
  M_START: 1930,
  N_START: 332,
  DT_START: 1.3,
  BASE_EMISSION: 13.0,
  BASE_ABSORPTION: 0.42,
  BASE_CH4_EMISSION: 58,
  CH4_DECAY: 0.03,
  BASE_N2O_EMISSION: 3.0,
  N2O_DECAY: 0.009,
  ALPHA_CLOUD: 0.25,
  SEA_LEVEL_PER_C: 0.3
};

export function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }
export function round1(n){ return Math.round(n * 10) / 10; }
export function round2(n){ return Math.round(n * 100) / 100; }

/**
 * 슬라이더 입력값을 받아 2025~2100년 연도별 시계열을 계산합니다.
 * @param {{fossil:number, forest:number, livestock:number, renewable:number, aerosol:number,
 *          fertilizer?:number, halogen?:number, ozone?:number}} inputs
 */
export function runClimateSimulation(inputs){
  const k = CLIMATE;
  let C = k.C_START, M = k.M_START, N = k.N_START, dT = k.DT_START;
  const fertilizer = inputs.fertilizer ?? 1;
  const halogen = inputs.halogen ?? 1;
  const ozone = inputs.ozone ?? 1;
  const alphaSurfaceBase = 0.05;
  const alphaSurface0 = alphaSurfaceBase - 0.01 * inputs.forest;
  const alpha = alphaSurface0 + k.ALPHA_CLOUD;
  const series = [];
  for(let year = k.START_YEAR; year <= k.END_YEAR; year++){
    const emission = k.BASE_EMISSION * inputs.fossil * (1 - inputs.renewable * 0.8);
    const absorption = k.BASE_ABSORPTION * (1 + inputs.forest * 0.5);
    const F_CO2 = 5.35 * Math.log(C / k.C0);
    const F_CH4 = 0.036 * (Math.sqrt(M) - Math.sqrt(k.M0));
    const F_N2O = 0.117 * (Math.sqrt(N) - Math.sqrt(k.N0));
    const F_halogen = 0.41 * halogen;
    const F_O3 = 0.47 * ozone;
    const F_aero = -0.9 * inputs.aerosol;
    const F_total = F_CO2 + F_CH4 + F_N2O + F_halogen + F_O3 + F_aero;
    const dT_eq = k.LAMBDA * F_total;

    const incoming = k.S0 / 4;
    const reflected = incoming * alpha;
    const absorbed = incoming * (1 - alpha);
    const OLR = absorbed - F_total + dT / k.LAMBDA;
    const imbalance = absorbed - OLR;

    const greenhouseStrength = clamp((F_total + 3) / 12, 0.08, 0.92);
    const backRadiation = absorbed * greenhouseStrength;
    const surfaceEmission = absorbed + backRadiation * 0.9;

    const reflectSurface = incoming * alphaSurface0;
    const reflectAtm = incoming * k.ALPHA_CLOUD;
    const atmAbsFrac = clamp((20 / 70) * (1 + 0.2 * (inputs.aerosol - 1)), 0.15, 0.45);
    const absorbAtm = absorbed * atmAbsFrac;
    const absorbSurface = absorbed - absorbAtm;
    const windowFrac = clamp((12 / 70) * (1.6 - greenhouseStrength), 0.05, 0.30);
    const atmWindow = OLR * windowFrac;
    const atmEmission = OLR - atmWindow;

    series.push({
      year, co2: C, ch4: M, n2o: N, tempAnomaly: dT, forcing: F_total,
      incoming, reflected, absorbed, olr: OLR, imbalance,
      backRadiation, surfaceEmission, alpha,
      reflectSurface, reflectAtm, absorbSurface, absorbAtm, atmEmission, atmWindow
    });

    C = C + emission * (1 - absorption) * k.PPM_PER_GTC;
    M = M + (k.BASE_CH4_EMISSION * inputs.livestock - k.CH4_DECAY * M);
    N = N + (k.BASE_N2O_EMISSION * fertilizer - k.N2O_DECAY * N);
    dT = dT + (dT_eq - dT) / 20;
  }
  return series;
}

export function summarizeSeries(series){
  const last = series[series.length - 1];
  return {
    tempAt2100: round1(last.tempAnomaly),
    co2At2100: Math.round(last.co2),
    imbalance: round2(last.imbalance),
    seaLevel: round2(last.tempAnomaly * CLIMATE.SEA_LEVEL_PER_C)
  };
}

export const SLIDERS = [
  { key:'fossil', label:'화석연료 사용량 (현재 대비)', min:0, max:200, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'화석연료를 태우면 CO₂가 배출되어 대기 중 온실기체 농도가 높아지고, 온실효과가 강화됩니다.' },
  { key:'forest', label:'산림 면적 변화', min:-50, max:50, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'숲은 CO₂를 흡수합니다. 숲이 줄면 흡수량이 줄어 CO₂가 더 빨리 쌓이고, 지표의 알베도(반사율)도 달라집니다.' },
  { key:'livestock', label:'축산 규모 (현재 대비)', min:0, max:200, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'가축의 소화 과정 등에서 강력한 온실기체인 메탄(CH₄)이 배출됩니다.' },
  { key:'renewable', label:'재생에너지 전환율', min:0, max:100, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'화석연료 대신 재생에너지를 쓰면 같은 활동을 해도 CO₂ 배출이 줄어듭니다.' },
  { key:'aerosol', label:'대기 중 미세먼지(에어로졸)', min:0, max:200, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'에어로졸은 햇빛을 반사·산란시켜 지구를 식히는 음(-)의 복사강제력으로 작용합니다.' }
];
export const SLIDERS_ADVANCED = [
  { key:'fertilizer', label:'비료·농업활동 (현재 대비)', min:0, max:200, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'질소비료 사용과 농경지 토양에서 아산화질소(N₂O)가 배출됩니다. IPCC AR6 기준 2019년 ERF 0.21 W/m².' },
  { key:'halogen', label:'냉매·산업가스 사용', min:0, max:200, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'에어컨·냉장고 냉매, 산업용 용제 등에서 쓰이는 할로겐화합물(HFC·CFC 등)은 CH₄ 다음으로 큰 비-CO₂ 온실기체입니다. IPCC AR6 기준 2019년 ERF 0.41 W/m².' },
  { key:'ozone', label:'자동차·산업 오존전구물질 배출', min:0, max:200, step:1, unit:'%', toValue:v=>v/100, fromValue:v=>Math.round(v*100), help:'자동차·공장 배기가스 속 질소산화물(NOx) 등이 대류권에서 오존을 만듭니다. 수명이 짧아(수 주) 농도가 누적되지 않고 그 해 배출량에 즉시 반응합니다. IPCC AR6 기준 2019년 ERF 0.47 W/m².' }
];
export const ALL_SLIDERS = SLIDERS.concat(SLIDERS_ADVANCED);

export const PRESETS = [
  { id:'trend', label:'현재 추세 유지', values:{ fossil:100, forest:0, livestock:100, renewable:20, aerosol:100, fertilizer:100, halogen:100, ozone:100 } },
  { id:'mitigate', label:'적극적 감축', values:{ fossil:30, forest:30, livestock:50, renewable:80, aerosol:60, fertilizer:50, halogen:50, ozone:50 } },
  { id:'reckless', label:'무분별한 개발', values:{ fossil:180, forest:-40, livestock:180, renewable:5, aerosol:150, fertilizer:180, halogen:180, ozone:180 } },
  { id:'custom', label:'직접 조작', values:null }
];
export const COMPARE_COLORS = ['#1D4ED8', '#DC2626', '#0EA5E9'];

/* ----------------------------------------------------------------------------
   2-b. 실측 관측 데이터 (도입 단계 "실측 데이터로 상관관계 확인하기" 활동용)
   ----------------------------------------------------------------------------
   학생은 원칙적으로 NOAA/NASA 원본 사이트에서 직접 CSV를 내려받아 업로드합니다.
   아래 배열은 인터넷 연결이 안 되거나 다운로드에 실패했을 때 쓰는 "백업 데이터"이며,
   실제 관측치를 그대로 옮겨 담았습니다(가공하지 않은 실측값).
   - CO2: NOAA GML Mauna Loa 관측소 연평균 (ppm) — 1959~1974는 Scripps 해양연구소(SIO) 측정치 포함
     출처: gml.noaa.gov/ccgg/trends/data.html (co2_annmean_mlo.csv)
   - 기온: NASA GISS GISTEMP v4, 전지구 연평균 기온 편차 (°C, 1951~1980년 평균 기준)
     출처: data.giss.nasa.gov/gistemp (GLB.Ts+dSST.csv)
   ---------------------------------------------------------------------------- */
export const OBS_DATA_SOURCES = {
  co2: { name: 'NOAA GML Mauna Loa 연평균 CO₂ 농도', page: 'https://gml.noaa.gov/ccgg/trends/data.html', file: 'https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_mlo.csv' },
  temp: { name: 'NASA GISS GISTEMP v4 전지구 연평균 기온 편차', page: 'https://data.giss.nasa.gov/gistemp/', file: 'https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv' }
};

// [year, CO2 연평균(ppm)]
export const CO2_BACKUP = [
  [1959,315.98],[1960,316.91],[1961,317.64],[1962,318.45],[1963,318.99],[1964,319.62],[1965,320.04],
  [1966,321.37],[1967,322.18],[1968,323.05],[1969,324.62],[1970,325.68],[1971,326.32],[1972,327.46],
  [1973,329.68],[1974,330.19],[1975,331.13],[1976,332.03],[1977,333.84],[1978,335.41],[1979,336.84],
  [1980,338.76],[1981,340.12],[1982,341.48],[1983,343.15],[1984,344.87],[1985,346.35],[1986,347.61],
  [1987,349.31],[1988,351.69],[1989,353.20],[1990,354.45],[1991,355.70],[1992,356.54],[1993,357.21],
  [1994,358.96],[1995,360.97],[1996,362.74],[1997,363.88],[1998,366.84],[1999,368.54],[2000,369.71],
  [2001,371.32],[2002,373.45],[2003,375.98],[2004,377.70],[2005,379.98],[2006,382.09],[2007,384.02],
  [2008,385.83],[2009,387.64],[2010,390.10],[2011,391.85],[2012,394.06],[2013,396.74],[2014,398.81],
  [2015,401.01],[2016,404.41],[2017,406.76],[2018,408.72],[2019,411.65],[2020,414.21],[2021,416.41],
  [2022,418.53],[2023,421.08]
];
// [year, 전지구 평균기온 편차(°C, 1951~1980 기준)]
export const TEMP_BACKUP = [
  [1959,0.32],[1960,0.25],[1961,0.35],[1962,0.31],[1963,0.33],[1964,0.06],[1965,0.16],
  [1966,0.22],[1967,0.25],[1968,0.20],[1969,0.34],[1970,0.28],[1971,0.16],[1972,0.27],
  [1973,0.42],[1974,0.20],[1975,0.26],[1976,0.15],[1977,0.47],[1978,0.37],[1979,0.45],
  [1980,0.56],[1981,0.61],[1982,0.39],[1983,0.58],[1984,0.41],[1985,0.41],[1986,0.46],
  [1987,0.60],[1988,0.64],[1989,0.54],[1990,0.72],[1991,0.70],[1992,0.48],[1993,0.53],
  [1994,0.59],[1995,0.74],[1996,0.63],[1997,0.78],[1998,0.94],[1999,0.68],[2000,0.69],
  [2001,0.85],[2002,0.90],[2003,0.90],[2004,0.83],[2005,0.97],[2006,0.93],[2007,0.95],
  [2008,0.82],[2009,0.95],[2010,1.04],[2011,0.90],[2012,0.94],[2013,0.98],[2014,1.03],
  [2015,1.18],[2016,1.29],[2017,1.20],[2018,1.12],[2019,1.25],[2020,1.28],[2021,1.13],
  [2022,1.17],[2023,1.47]
];

export function buildCo2BackupCsv(){
  const lines = ['year,co2_ppm'];
  CO2_BACKUP.forEach(([y,v])=>lines.push(`${y},${v}`));
  return lines.join('\n') + '\n';
}
export function buildTempBackupCsv(){
  const lines = ['year,temp_anomaly_c'];
  TEMP_BACKUP.forEach(([y,v])=>lines.push(`${y},${v}`));
  return lines.join('\n') + '\n';
}

/* ---- CSV 파싱: 학생이 올린 실제 NOAA/NASA 파일 형식을 최대한 유연하게 인식 ---- */
function splitCells(line){
  return (line.includes(',') ? line.split(',') : line.trim().split(/\s+/)).map(s=>s.trim());
}
function toNumOrNull(tok){
  if(tok == null) return null;
  const t = String(tok).trim();
  if(t === '' || /^\*+$/.test(t)) return null; // GISTEMP는 결측치를 "***"로 표기
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}
/** NOAA co2_annmean_mlo(.csv/.txt) → Map<year, ppm> */
export function parseCo2Csv(text){
  const out = new Map();
  String(text || '').split(/\r?\n/).forEach(raw=>{
    const line = raw.trim();
    if(!line || line.startsWith('#')) return;
    const cols = splitCells(line);
    if(cols.length < 2) return;
    const yr = parseInt(cols[0], 10);
    if(!Number.isInteger(yr) || yr < 1900 || yr > 2100) return; // "year,mean,unc" 헤더 행 등은 건너뜀
    const val = toNumOrNull(cols[1]);
    if(val != null) out.set(yr, val);
  });
  return out;
}
/** NASA GLB.Ts+dSST(.csv/.txt, J-D 연평균 열) 또는 OWID 스타일(Entity,Year,Average) → Map<year, °C> */
export function parseTempCsv(text){
  const lines = String(text || '').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);

  // 1) OWID 스타일: Entity,Code,Year,Average,... (World 행만 사용)
  const owidHeaderIdx = lines.findIndex(l => /entity/i.test(l) && /year/i.test(l) && /average/i.test(l));
  if(owidHeaderIdx !== -1){
    const headers = splitCells(lines[owidHeaderIdx]);
    const iEntity = headers.findIndex(h=>/entity/i.test(h));
    const iYear = headers.findIndex(h=>/^year$/i.test(h));
    const iAvg = headers.findIndex(h=>/average/i.test(h));
    const out = new Map();
    for(let i=owidHeaderIdx+1; i<lines.length; i++){
      const cols = splitCells(lines[i]);
      if(cols.length <= Math.max(iEntity,iYear,iAvg)) continue;
      if(iEntity>=0 && !/^world$/i.test(cols[iEntity])) continue;
      const yr = parseInt(cols[iYear], 10);
      const val = toNumOrNull(cols[iAvg]);
      if(Number.isInteger(yr) && val != null) out.set(yr, val);
    }
    if(out.size) return out;
  }

  // 2) NASA GISTEMP 표 형식: "Year,Jan,...,Dec,J-D,D-N,DJF,..." 헤더 행에서 J-D(연평균) 열을 찾음
  const giHeaderIdx = lines.findIndex(l => /^year\s*,/i.test(l) && /j-d/i.test(l));
  if(giHeaderIdx !== -1){
    const headers = splitCells(lines[giHeaderIdx]);
    const iJD = headers.findIndex(h=>h.trim().toUpperCase()==='J-D');
    if(iJD !== -1){
      const raw = [];
      for(let i=giHeaderIdx+1; i<lines.length; i++){
        const cols = splitCells(lines[i]);
        const yr = parseInt(cols[0], 10);
        if(!Number.isInteger(yr) || yr < 1800 || yr > 2100) continue;
        const val = toNumOrNull(cols[iJD]);
        if(val != null) raw.push([yr, val]);
      }
      // NASA 원본은 0.01°C 단위 정수로 제공됨(예: 141 → 1.41°C). 중앙값으로 단위를 자동 판별.
      const abs = raw.map(r=>Math.abs(r[1])).sort((a,b)=>a-b);
      const median = abs.length ? abs[Math.floor(abs.length/2)] : 0;
      const scale = median > 5 ? 0.01 : 1;
      const out = new Map();
      raw.forEach(([yr,val])=>out.set(yr, Math.round(val*scale*1000)/1000));
      if(out.size) return out;
    }
  }

  // 3) 그 외: 단순 "year,value" 두 열 형식
  const out = new Map();
  lines.forEach(line=>{
    if(line.startsWith('#')) return;
    const cols = splitCells(line);
    if(cols.length < 2) return;
    const yr = parseInt(cols[0], 10);
    const val = toNumOrNull(cols[1]);
    if(Number.isInteger(yr) && yr>1800 && yr<2100 && val != null) out.set(yr, val);
  });
  return out;
}
/** 두 Map을 연도 기준으로 매칭 */
export function matchByYear(co2Map, tempMap){
  const years = [...co2Map.keys()].filter(y=>tempMap.has(y)).sort((a,b)=>a-b);
  return years.map(y=>({ year:y, co2:co2Map.get(y), temp:tempMap.get(y) }));
}
/** 피어슨 상관계수 */
export function pearsonR(pairs){
  const n = pairs.length;
  if(n < 2) return null;
  const mx = pairs.reduce((s,p)=>s+p.co2,0) / n;
  const my = pairs.reduce((s,p)=>s+p.temp,0) / n;
  let sxy=0, sxx=0, syy=0;
  pairs.forEach(p=>{
    const dx = p.co2 - mx, dy = p.temp - my;
    sxy += dx*dy; sxx += dx*dx; syy += dy*dy;
  });
  if(sxx===0 || syy===0) return null;
  return sxy / Math.sqrt(sxx*syy);
}

/* ----------------------------------------------------------------------------
   3. localStorage 유틸 (기기 전용 UX 편의 기능만 남김 — §4 데이터 모델 변경)
   ---------------------------------------------------------------------------- */
export const LS_KEYS = {
  scenarios: 'climate_scenarios_v1', // "내 시나리오" — 기기별 개인 이력, 그대로 로컬 유지
  draft: 'climate_draft_v1',         // 제출 폼 임시저장
  progress: 'climate_progress_v1'    // 탐구 안내 탭 진행 상태
};
export function lsGet(key, fallback){
  try{
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  }catch(e){
    console.error('localStorage 읽기 실패', key, e);
    return fallback;
  }
}
export function lsSet(key, value){
  try{
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  }catch(e){
    console.error('localStorage 저장 실패', key, e);
    showToast('저장에 실패했습니다. 저장 공간이 부족하거나 시크릿 모드일 수 있어요.');
    return false;
  }
}
export function genId(prefix){ return prefix + '_' + Date.now() + '_' + Math.floor(Math.random()*1000); }

/* ----------------------------------------------------------------------------
   4. 공통 UI 유틸 (토스트 / HTML 이스케이프 / 파일 다운로드)
   ---------------------------------------------------------------------------- */
export function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}
export function showToast(msg){
  const root = document.getElementById('toastRoot');
  if(!root){ console.warn('[toast]', msg); return; }
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; el.style.transition='opacity .3s'; setTimeout(()=>el.remove(), 300); }, 2200);
}
export function downloadBlob(content, filename, mime){
  const blob = new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/* ----------------------------------------------------------------------------
   5. Firestore 입출력 유틸
   ----------------------------------------------------------------------------
   컬렉션 구조 (§4, §6 참고):
   - submissions_board   : 실명 없음, 학생 자유 열람/구독 (index.html)
   - submissions_private : 실명 포함 전체, 교사 로그인 후에만 열람 가능 (teacher.html)
   - feedback            : 실명 없음(모둠명만), 승인된 학생·교사 공개 열람 (index.html 갤러리)
   - feedback_private     : 작성자 실명 포함, 교사 로그인 후에만 열람 가능 (teacher.html)
   같은 제출/피드백 1건 = board/private(또는 feedback/feedback_private) 두 컬렉션에
   같은 문서 id로 동시 기록·삭제합니다.
   ---------------------------------------------------------------------------- */
const COL = {
  board: 'submissions_board',
  private: 'submissions_private',
  feedback: 'feedback',
  feedbackPrivate: 'feedback_private'
};

function friendlyFirestoreError(e){
  console.error(e);
  if(e && e.code === 'permission-denied') return '권한이 없습니다. (교사 페이지는 로그인이 필요합니다)';
  if(e && (e.code === 'unavailable' || e.message?.includes('offline'))) return '네트워크 연결을 확인해주세요.';
  return '요청 처리 중 오류가 발생했습니다: ' + (e?.message || e);
}

// Firestore 문서 최대 1MB 한도 안에서 여유를 두기 위한 첨부 이미지(Base64) 상한.
// index.html의 IMAGE_TARGET_BYTES(700KB)와 짝을 이루는 서버 측(규칙) 방어선입니다.
const IMAGE_MAX_BASE64_BYTES = 900 * 1024;

/**
 * 제출 1건을 board(실명 없음) + private(실명 포함) 두 컬렉션에 동시 기록합니다.
 * @param {{group:string, author:string, type:string, content:string, scenarioSnapshot:object|null, image?:string|null}} data
 * @returns {Promise<string>} 생성된 문서 id
 */
export async function addSubmission(data){
  if(data.image && data.image.length > IMAGE_MAX_BASE64_BYTES){
    showToast('첨부 이미지 용량이 너무 큽니다. 다른 이미지로 다시 시도해주세요.');
    throw new Error('image too large');
  }
  const id = genId('sub');
  const base = {
    group: data.group,
    type: data.type,
    content: data.content,
    scenarioSnapshot: data.scenarioSnapshot || null,
    image: data.image || null,
    createdAt: serverTimestamp()
  };
  try{
    const batch = writeBatch(db);
    batch.set(doc(db, COL.board, id), base);
    batch.set(doc(db, COL.private, id), { ...base, author: data.author });
    await batch.commit();
    return id;
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}

/**
 * 제출물 삭제 (교사 전용). board+private 두 컬렉션과, 그 제출물에 달린 피드백
 * (feedback + feedback_private, 고아 데이터 방지)까지 함께 지웁니다.
 */
export async function deleteSubmission(id){
  try{
    const batch = writeBatch(db);
    batch.delete(doc(db, COL.board, id));
    batch.delete(doc(db, COL.private, id));
    const fbSnap = await getDocs(query(collection(db, COL.feedback), where('submissionId', '==', id)));
    fbSnap.forEach(d => batch.delete(d.ref));
    const fbpSnap = await getDocs(query(collection(db, COL.feedbackPrivate), where('submissionId', '==', id)));
    fbpSnap.forEach(d => batch.delete(d.ref));
    await batch.commit();
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}

/**
 * 피드백 1건을 두 컬렉션에 동시 기록합니다(제출물의 board/private 분리와 동일한 방식).
 * - feedback         : 실명 없음. 승인된 학생·교사 누구나 열람 가능(동료 피드백 게시판, 기존과 동일하게 익명 유지).
 * - feedback_private : 작성자 실명 포함. 교사만 열람 가능(도용 방지·책무성 확인용).
 * @param {{submissionId:string, group:string, author:string, tags:string[], content:string}} data
 */
export async function addFeedback({ submissionId, group, author, tags, content }){
  const id = genId('fb');
  const base = { submissionId, group, tags: tags || [], content, createdAt: serverTimestamp() };
  try{
    const batch = writeBatch(db);
    batch.set(doc(db, COL.feedback, id), base);
    batch.set(doc(db, COL.feedbackPrivate, id), { ...base, author: author || '' });
    await batch.commit();
    return id;
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}

function snapToArray(snap){
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
function sortByCreatedAtDesc(list){
  // serverTimestamp()가 오프라인 캐시 상태에서는 null일 수 있어, 그 경우 맨 앞(방금 쓴 항목)으로 취급합니다.
  return list.slice().sort((a,b)=>{
    const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : Infinity;
    const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : Infinity;
    return tb - ta;
  });
}

/** 학생 공개 게시판(실명 없음) 실시간 구독. 로그인 불필요. */
export function subscribeBoard(cb){
  const q = query(collection(db, COL.board));
  return onSnapshot(q, snap => cb(sortByCreatedAtDesc(snapToArray(snap))), (e)=>showToast(friendlyFirestoreError(e)));
}

/** 교사 전용(실명 포함) 실시간 구독. 로그인 상태에서만 규칙상 허용됨. */
export function subscribePrivateSubmissions(cb){
  const q = query(collection(db, COL.private));
  return onSnapshot(q, snap => cb(sortByCreatedAtDesc(snapToArray(snap))), (e)=>showToast(friendlyFirestoreError(e)));
}

/** 상호 피드백 실시간 구독 (공개, 실명 없음). */
export function subscribeFeedback(cb){
  const q = query(collection(db, COL.feedback));
  return onSnapshot(q, snap => cb(sortByCreatedAtDesc(snapToArray(snap))), (e)=>showToast(friendlyFirestoreError(e)));
}

/** 피드백 작성자(실명) 실시간 구독. 교사 로그인 상태에서만 규칙상 허용됨(teacher.html 전용). */
export function subscribeFeedbackPrivate(cb){
  const q = query(collection(db, COL.feedbackPrivate));
  return onSnapshot(q, snap => cb(sortByCreatedAtDesc(snapToArray(snap))), (e)=>showToast(friendlyFirestoreError(e)));
}

/** 피드백 삭제 (교사 모더레이션용). 공개본(feedback)과 실명본(feedback_private)을 함께 지웁니다. */
export async function deleteFeedbackDoc(id){
  try{
    const batch = writeBatch(db);
    batch.delete(doc(db, COL.feedback, id));
    batch.delete(doc(db, COL.feedbackPrivate, id));
    await batch.commit();
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}

/** 전체 내보내기(JSON) — 교사 로그인 상태에서 privateSubmissions/feedback을 인자로 전달받아 파일로 저장합니다. */
export function exportAllDataJson(privateSubmissions, feedback){
  const data = {
    submissions: privateSubmissions,
    feedback: feedback,
    exportedAt: new Date().toISOString()
  };
  downloadBlob(JSON.stringify(data, null, 2), `기후탐구_전체데이터_${Date.now()}.json`, 'application/json');
}

function csvEscape(v){
  const s = (v ?? '').toString().replace(/"/g,'""');
  return `"${s}"`;
}
function toCsv(header, rows){
  return '﻿' + [header.join(','), ...rows.map(r=>r.map(csvEscape).join(','))].join('\n'); // BOM 포함(엑셀 한글 깨짐 방지)
}

/** 모둠 이름 → 소속(승인된) 학생 이름 배열 매핑을 만듭니다. */
function buildGroupMembersMap(enrollments){
  const map = {};
  (enrollments || []).forEach(e=>{
    if(e.status !== 'approved') return;
    const g = e.group || '(모둠 미배정)';
    if(!map[g]) map[g] = [];
    if(e.displayName) map[g].push(e.displayName);
  });
  return map;
}

/** "data:image/png;base64,...." 형태의 데이터 URL을 확장자·순수 base64로 분리합니다. */
function parseImageDataUrl(dataUrl){
  if(!dataUrl || typeof dataUrl !== 'string') return null;
  const m = dataUrl.match(/^data:image\/(\w+);base64,(.+)$/);
  if(!m) return null;
  return { ext: m[1] === 'jpeg' ? 'jpg' : m[1], base64: m[2] };
}

/** 파일명에 쓸 수 없는 문자를 안전한 문자로 치환합니다. */
function safeFileNamePart(str){
  return (str ?? '').toString().replace(/[\\/:*?"<>|]/g, '_').trim() || '무제';
}

/**
 * 정책 제안서 내보내기(ZIP) — 교사 전용.
 * CSV(작성자 모둠 / 동일 모둠 모둠원 명단 / 작성자(내용 작성한 학생) / 내용 / 첨부파일명)와
 * 첨부 이미지 원본 파일을("모둠명_작성자명.확장자") 함께 ZIP으로 묶어 내려받습니다.
 */
export async function exportPolicyProposalsZip(privateSubmissions, enrollments){
  const { default: JSZip } = await import('https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm');
  const zip = new JSZip();
  const groupMembers = buildGroupMembersMap(enrollments);
  const list = (privateSubmissions || []).filter(s=>s.type === 'policy');

  const usedNames = new Set();
  const rows = list.map(s=>{
    const members = (groupMembers[s.group] || []).join(', ');
    let attachmentNote = '(없음)';
    const parsed = parseImageDataUrl(s.image);
    if(parsed){
      const base = `${safeFileNamePart(s.group)}_${safeFileNamePart(s.author)}`;
      let fname = `${base}.${parsed.ext}`;
      let n = 2;
      while(usedNames.has(fname)){ fname = `${base}_${n}.${parsed.ext}`; n++; }
      usedNames.add(fname);
      zip.file(fname, parsed.base64, { base64: true });
      attachmentNote = fname;
    }
    return [s.group, members, s.author, s.content, attachmentNote];
  });
  zip.file('정책제안서_목록.csv', toCsv(['모둠(작성자)', '모둠원', '작성자', '내용', '첨부파일'], rows));

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `기후탐구_정책제안서_${Date.now()}.zip`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/** 성찰일지 내보내기(CSV) — 이름 + 내용만 포함합니다(교사 전용). */
export function exportReflectionsCsv(privateSubmissions){
  const list = (privateSubmissions || []).filter(s=>s.type === 'reflection');
  const rows = list.map(s=>[
    s.author, s.content,
    s.createdAt?.toDate ? s.createdAt.toDate().toISOString() : ''
  ]);
  const csv = toCsv(['이름', '내용', '제출 시각'], rows);
  downloadBlob(csv, `기후탐구_성찰일지_${Date.now()}.csv`, 'text/csv');
}

/** 전체 초기화 — submissions_board/private + feedback/feedback_private 문서를 일괄 삭제합니다. */
export async function resetAllRemoteData(){
  try{
    for(const name of [COL.board, COL.private, COL.feedback, COL.feedbackPrivate]){
      const snap = await getDocs(collection(db, name));
      if(snap.empty) continue;
      // Firestore batch는 최대 500건까지만 지원하므로 500개 단위로 끊어 처리합니다.
      const docs = snap.docs;
      for(let i = 0; i < docs.length; i += 450){
        const batch = writeBatch(db);
        docs.slice(i, i + 450).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
    }
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}

/* ----------------------------------------------------------------------------
   6. Auth 유틸 — Google 로그인 (index.html 학생용 / teacher.html 교사용 공통)
   ----------------------------------------------------------------------------
   메인 화면(학생/교사)의 선택은 index.html·teacher.html 중 어느 페이지로 이동할지를
   정할 뿐, 역할을 부여하지 않습니다. 실제 역할·승인 여부는 아래 Firestore 컬렉션으로
   판별합니다(§7 참고).
   ---------------------------------------------------------------------------- */
const googleProvider = new GoogleAuthProvider();

/** 학생·교사 공용 Google 로그인. */
export function signInWithGoogle(){
  return signInWithPopup(auth, googleProvider);
}
export function signOutUser(){
  return signOut(auth);
}
/** Firebase Auth 로그인 상태 변화를 구독합니다(로그인/로그아웃 공용). */
export function onAuthChanged(cb){
  return onAuthStateChanged(auth, cb);
}

/* ----------------------------------------------------------------------------
   7. 역할(roles) / 학생 참여 신청(enrollments) 유틸
   ----------------------------------------------------------------------------
   - roles/{uid}       : 교사 역할 등록부. 브라우저에서는 절대 쓸 수 없고(Firestore 규칙상
                          write 차단), Firebase 프로젝트 관리자가 콘솔(또는 Admin SDK)에서
                          Authentication → Users 목록의 UID를 문서 ID로 직접 생성합니다.
                          예) roles/AbCd123... = { role:'teacher', active:true, classes:['1모둠',...] }
   - enrollments/{uid} : 학생 참여 신청/승인 상태. 학생 본인이 최초 1회 "신청(create)"만 할 수
                          있고, 이후 상태(status)·모둠(group) 변경은 교사만 할 수 있습니다.
   ---------------------------------------------------------------------------- */
const COL_ROLES = 'roles';
const COL_ENROLL = 'enrollments';

/** 로그인한 사용자의 역할 문서를 실시간 구독합니다. 문서가 없으면 교사가 아닙니다(학생으로 간주). */
export function subscribeMyRole(uid, cb){
  return onSnapshot(doc(db, COL_ROLES, uid),
    (snap)=>cb(snap.exists() ? snap.data() : null),
    (e)=>{ console.error(e); cb(null); }
  );
}

/** 로그인한 학생의 참여 신청/승인 상태를 실시간 구독합니다. 문서가 없으면 아직 신청 전입니다. */
export function subscribeMyEnrollment(uid, cb){
  return onSnapshot(doc(db, COL_ENROLL, uid),
    (snap)=>cb(snap.exists() ? { id: snap.id, ...snap.data() } : null),
    (e)=>{ console.error(e); cb(null); }
  );
}

/** 처음 로그인한 학생이 교사에게 참여 신청을 보냅니다(최초 1회만 성공 — 이후는 교사만 상태 변경 가능). */
export async function requestEnrollment({ uid, email, displayName, group }){
  try{
    await setDoc(doc(db, COL_ENROLL, uid), {
      email, displayName, group, status: 'pending', createdAt: serverTimestamp()
    });
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}

/** 교사 대시보드용: 전체 참여 신청/재적 학생 목록을 실시간 구독합니다. */
export function subscribeAllEnrollments(cb){
  const q = query(collection(db, COL_ENROLL));
  return onSnapshot(q, snap => cb(sortByCreatedAtDesc(snapToArray(snap))), (e)=>showToast(friendlyFirestoreError(e)));
}

/** 교사 대시보드용: 학생 승인/반려/재신청 허용, 담당 모둠 재배정(로그인한 사용자가 교사일 때만 규칙상 허용됨). */
export async function setEnrollmentStatus(uid, status, extra){
  try{
    await updateDoc(doc(db, COL_ENROLL, uid), { status, ...(extra || {}) });
  }catch(e){
    showToast(friendlyFirestoreError(e));
    throw e;
  }
}
