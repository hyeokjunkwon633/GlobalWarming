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
  getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot,
  serverTimestamp, query, orderBy, getDocs, writeBatch
} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
import {
  getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  sendPasswordResetEmail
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

// 교사 계정 이메일 — Firestore 보안 규칙에도 동일한 값을 하드코딩해야 합니다(§6).
// 화면 표시(로그인 힌트 등)에만 사용하고, 실제 접근 제한은 Firestore 규칙이 담당합니다.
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
    { title: 'NASA Climate Change', url: 'https://climate.nasa.gov' }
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
   - feedback            : 모둠명 단위라 실명 없음, 공개 열람
   같은 제출 1건 = board/private 두 컬렉션에 같은 문서 id로 동시 기록합니다.
   ---------------------------------------------------------------------------- */
const COL = {
  board: 'submissions_board',
  private: 'submissions_private',
  feedback: 'feedback'
};

function friendlyFirestoreError(e){
  console.error(e);
  if(e && e.code === 'permission-denied') return '권한이 없습니다. (교사 페이지는 로그인이 필요합니다)';
  if(e && (e.code === 'unavailable' || e.message?.includes('offline'))) return '네트워크 연결을 확인해주세요.';
  return '요청 처리 중 오류가 발생했습니다: ' + (e?.message || e);
}

/**
 * 제출 1건을 board(실명 없음) + private(실명 포함) 두 컬렉션에 동시 기록합니다.
 * @param {{group:string, author:string, type:string, content:string, scenarioSnapshot:object|null}} data
 * @returns {Promise<string>} 생성된 문서 id
 */
export async function addSubmission(data){
  const id = genId('sub');
  const base = {
    group: data.group,
    type: data.type,
    content: data.content,
    scenarioSnapshot: data.scenarioSnapshot || null,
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
 * 피드백 1건을 feedback 컬렉션에 기록합니다(작성자는 모둠명뿐이라 실명 이슈 없음).
 */
export async function addFeedback({ submissionId, group, tags, content }){
  const id = genId('fb');
  try{
    await setDoc(doc(db, COL.feedback, id), {
      submissionId, group, tags: tags || [], content, createdAt: serverTimestamp()
    });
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

/** 상호 피드백 실시간 구독 (공개). */
export function subscribeFeedback(cb){
  const q = query(collection(db, COL.feedback));
  return onSnapshot(q, snap => cb(sortByCreatedAtDesc(snapToArray(snap))), (e)=>showToast(friendlyFirestoreError(e)));
}

/** 피드백 삭제 (교사 모더레이션용, 로그인 상태에서만 규칙상 허용됨). */
export async function deleteFeedbackDoc(id){
  try{
    await deleteDoc(doc(db, COL.feedback, id));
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

/** 전체 내보내기(CSV) — 제출물만 간단한 표 형태로 저장합니다(채점용). */
export function exportSubmissionsCsv(privateSubmissions){
  const header = ['id','group','author','type','content','tempAt2100','co2At2100','createdAt'];
  const esc = (v)=>{
    const s = (v ?? '').toString().replace(/"/g,'""');
    return `"${s}"`;
  };
  const rows = privateSubmissions.map(s=>{
    const snap = s.scenarioSnapshot;
    return [
      s.id, s.group, s.author, s.type, s.content,
      snap?.results?.tempAt2100 ?? '', snap?.results?.co2At2100 ?? '',
      s.createdAt?.toDate ? s.createdAt.toDate().toISOString() : ''
    ].map(esc).join(',');
  });
  const csv = '﻿' + [header.join(','), ...rows].join('\n'); // BOM 포함(엑셀 한글 깨짐 방지)
  downloadBlob(csv, `기후탐구_제출물_${Date.now()}.csv`, 'text/csv');
}

/** 전체 초기화 — submissions_board + submissions_private + feedback 문서를 일괄 삭제합니다. */
export async function resetAllRemoteData(){
  try{
    for(const name of [COL.board, COL.private, COL.feedback]){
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
   6. Auth 유틸 (teacher.html 전용 — index.html에서는 사용하지 않음)
   ---------------------------------------------------------------------------- */
export function teacherLogin(email, password){
  return signInWithEmailAndPassword(auth, email, password);
}
export function teacherLogout(){
  return signOut(auth);
}
export function onTeacherAuthChanged(cb){
  return onAuthStateChanged(auth, cb);
}
export function teacherResetPassword(email){
  return sendPasswordResetEmail(auth, email);
}
