// ===== 데이터 & 순수 로직 (node 테스트 가능) =====
var TODAY_FIXED = null; // 테스트용

var BRANDS = {
  emart:{label:'이마트',big:true,color:'#f5b400'},
  topmart:{label:'탑마트',big:true,color:'#0f8a4b'},
  traders:{label:'트레이더스',big:true,color:'#d38b00'},
  homeplus:{label:'홈플러스',big:true,color:'#e3002b'},
  lottemart:{label:'롯데마트',big:true,color:'#e60012'},
  costco:{label:'코스트코',big:true,color:'#005daa'},
  nobrand:{label:'노브랜드',big:false,color:'#ffd200'},
  emart_everyday:{label:'이마트에브리데이',big:false,color:'#f5b400'},
  homeplus_express:{label:'홈플러스익스프레스',big:false,color:'#e3002b'},
  lottesuper:{label:'롯데슈퍼',big:false,color:'#e60012'},
  hanaro:{label:'하나로마트',big:false,color:'#0a8a3a'},
  gsfresh:{label:'GS더프레시',big:false,color:'#00a0e2'},
  kims:{label:'킴스클럽',big:false,color:'#7a3fb0'},
  dept:{label:'백화점 식품관',big:false,color:'#5b5b9a'},
  convenience:{label:'편의점',big:false,color:'#888'},
  // 편의점 행사(1+1·2+1·할인)는 전국 공통 — 가게 목록의 편의점은 'convenience' 그대로 두고 이름으로 브랜드를 가려요(cvsBrandOf)
  cu:{label:'CU',big:false,color:'#652f8d',cvs:true},
  gs25:{label:'GS25',big:false,color:'#00a3e0',cvs:true},
  seven:{label:'세븐일레븐',big:false,color:'#008061',cvs:true},
  emart24:{label:'이마트24',big:false,color:'#ffb81c',cvs:true},
  local:{label:'동네마트',big:false,color:'#4a7c59'}
};

// 이름(→ 영문명 → 브랜드 태그 → 운영사) 순서로 한 필드씩 판별. '케이마트·하이마트'처럼 '이마트'가 들어간 동네마트를 이마트로 잘못 보지 않게 앞 글자를 확인해요.
function brandOfText(t){
  if (/써브웨이|subway|세탁/.test(t)) return 'skip';
  if (/(이\s*마트|e\s*-?\s*(mart|마트))\s*24|gs\s*25|^cu\b|\bcu\s|씨유|세븐\s*일레븐|7-?eleven|미니스톱|ministop/.test(t)) return 'convenience';
  if (/서원\s*유통|^\(?주?\)?\s*탑\s*마트|^top\s*mart/.test(t)) return 'topmart';
  if (/코스트코|costco/.test(t)) return 'costco';
  if (/트레이더스|traders/.test(t)) return 'traders';
  if (/노브랜드|no\s*brand/.test(t)) return 'nobrand';
  if (/(이\s*마트|e\s*-?\s*(mart|마트))\s*(에브리|everyday|슈퍼)/.test(t)) return 'emart_everyday';
  if (/(^|[^가-힣])이\s*마트|(^|[^a-z가-힣])e\s*-?\s*(mart|마트)/.test(t)) return 'emart';
  if (/홈플러스\s*(익스|슈퍼)|home\s*plus\s*(express|365)|365\s*홈플러스/.test(t)) return 'homeplus_express';
  if (/홈플러스|home\s*plus/.test(t)) return 'homeplus';
  if (/롯데\s*마트|lotte\s*mart/.test(t)) return 'lottemart';
  if (/롯데\s*슈퍼|lotte\s*super/.test(t)) return 'lottesuper';
  if (/하나로|농협|nonghyup|hanaro/.test(t)) return 'hanaro';
  if (/gs\s*(the\s*)?fresh|gs\s*더\s*프레시|gs\s*프레시|gs\s*슈퍼|gs\s*수퍼/.test(t)) return 'gsfresh';
  if (/킴스\s*클럽|kim'?s\s*club/.test(t)) return 'kims';
  if (/(롯데|현대|신세계|갤러리아|ak)\s*백화점|식품관|department/.test(t)) return 'dept';
  return null;
}
// 편의점 이름 → 행사 데이터 브랜드 (없으면 null)
function cvsBrandOf(name){
  var t = String(name||'').toLowerCase();
  if (/gs\s*25/.test(t)) return 'gs25';
  if (/(이\s*마트|e\s*-?\s*(mart|마트))\s*24/.test(t)) return 'emart24';
  if (/세븐\s*일레븐|7-?eleven|7\s*일레븐/.test(t)) return 'seven';
  if (/^cu(\b|[가-힣\s])|[\s(]cu(\b|[가-힣\s])|씨유/.test(t)) return 'cu';
  return null;
}
function detectBrand(tags){
  tags = tags || {};
  var fields = [tags.name, tags['name:ko'], tags['name:en'], tags.brand, tags['brand:ko'], tags['brand:en'], tags.operator];
  for (var i = 0; i < fields.length; i++){
    if (!fields[i]) continue;
    var b = brandOfText(String(fields[i]).toLowerCase().trim());
    if (b === 'skip') return 'local';
    if (b) return b;
  }
  if (tags.shop === 'department_store') return 'dept';
  if (tags.shop === 'convenience') return 'convenience';
  return 'local';
}

function haversineKm(lat1, lon1, lat2, lon2){
  var R = 6371, toR = Math.PI/180;
  var dLat = (lat2-lat1)*toR, dLon = (lon2-lon1)*toR;
  var a = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(lat1*toR)*Math.cos(lat2*toR)*Math.sin(dLon/2)*Math.sin(dLon/2);
  return 2*R*Math.asin(Math.sqrt(a));
}

// 식료품점이 아닌데 supermarket 등으로 잘못 태깅된 곳 (동네마트만 적용). '자재'(건축자재)·'도매'(의류도매 등)는 따로:
// 이름에 식자재·식재료·식품·푸드가 있으면 언제나 식료품점(세계로식자재마트, 장보고식자재마트, 식자재왕, 도매식자재마트…)
var NON_FOOD_RE = /써브웨이|세탁|상가|타운|프라자|플라자|핸드백|네일|샘물|이유식|문구|화장품|약국|의류|가구|전자|철물|공구|꽃|낚시|이불|보일러|건설|건재|판넬|속옷|컴퓨터|plaza|mall/i;
var FOOD_NAME_RE = /식자재|식재료|식품|푸드|food/i;
function isNonFoodName(name){
  var n = String(name || '');
  if (FOOD_NAME_RE.test(n)) return false;
  if (NON_FOOD_RE.test(n)) return true;
  if (/자재/.test(n)) return true;                        // 건축자재, 인테리어자재 ('식자재'는 위에서 통과)
  if (/도매/.test(n) && !/마트|mart|슈퍼|청과|농산|수산|축산|정육/i.test(n)) return true; // 철물도매·의류도매 ✗, 도매마트 ✓
  return false;
}
// shop=wholesale: 코스트코·트레이더스 말고도 식자재마트(식자재 도매)는 넣어요. 이름이 마트·식자재·식품 같은 곳만, 식품이 아닌 도매(문구·의류·꽃 등)는 빼요
var FOOD_WHOLESALE_NAME_RE = /식자재|식재료|식품|푸드|food|마트|mart|슈퍼/i; // 마트처럼 장 보는 곳만 (청과·수산 직판장, 도매시장 경매장 등은 빼요)
function isFoodWholesale(tags, name){
  tags = tags || {};
  if (isNonFoodName(name)) return false;
  if (/^(clothes|clothing|textiles|fabric|stationery|electronics|hardware|furniture|cosmetics|flowers|car|cars)/i.test(tags.wholesale || '')) return false;
  return FOOD_WHOLESALE_NAME_RE.test(String(name || ''));
}
// Overpass 결과 → 마트 목록 (반경 안 전체 + 반경 밖은 대형마트만)
function parseMarts(json, lat, lon, radiusKm){
  var out = [], seen = {};
  (json && json.elements || []).forEach(function(e){
    var tags = e.tags || {};
    var la = e.lat != null ? e.lat : (e.center && e.center.lat);
    var lo = e.lon != null ? e.lon : (e.center && e.center.lon);
    if (la == null || lo == null) return;
    var brand = detectBrand(tags);
    var name = tags.name || tags['name:ko'] || tags.brand || (BRANDS[brand] ? BRANDS[brand].label : '이름 없는 마트');
    if (!tags.name && !tags.brand) return; // 이름 없는 점은 제외
    if (brand === 'local' && isNonFoodName(name)) return; // 식료품점이 아닌 잘못 태깅된 곳 제외
    if (tags.shop === 'wholesale' && brand !== 'costco' && brand !== 'traders' && !(brand === 'local' && isFoodWholesale(tags, name))) return;
    var d = haversineKm(lat, lon, la, lo);
    if (d > radiusKm && !(BRANDS[brand] && BRANDS[brand].big)) return;
    var id = e.type + '/' + e.id;
    var key = name + '|' + la.toFixed(3) + lo.toFixed(3);
    if (seen[key]) return; seen[key] = 1;
    out.push({id:id, name:name, brand:brand, lat:la, lon:lo, distKm:d,
      addr:[tags['addr:city'], tags['addr:district'], tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ')});
  });
  out.sort(function(a,b){ return a.distKm - b.distKm; });
  return out;
}

// ---- 미리 만든 전국 마트 타일 (data/marts/) ----
var MART_TILE = 0.1; // 도(°) 단위 격자, 약 11km × 9km
function martTileKeys(lat, lon, km){
  var dLat = km / 111.32, dLon = km / (111.32 * Math.cos(lat * Math.PI / 180)), out = [];
  for (var i = Math.floor((lat - dLat) / MART_TILE); i <= Math.floor((lat + dLat) / MART_TILE); i++)
    for (var j = Math.floor((lon - dLon) / MART_TILE); j <= Math.floor((lon + dLon) / MART_TILE); j++) out.push(i + '_' + j);
  return out;
}
var OSM_TYPE = {n:'node', w:'way', r:'relation'};
// rows: [[id('n123'), lat, lon, name, brand?], ...] → parseMarts 와 같은 모양의 목록 (대형마트는 7km 안이면 반경 밖이어도 포함)
function martsFromRows(rows, lat, lon, radiusKm, bigKm){
  var out = [], seen = {};
  bigKm = bigKm || 7;
  rows.forEach(function(r){
    var id = (OSM_TYPE[r[0][0]] || 'node') + '/' + r[0].slice(1);
    if (seen[id]) return; seen[id] = 1;
    var brand = r[4] || 'local', big = BRANDS[brand] && BRANDS[brand].big;
    var d = haversineKm(lat, lon, r[1], r[2]);
    if (d > (big ? Math.max(radiusKm, bigKm) : radiusKm)) return;
    out.push({id:id, name:r[3], brand:brand, lat:r[1], lon:r[2], distKm:d, addr:''});
  });
  out.sort(function(a,b){ return a.distKm - b.distKm; });
  return out;
}

// ---- 재료 사전 (이름 → 표준 재료) ----
var ING_SYNONYMS = [
  ['돼지고기', ['삼겹','목심','목살','앞다리','돼지','한돈','포크','대패']],
  ['소고기', ['한우','소불고기','소고기','쇠고기','와규','곰거리','차돌','사태','우둔','홍두깨','등심','찜갈비','LA갈비','la갈비','꽃갈비','양지','국거리','청정우']],
  ['닭고기', ['닭볶음탕','통닭','닭다리','닭가슴','백숙','닭고기','닭안심','닭날개','닭봉','닭']],
  ['오리고기', ['오리']],
  ['순두부', ['순두부']],
  ['두부', ['두부']],
  ['계란', ['계란','달걀','대란','생생란','동물복지란','유정란']],
  ['양파', ['양파']],
  ['감자', ['감자']],
  ['고구마', ['고구마']],
  ['당근', ['당근']],
  ['대파', ['대파','쪽파']],
  ['애호박', ['애호박','호박잎']],
  ['단호박', ['단호박']],
  ['양배추', ['양배추']],
  ['배추', ['알배기','배추','봄동']],
  ['시금치', ['시금치']],
  ['버섯', ['버섯','새송이','표고','느타리','팽이','양송이','참타리']],
  ['파프리카', ['파프리카']],
  ['상추', ['상추','로메인','모둠쌈']],
  ['마늘', ['마늘']],
  ['김치', ['김치','배추김치','포기김치']],
  ['어묵', ['어묵']],
  ['소시지', ['비엔나','소시지']],
  ['햄', ['햄','스팸']],
  ['참치', ['참치']],
  ['고등어', ['고등어']],
  ['오징어', ['오징어']],
  ['새우', ['새우']],
  ['굴', ['생굴','굴']],
  ['갈치', ['갈치']],
  ['전복', ['전복']],
  ['연어', ['연어']],
  ['콩나물', ['콩나물']],
  ['숙주', ['숙주']],
  ['청경채', ['청경채']],
  ['미나리', ['미나리']],
  ['아욱', ['아욱']],
  ['토마토', ['토마토']],
  ['오이', ['오이']],
  ['떡', ['떡볶이떡','가래떡','떡국떡','냉동 떡','떡']],
  ['만두', ['만두']],
  ['라면', ['라면']],
  ['카레', ['카레','짜장']],
  ['된장', ['된장']],
  ['고추장', ['고추장']],
  ['참기름', ['참기름','들기름']],
  ['우동면', ['우동','칼국수','수제비']],
  ['맛살', ['맛살']],
  ['치즈', ['치즈']],
  ['쌀', ['쌀']],
  ['멸치', ['멸치']],
  ['황태', ['황태','북어']],
  ['명란', ['명란']],
  ['유부', ['유부']],
  ['우유', ['우유']],
  ['문어', ['문어']],
  ['낙지', ['낙지']],
  ['꽃게', ['꽃게']],
  ['브로콜리', ['브로콜리','브로컬리']]
];
var ING_LIST = ING_SYNONYMS.map(function(x){ return x[0]; });

function guessIng(name){
  if (!name) return null;
  var n = String(name).replace(/\s+/g,'');
  var best = null, bestLen = 0;
  ING_SYNONYMS.forEach(function(pair){
    pair[1].forEach(function(w){
      var ww = w.replace(/\s+/g,'');
      if (n.indexOf(ww) >= 0 && ww.length > bestLen){ best = pair[0]; bestLen = ww.length; }
    });
  });
  return best;
}

// ---- 전단 할인 데이터 ----
// data/deals.json 에서 읽어요. (빌드 때 index.html 에 한 벌 내장 → 오프라인/실패 시 대비,
// 페이지가 열리면 최신 data/deals.json 을 다시 받아와서 바꿔 끼움)
// 행 형식: [이름, 할인가(null=조건할인), 기준가, 할인조건, 시작, 종료, 재료('-'=없음, null=자동), 출처키, 면]
var SOURCES = {}, RAW_DEALS = {}, DEALS_META = {updated:null, status:{}};
function setDealsData(d){
  if (!d || !d.deals) return false;
  SOURCES = d.sources || {}; RAW_DEALS = d.deals; DEALS_META = {updated:d.updated||null, status:d.status||{}};
  DEALS = buildDeals();
  return true;
}
// 전단 상품명 → 재료 (가공식품·양념·'~와 어울리는' 같은 문구 때문에 생기는 오매칭을 걸러냄. 레시피 재료 매칭엔 안 씀)
var DEAL_NOT_ING = /소스|액젓|참치액|육수|죽(?:\s|$|\()|라면|짜파게티|우동\(|김치우동|즉석우동|피자|볶음밥|비빔밥|부대찌개|밀키트|짜장밥|플래터|돈까스|꿔바로우|시즈닝|과자|스낵|프링글스|기름김|구이김|호떡|곰탕|새우[깡깔]|새우치킨|오리온|디너|파래김|재래김|만두|교자|딤섬|호빵|냉장고|진미|육포/;
function dealIng(name){
  var n = String(name||'');
  if (DEAL_NOT_ING.test(n)) return null;
  if (/우삼겹|한우.*대패/.test(n)) return '소고기'; // '삼겹'·'대패'가 들어 있어도 소고기
  n = n.replace(/[가-힣]+(?:와|과)\s*잘?\s*어울리는/g, ' ').replace(/오리지[날널]/g, '');
  return guessIng(n);
}
// ---- 간편식품(가공·즉석·냉동) 전단 품목 ----
// 첫 번째로 맞는 규칙을 써요. ing: 레시피 재료 매칭에 쓸 표준 재료(없으면 매칭 없이 「간편식품」 목록에만 보여요).
// 양념·육수(참치액·코인육수·치킨스톡·시즈닝)와 냉동 생고기·수산·과일(냉동 대패삼겹, 냉동 새우살 등)은 간편식품으로 보지 않아요.
var CONV_SKIP = /참치액|육수|스톡|시즈닝|코인|한우|한돈|삼겹|새우살|수산|망고|곰거리|갈비|보신탕/;
var CONV_RULES = [
  ['밀키트', null, /밀키트|부대찌개|플래터|짜장밥|쟁반/],
  ['즉석밥', '즉석밥', /햇반|즉석\s*밥|컵밥|컵반|솥반|냉동\s*밥|햇쌀밥|오뚜기\s*밥/],
  ['도시락·김밥', null, /도시락|삼각\s*김밥|김밥(?!\s*(햄|용|애|김))|주먹밥|샌드위치|햄버거|브리또|부리또|유부초밥/],
  ['냉동식품', null, /피자|돈[까가]스|너겟|핫도그|꿔바로우|탕수육|볶음밥|떡갈비|동그랑땡|소바바|냉동\s*(밀키트|면|피자)/],
  ['라면', '라면', /라면(?!\S*(후랑크|프랑크))|짜파게티|짜왕|비빔면|즉석\s*면|사발면|큰사발|왕뚜껑|컵누들|짜슐랭|(소|큰)\s*컵(?!\S*떡)/],
  ['면', '우동면', /우동|칼국수|수제비/],
  ['면', null, /냉면|막국수|밀면|콩국수|쌀국수|파스타(?!\s*소스)|스파게티(?!\s*소스)|납작당면/],
  ['만두', '만두', /만두|교자|딤섬|하가우|창펀/],
  ['즉석국·죽', null, /곰탕|즉석\s*국|미역국|육개장|죽\s*\d|죽$|죽\s*\(/],
  ['카레·짜장', '카레', /카레|짜장|덮밥\s*소스/],
  ['햄', '햄', /스팸|리챔|햄(?!버)|베이컨/],
  ['소시지', '소시지', /비엔나|소시지|소세지/],
  ['참치캔', '참치', /참치/],
  ['어묵', '어묵', /어묵/],
  ['맛살', '맛살', /맛살|크래미|크랩킹/],
  ['떡', '떡', /떡볶이|냉동\s*떡|떡국\s*떡/],
  ['통조림', null, /통조림/],
  // 편의점 즉석식(데우거나 바로 먹는 것) — 생고기와 헷갈리지 않게 가공 표시가 있는 이름만
  ['즉석식', null, /후랑크|프랑크|핫바|꼬치바|닭꼬치|닭강정|순살\s*치킨|후라이드\s*치킨|양념\s*치킨|로스트\s*치킨|닭가슴살\s*(바|스테이크|통살|소시지|큐브|볼)|(직화|훈제|그릴)\s*닭가슴살|함박|미트볼|짜글이|장조림(?!용)/]
];
// 이름에 이런 말이 있으면 고기 이름(한우·갈비…)이 있어도 조리된 간편식품으로 봐요
var CONV_COOKED = /곰탕|국밥|육개장|미역국|해장국|설렁탕|후랑크|프랑크|핫바|도시락|김밥|덮밥|컵반|짜글이/;
function convOf(name){
  var n = String(name||'');
  if (!n) return null;
  if (CONV_RULES[0][2].test(n)) return {kind:CONV_RULES[0][0], ing:null}; // 밀키트는 '한우사골 부대찌개'처럼 고기 이름이 있어도 간편식품
  if (CONV_SKIP.test(n) && !CONV_COOKED.test(n)) return null;
  for (var i=1;i<CONV_RULES.length;i++) if (CONV_RULES[i][2].test(n)) return {kind:CONV_RULES[i][0], ing:CONV_READY.test(n) ? null : CONV_RULES[i][1]};
  return null;
}
// 이미 완성된 컵 떡볶이·컵밥류는 간편식품 목록에는 두되 요리 재료로는 쓰지 않아요
var CONV_READY = /컵\s*떡볶이|떡볶이\s*컵|요뽀끼|머치떡볶이|(?:햇반|컵밥).*(?:국밥|덮밥|비빔밥|볶음밥|알밥|찌개밥|누룽지)|(?:햇반|누룽지).*누룽지/;
var CONV_CAT = '간편식품';
function safeImg(u){ return typeof u === 'string' && /^https:\/\/[\w.-]+\/[^\s"'<>]*$/.test(u) ? u : null; }
function buildDeals(){
  var out = {};
  Object.keys(RAW_DEALS).forEach(function(brand){
    out[brand] = RAW_DEALS[brand].map(function(r, i){
      // r[9] = '간편식품' (선택 칸, 예전 데이터엔 없음 → 이름으로 다시 판정)
      // r[10] = 상품 사진 주소 (선택 칸, 공식 상품 이미지가 있는 마트만 — 지금은 홈플러스)
      // r[9] 이 종류 이름(예: '즉석식')이면 그 이름을, '간편식품'이면 묶음 이름을 표시
      var cv = convOf(r[0]); if (!cv && typeof r[9] === 'string' && r[9]) cv = {kind:r[9], ing:r[6] && r[6] !== '-' ? r[6] : null};
      // r[11] = 추정 가격 {est:1, p, src:'past'|'other', m, d, n} — 전단에서 가격을 못 읽어 지난 전단·다른 마트 가격으로 어림한 값(가격 칸은 null 그대로)
      var est = (r[1] == null && r[11] && r[11].est && r[11].p > 0) ? {src:r[11].src, mart:r[11].m || null, date:r[11].d || null, from:r[11].n || null} : null;
      return {id: brand+'-'+i, brand: brand, name:r[0], price: est ? r[11].p : r[1], est: est, orig: est && r[11].o > r[11].p ? r[11].o : r[2], cond:r[3], start:r[4], end:r[5],
        ing: cv ? cv.ing : (r[6] === '-' ? null : (r[6] || dealIng(r[0]))), cat: cv ? CONV_CAT : null, kind: cv ? cv.kind : null, src: r[7] || brand, page: r[8] || null, img: safeImg(r[10]), real:true,
        check: !!(SOURCES[r[7] || brand] && SOURCES[r[7] || brand].needsCheck)};
    });
  });
  return out;
}
var DEALS = {};
(function(){
  var d = (typeof DEALS_DATA !== 'undefined') ? DEALS_DATA : null;
  if (!d && typeof require !== 'undefined'){ try { d = require('../data/deals.json'); } catch(e){} }
  if (d) setDealsData(d);
})();

function todayStr(){
  if (TODAY_FIXED) return TODAY_FIXED;
  var d = new Date(); var tz = d.getTime() + (9*60 + d.getTimezoneOffset())*60000; // 한국시간
  var k = new Date(tz);
  return k.getFullYear()+'-'+String(k.getMonth()+1).padStart(2,'0')+'-'+String(k.getDate()).padStart(2,'0');
}
function isActive(deal, today){
  today = today || todayStr();
  if (!deal.end) return true;
  return deal.end >= today;
}
function isUpcoming(deal, today){ today = today || todayStr(); return deal.start && deal.start > today; }

// ---- 레시피 (재료: [재료, 주재료여부, 분량]) ----
// 세 번째 값(옛 조리시간)은 쓰지 않아요 — 카드에는 재료로 어림한 열량을 보여 줘요
var R = function(name, emoji, _mins, ings, steps){ return {name:name, emoji:emoji, ings:ings.map(function(x){ return {k:x[0], main:!!x[1], amt:x[2]||''}; }), steps:steps}; };
var RECIPES = [
  R('김치찌개','🍲',25,[['김치',1,'1/4포기'],['돼지고기',1,'200g'],['두부',1,'1/2모'],['대파',0,'1대'],['양파',0,'1/2개']],['돼지고기를 냄비에 볶다가 김치를 넣고 함께 볶아요.','물 500ml를 붓고 끓여요.','두부·양파·대파를 넣고 10분 더 끓여요.']),
  R('된장찌개','🥘',20,[['된장',1,'2큰술'],['두부',1,'1/2모'],['애호박',1,'1/3개'],['감자',0,'1개'],['양파',0,'1/2개'],['버섯',0,'한 줌'],['대파',0,'1/2대']],['멸치육수나 물 500ml에 된장을 풀어요.','감자→양파·애호박·버섯 순서로 넣어 끓여요.','두부와 대파를 넣고 한소끔 끓여요.']),
  R('제육볶음','🌶️',25,[['돼지고기',1,'300g'],['고추장',1,'2큰술'],['양파',1,'1개'],['대파',0,'1대'],['당근',0,'1/3개'],['마늘',0,'1큰술']],['고추장·간장·설탕·고춧가루·마늘로 양념을 만들어요.','돼지고기를 양념에 10분 재워요.','센 불에 고기를 볶다가 양파·당근·대파를 넣어 마저 볶아요.']),
  R('계란말이','🍳',10,[['계란',1,'4개'],['대파',0,'약간'],['당근',0,'약간'],['맛살',0,'2줄']],['계란을 풀고 다진 채소, 소금을 섞어요.','약불 팬에 얇게 부어 익으면 돌돌 말아요.','남은 계란물을 더 부어 반복해 말아요.']),
  R('감자조림','🥔',20,[['감자',1,'3개'],['양파',0,'1/2개'],['당근',0,'1/3개']],['감자를 깍둑썰어 물에 헹궈요.','간장 3·설탕 1·물 1컵을 넣고 졸여요.','양파·당근을 넣고 국물이 자작해지면 물엿, 깨를 뿌려요.']),
  R('소불고기','🥩',25,[['소고기',1,'300g'],['양파',1,'1/2개'],['대파',0,'1/2대'],['버섯',0,'한 줌'],['당근',0,'약간']],['간장·설탕·마늘·참기름으로 양념해 고기를 재워요.','팬에 고기를 볶다가 채소를 넣어요.','국물이 졸아들면 완성! (양념 불고기를 샀다면 바로 볶기)']),
  R('닭볶음탕','🍗',40,[['닭고기',1,'1마리(1kg)'],['감자',1,'2개'],['당근',0,'1/2개'],['양파',0,'1개'],['대파',0,'1대'],['고추장',0,'1큰술']],['닭을 한 번 데쳐 헹궈요.','간장·고추장·고춧가루·설탕·마늘 양념과 물 2컵을 넣고 끓여요.','감자·당근을 넣고 20분, 양파·대파 넣고 5분 더 졸여요.']),
  R('순두부찌개','🔥',20,[['순두부',1,'1봉'],['계란',1,'1개'],['돼지고기',0,'50g'],['양파',0,'1/4개'],['대파',0,'약간'],['버섯',0,'약간']],['고춧가루·기름에 고기와 양파를 볶아 고추기름을 내요.','물 300ml를 붓고 순두부를 큼직하게 넣어요.','끓으면 계란을 깨 넣고 대파로 마무리해요.']),
  R('시금치나물','🥬',10,[['시금치',1,'1단'],['마늘',0,'1작은술'],['참기름',0,'1큰술']],['시금치를 소금물에 30초 데쳐 찬물에 헹궈요.','물기를 꼭 짜요.','국간장·마늘·참기름·깨로 조물조물 무쳐요.']),
  R('콩나물국','🥣',15,[['콩나물',1,'1봉'],['대파',0,'1/2대'],['마늘',0,'1작은술']],['물 1L에 콩나물을 넣고 뚜껑 덮어 끓여요.','국간장·소금으로 간해요.','마늘·대파를 넣고 한소끔 더 끓여요.']),
  R('어묵볶음','🍢',10,[['어묵',1,'4장'],['양파',0,'1/2개'],['당근',0,'약간']],['어묵을 한입 크기로 썰어요.','기름에 양파·당근과 함께 볶아요.','간장·물엿 약간으로 간하고 깨를 뿌려요.']),
  R('김치볶음밥','🍚',15,[['김치',1,'1컵'],['쌀',0,'밥 1공기'],['햄',0,'50g'],['계란',0,'1개'],['대파',0,'약간']],['대파로 파기름을 내고 김치·햄을 볶아요.','밥을 넣어 고루 볶아요.','계란 프라이를 올려 완성해요.']),
  R('소고기미역국','🍜',30,[['소고기',1,'150g'],['미역',1,'한 줌(불린 것)'],['참기름',0,'1큰술'],['마늘',0,'1작은술']],['미역을 물에 불려 먹기 좋게 잘라요.','참기름에 소고기와 미역을 볶아요.','물 1L를 붓고 국간장으로 간해 20분 끓여요.']),
  R('삼겹살 상추쌈','🥓',15,[['돼지고기',1,'400g'],['상추',1,'1봉'],['마늘',0,'몇 쪽'],['된장',0,'쌈장 2큰술'],['버섯',0,'약간']],['삼겹살을 노릇하게 구워요.','마늘·버섯도 함께 구워요.','상추에 고기·쌈장·마늘을 올려 싸 먹어요.']),
  R('고등어조림','🐟',30,[['고등어',1,'1마리'],['감자',1,'1개'],['양파',0,'1/2개'],['대파',0,'1/2대']],['냄비에 감자를 깔고 고등어를 올려요.','간장·고춧가루·마늘·설탕 양념과 물 1컵을 부어요.','중불에 20분 졸이고 양파·대파를 넣어 마무리해요.']),
  R('고등어구이','🐠',15,[['고등어',1,'1마리']],['고등어 물기를 키친타월로 닦아요.','기름 두른 팬에 껍질부터 중불로 구워요.','뒤집어서 속까지 익혀요.']),
  R('오징어볶음','🦑',20,[['오징어',1,'1마리'],['양파',1,'1/2개'],['양배추',0,'2장'],['당근',0,'약간'],['대파',0,'1/2대'],['고추장',0,'1큰술']],['오징어를 손질해 칼집 내고 썰어요.','고추장·고춧가루·간장·설탕·마늘로 양념을 만들어요.','채소를 볶다가 오징어·양념을 넣고 센 불에 빠르게 볶아요.']),
  R('새우볶음밥','🍤',15,[['새우',1,'100g'],['계란',1,'2개'],['쌀',0,'밥 1공기'],['대파',0,'약간'],['당근',0,'약간']],['파기름에 새우를 볶아요.','계란을 스크램블하고 밥·당근을 넣어 볶아요.','소금·굴소스로 간해요.']),
  R('굴전','🦪',15,[['굴',1,'200g'],['계란',1,'2개']],['굴을 소금물에 살살 씻어 물기를 빼요.','밀가루를 묻히고 계란물을 입혀요.','기름 두른 팬에 앞뒤로 부쳐요.']),
  R('갈치조림','🐟',30,[['갈치',1,'2토막'],['감자',1,'1개'],['양파',0,'1/2개'],['대파',0,'1/2대']],['감자를 도톰하게 썰어 냄비에 깔아요.','갈치를 올리고 간장·고춧가루·마늘 양념과 물을 부어요.','20분 졸인 뒤 양파·대파를 넣어요.']),
  R('연어덮밥','🍣',10,[['연어',1,'150g'],['쌀',0,'밥 1공기'],['양파',0,'1/4개']],['양파를 얇게 채 썰어 찬물에 담가 매운맛을 빼요.','밥 위에 양파와 연어를 올려요.','간장·와사비 또는 간장·설탕·물 소스를 뿌려요.']),
  R('훈제오리볶음','🦆',15,[['오리고기',1,'400g'],['양파',1,'1개'],['양배추',0,'2장'],['파프리카',0,'1개'],['버섯',0,'한 줌']],['훈제오리를 팬에 볶아 기름을 내요.','양파·양배추·파프리카·버섯을 넣고 볶아요.','후추 약간으로 마무리해요.']),
  R('버섯볶음','🍄',10,[['버섯',1,'200g'],['양파',0,'1/2개'],['파프리카',0,'1/2개']],['버섯을 먹기 좋게 찢거나 썰어요.','기름에 양파와 함께 센 불로 볶아요.','소금·후추 또는 굴소스로 간해요.']),
  R('잡채','🍝',40,[['당면',1,'150g'],['시금치',1,'1/2단'],['당근',1,'1/3개'],['버섯',0,'한 줌'],['양파',0,'1/2개'],['돼지고기',0,'100g']],['당면을 삶아 간장·설탕·참기름에 버무려요.','채소와 고기를 각각 볶아요.','모두 합쳐 간장·참기름·깨로 무쳐요.']),
  R('부대찌개','🍲',25,[['햄',1,'1/2캔'],['소시지',1,'5개'],['김치',1,'1/2컵'],['라면',0,'1개'],['두부',0,'1/3모'],['대파',0,'1대']],['냄비에 햄·소시지·김치·두부를 둘러 담아요.','고춧가루·간장·마늘 양념과 육수를 부어 끓여요.','라면 사리와 대파를 넣고 면이 익으면 완성.']),
  R('떡볶이','🌶️',20,[['떡',1,'300g'],['어묵',1,'2장'],['고추장',1,'2큰술'],['대파',0,'1대'],['양배추',0,'2장'],['계란',0,'삶은 것 2개']],['물 400ml에 고추장·고춧가루·설탕·간장을 풀어요.','떡과 어묵을 넣고 끓여요.','양배추·대파·삶은 계란을 넣고 졸여요.']),
  R('카레라이스','🍛',30,[['카레',1,'1봉(100g)'],['감자',1,'2개'],['당근',1,'1/2개'],['양파',1,'1개'],['돼지고기',0,'150g']],['고기와 채소를 깍둑썰어 볶아요.','물 600ml를 붓고 15분 끓여요.','불을 줄이고 카레가루를 풀어 걸쭉하게 끓여요.']),
  R('토마토달걀볶음','🍅',10,[['토마토',1,'2개'],['계란',1,'3개'],['대파',0,'약간']],['계란을 스크램블해 덜어 둬요.','파기름에 토마토를 볶아 즙을 내요.','계란을 다시 넣고 소금·설탕 약간으로 간해요.']),
  R('단호박찜','🎃',20,[['단호박',1,'1통']],['단호박을 깨끗이 씻어 반 갈라 씨를 빼요.','전자레인지 7~8분 또는 찜기에 15분 쪄요.','꿀이나 치즈를 올려도 맛있어요.']),
  R('고구마맛탕','🍠',25,[['고구마',1,'2개']],['고구마를 한입 크기로 썰어 물기를 빼요.','기름에 노릇하게 튀기듯 구워요.','설탕·물엿 시럽에 버무리고 깨를 뿌려요.']),
  R('두부조림','🧈',20,[['두부',1,'1모'],['대파',0,'1/2대'],['양파',0,'1/4개']],['두부를 도톰하게 썰어 노릇하게 부쳐요.','간장·고춧가루·설탕·마늘·물로 양념을 만들어요.','양념을 붓고 양파·대파와 함께 졸여요.']),
  R('참치김치찌개','🥫',20,[['참치',1,'1캔'],['김치',1,'1/4포기'],['두부',0,'1/2모'],['양파',0,'1/2개'],['대파',0,'1/2대']],['김치를 기름에 볶아요.','물 500ml를 붓고 끓여요.','참치·두부·양파·대파를 넣고 10분 더 끓여요.']),
  R('청경채볶음','🥬',10,[['청경채',1,'300g'],['마늘',0,'1큰술'],['버섯',0,'한 줌']],['청경채를 반 갈라 씻어요.','마늘을 기름에 볶아 향을 내요.','청경채·버섯을 넣고 굴소스로 빠르게 볶아요.']),
  R('전복버터구이','🐚',15,[['전복',1,'4마리'],['마늘',0,'3쪽']],['전복을 솔로 문질러 씻고 칼집을 내요.','버터에 마늘을 볶다가 전복을 넣어요.','간장 약간을 둘러 앞뒤로 구워요.']),
  R('아욱된장국','🍵',20,[['아욱',1,'1봉'],['된장',1,'1.5큰술'],['새우',0,'약간'],['대파',0,'약간']],['아욱을 바락바락 주물러 풋내를 빼요.','멸치육수에 된장을 풀고 아욱·새우를 넣어요.','10분 끓이고 대파를 넣어요.']),
  R('미나리전','🥞',20,[['미나리',1,'1봉'],['오징어',0,'1/2마리'],['계란',0,'1개']],['미나리를 5cm 길이로 썰어요.','부침가루·물·계란으로 반죽해 미나리·오징어를 섞어요.','팬에 얇게 펴서 바삭하게 부쳐요.']),
  R('떡만둣국','🥟',20,[['만두',1,'6개'],['떡',1,'1컵'],['계란',0,'1개'],['대파',0,'약간']],['육수(또는 사골)를 끓여요.','떡과 만두를 넣고 떠오를 때까지 끓여요.','계란을 풀어 넣고 대파로 마무리해요.']),
  R('배추된장국','🥬',20,[['배추',1,'1/4통'],['된장',1,'1.5큰술'],['멸치',0,'육수용 한 줌'],['대파',0,'약간']],['멸치로 육수를 내요.','된장을 풀고 배추를 넣어 끓여요.','대파를 넣고 국간장으로 간해요.']),
  R('명란계란말이','🥚',10,[['명란',1,'1줄'],['계란',1,'4개'],['대파',0,'약간']],['계란을 풀고 대파를 넣어요.','계란물을 얇게 붓고 명란을 올려 말아요.','남은 계란물로 반복해 도톰하게 말아요.']),
  R('황태국','🐟',20,[['황태',1,'한 줌'],['계란',0,'1개'],['대파',0,'약간'],['참기름',0,'1큰술']],['황태채를 물에 살짝 적셔 참기름에 볶아요.','물 800ml를 붓고 끓여요.','계란을 풀어 넣고 대파·국간장으로 마무리해요.']),
  R('감자채볶음','🥔',15,[['감자',1,'2개'],['양파',0,'1/2개'],['당근',0,'약간']],['감자를 채 썰어 찬물에 전분을 빼요.','기름에 감자를 볶다가 양파·당근을 넣어요.','소금·후추로 간해요.']),
  R('파프리카 소고기볶음','🫑',15,[['소고기',1,'200g'],['파프리카',1,'2개'],['양파',0,'1/2개']],['소고기를 간장·설탕·마늘에 재워요.','고기를 볶다가 채 썬 파프리카·양파를 넣어요.','센 불에 빠르게 볶아 아삭하게 완성해요.']),
  R('우동','🍜',10,[['우동면',1,'2인분'],['어묵',0,'1장'],['대파',0,'약간'],['계란',0,'1개']],['물에 동봉 스프(또는 쯔유)를 풀고 끓여요.','우동면·어묵을 넣고 2~3분 끓여요.','대파·계란을 올려요.'])
];

// 손으로 쓴 레시피의 분류
var HAND_CAT = {'김치찌개':'국&찌개','된장찌개':'국&찌개','순두부찌개':'국&찌개','콩나물국':'국&찌개','소고기미역국':'국&찌개','부대찌개':'국&찌개','참치김치찌개':'국&찌개','아욱된장국':'국&찌개','떡만둣국':'국&찌개','배추된장국':'국&찌개','황태국':'국&찌개','닭볶음탕':'국&찌개',
  '김치볶음밥':'밥','새우볶음밥':'밥','연어덮밥':'밥','카레라이스':'밥','떡볶이':'일품','우동':'일품','삼겹살 상추쌈':'일품','잡채':'일품','고구마맛탕':'후식','단호박찜':'후식'};
// 추가 레시피(src/hand_recipes.js): 분류·인분을 직접 적고, 사진은 assets/recipes/ (출처가 없으면 AI 생성 이미지)
var _hm = (typeof HAND_MORE_RAW !== 'undefined') ? {raw:HAND_MORE_RAW, cr:HAND_IMG_CREDIT} : null;
if (!_hm && typeof require !== 'undefined'){ try { var _hmm = require('./hand_recipes.js'); _hm = {raw:_hmm.HAND_MORE_RAW, cr:_hmm.HAND_IMG_CREDIT}; } catch(e){} }
var HAND_IMG_CREDITS = _hm ? _hm.cr : {};
if (_hm) _hm.raw.forEach(function(a){
  var r = R(a[0], a[1], 0, a[4], a[5]); r.cat = a[2]; r.serv = a[3]; r.img = 'assets/recipes/' + a[6] + '.webp';
  if (_hm.cr[a[6]]) r.imgCredit = _hm.cr[a[6]]; else r.imgAi = true;
  RECIPES.push(r);
});
RECIPES.forEach(function(r){ r.cat = r.cat || HAND_CAT[r.name] || '반찬'; r.src = 'hand'; });

// ---- 공공데이터 레시피 (식품안전나라 COOKRCP01) → 레시피 객체 ----
var PUB_EMOJI = {'반찬':'🥢','국&찌개':'🍲','일품':'🍽️','밥':'🍚','후식':'🍮','기타':'🥄'};
var IMG_BASE = 'https://www.foodsafetykorea.go.kr/';
function expandPub(raw, cats){
  return (raw||[]).map(function(a){
    var cat = cats[a[2]] || '기타';
    var ings = a[5] ? a[5].split(',').map(function(t){ var main = /\*$/.test(t); return {k:t.replace('*',''), main:main, amt:''}; }) : [];
    // '떡갈비'(다진 고기 반찬)는 떡이 아니에요 → 떡이 따로 없으면 떡 재료에서 빼요
    if (!/떡(?!갈비)/.test(a[1] + ' ' + (a[6]||''))) ings = ings.filter(function(i){ return i.k !== '떡'; });
    var img = a[4] ? (/^https?:/.test(a[4]) ? a[4].replace(/^http:/,'https:') : IMG_BASE + a[4]) : '';
    return {name:a[1], emoji:PUB_EMOJI[cat]||'🥄', cat:cat, kcal:(a[3] >= 5 && a[3] <= 1200) ? a[3] : null, /* 1kcal·1311kcal 같은 데이터 오류는 빼요 */ img:img, ings:ings, parts:a[6], steps:a[7].split('\n'), src:'pub', seq:a[0]};
  });
}
var _pub = (typeof PUB_RAW !== 'undefined') ? {raw:PUB_RAW, cats:PUB_CATS, meta:PUB_META} : null;
if (!_pub && typeof require !== 'undefined'){ try { var _m = require('./pub_data.js'); _pub = {raw:_m.PUB_RAW, cats:_m.PUB_CATS, meta:_m.PUB_META}; } catch(e){} }
var PUB_INFO = _pub ? _pub.meta : null;
var PUB_RECIPES = _pub ? expandPub(_pub.raw, _pub.cats) : [];
var ALL_RECIPES = (function(){
  var seen = {}, out = [];
  RECIPES.concat(PUB_RECIPES).forEach(function(r){ var k = r.name.replace(/\s/g,''); if (seen[k]) return; seen[k] = 1; out.push(r); });
  out.forEach(function(r){ r.q = (r.name + ' ' + r.cat + ' ' + r.ings.map(function(i){ return i.k; }).join(' ') + ' ' + (r.parts||'')).replace(/\s+/g,'').toLowerCase(); });
  return out;
})();
var RECIPE_CATS = ['반찬','국&찌개','일품','밥','후식','기타'];

// ---- 레시피 종류 필터: 자취생 · 간편식품 (데이터에 없는 분류라 아래 규칙으로 정해요) ----
// 자취생: 혼자 사는 사람이 부담 없이 — 후식·기타가 아닌 끼니 요리이고, 재료 줄(양념 포함)이 7개 이하(기본 레시피는 아래),
//         비싼 재료(소고기·전복·갈치·연어·문어 등)가 없는 것. 기본 레시피는 재료 5개 이하·주재료 2개 이하.
// 간편식품: 마트에서 파는 가공·즉석 식품(라면·만두·햄·소시지·참치캔·어묵·맛살·카레/짜장·떡·우동면)이 주재료인 요리(기본 레시피는 부재료여도),
//         또는 지은 밥(=즉석밥)으로 만드는 요리. (후식은 빼요, 조리시간은 안 써요)
var CONV_ING = ['라면','만두','햄','소시지','참치','어묵','맛살','카레','떡','우동면'];
var PRICEY_RE = /전복|갈치|대게|랍스터|장어|한우|관자|킹크랩|송이버섯|트러플|캐비어|와규|등심|안심|굴비|민어|도미|문어|낙지|꽃게|연어|소고기|쇠고기|소불고기|차돌/;
function cookedRice(r){
  return r.ings.some(function(i){ return i.k === '쌀' && /밥/.test(i.amt||''); }) || /(^|[\s,])(흰\s*|현미\s*|잡곡\s*|찬\s*)?(쌀)?밥\s*\d/.test(r.parts||'');
}
function ingLines(r){ return r.src === 'pub' ? String(r.parts||'').split(/,|\n/).filter(function(x){ return x.trim(); }).length : r.ings.length; }
function recipeTags(r){
  var meal = r.cat !== '후식' && r.cat !== '기타';
  var text = r.name + ' ' + (r.parts||'') + ' ' + r.ings.map(function(i){ return i.k; }).join(' ');
  var jachi = meal && !PRICEY_RE.test(text) && (r.src === 'pub' ? ingLines(r) <= 7 : (r.ings.length <= 5 && r.ings.filter(function(i){ return i.main; }).length <= 2));
  var quick = r.cat !== '후식' && (r.ings.some(function(i){ return CONV_ING.indexOf(i.k) >= 0 && (i.main || r.src !== 'pub'); }) || cookedRice(r));
  return {jachi:jachi, quick:quick};
}
ALL_RECIPES.forEach(function(r){ var t = recipeTags(r); r.jachi = t.jachi; r.quick = t.quick; r.rice = cookedRice(r); });
var RECIPE_KINDS = [['jachi','자취생'],['quick','간편식품']];
// kinds: [] 또는 ['jachi','quick'] — 하나라도 맞으면 통과(합집합)
function kindMatch(r, kinds){
  if (!kinds || !kinds.length) return true;
  for (var i=0;i<kinds.length;i++) if (r[kinds[i]]) return true;
  return false;
}

// 검색·분류 필터 (q: 검색어, cat: ''=전체)
function filterRecipes(list, q, cat, getR, kinds, ap){
  getR = getR || function(x){ return x; };
  var words = String(q||'').toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(function(x){
    var r = getR(x);
    if (cat && r.cat !== cat) return false;
    if (!kindMatch(r, kinds)) return false;
    if (ap && applianceHidden(r, ap)) return false;
    for (var i=0;i<words.length;i++) if (r.q.indexOf(words[i]) < 0) return false;
    return true;
  });
}

// ---- 없는 가전제품 필터: 레시피 이름·만드는 법을 문장(줄바꿈·마침표)마다 보고, 대안 없이 가전제품을 쓰는 문장이 하나라도 있으면 「필요」 ----
var APPLIANCES = [
  {k:'oven', l:'오븐 없음', re:/오븐/},
  {k:'steamer', l:'찜기 없음', re:/찜기|찜통/},
  {k:'airfryer', l:'에어프라이어 없음', re:/에어\s*프라이어|에어프라이기/}
];
// 같은 문장에 대안(또는·없으면·대신·찌거나 …)이 있으면 꼭 필요한 건 아니에요
var APPLIANCE_ALT = /또는|혹은|없으면|없다면|없을\s*경우|대신|대체|(찌|삶|굽|볶|끓이|데우|익히)거나|거나\s*(찜|전자|오븐|팬|끓)/;
function recipeAppliances(r){
  var ss = (r.name + '\n' + [].concat(r.steps || []).join('\n')).split(/[\n.]/), out = {};
  APPLIANCES.forEach(function(a){ out[a.k] = ss.some(function(x){ return a.re.test(x) && !APPLIANCE_ALT.test(x); }); });
  return out;
}
function normAp(v){ var o = {}; APPLIANCES.forEach(function(a){ o[a.k] = !!(v && v[a.k] === true); }); return o; }
function apNeeds(r){ return r.needs || (r.needs = recipeAppliances(r)); }
// 에어프라이어 레시피는 오븐으로 대신할 수 있어요 → 「오븐 없음」도 켜야 숨겨요
function apRuleHides(k, n, ap){ return k === 'airfryer' ? !!(ap.airfryer && ap.oven && n.airfryer) : !!(ap[k] && n[k]); }
function applianceHidden(r, ap){ if (!ap) return false; var n = apNeeds(r); for (var i = 0; i < APPLIANCES.length; i++) if (apRuleHides(APPLIANCES[i].k, n, ap)) return true; return false; }
// 버튼마다 실제로 숨기는(켰을 때 숨길) 개수 — 에어프라이어는 「오븐 없음」이 켜져 있을 때만 숨기므로 그때만 셈
function applianceCounts(list, ap, getR){
  getR = getR || function(x){ return x; }; ap = normAp(ap); var c = {};
  APPLIANCES.forEach(function(a){ var on = {}; on[a.k] = true; if (a.k === 'airfryer') on.oven = ap.oven; c[a.k] = 0;
    list.forEach(function(x){ if (apRuleHides(a.k, apNeeds(getR(x)), on)) c[a.k]++; }); });
  return c;
}
function apActiveCount(ap){ ap = normAp(ap); return APPLIANCES.filter(function(a){ return ap[a.k]; }).length; }
function apFryerHint(ap){ ap = normAp(ap); return ap.airfryer && !ap.oven; }

var PANTRY_NOTE = '간장·소금·설탕·고춧가루·식용유·후추·깨 같은 기본양념은 집에 있다고 가정했어요.';

// 선택된 마트들의 할인 목록 → 재료별 최적 딜
function buildDealIndex(deals, today){
  var idx = {};
  deals.forEach(function(d){
    if (!d.ing || !isActive(d, today)) return;
    (idx[d.ing] = idx[d.ing] || []).push(d);
  });
  Object.keys(idx).forEach(function(k){
    idx[k].sort(function(a,b){
      var ua = isUpcoming(a, today) ? 1 : 0, ub = isUpcoming(b, today) ? 1 : 0;
      if (ua !== ub) return ua - ub; // 오늘 적용되는 할인 우선
      // 할인율 우선(대용량 묶음이 '절약액'만 커서 1등 되는 것 방지), 같으면 절약액
      var ra = (!a.est && a.price!=null && a.orig) ? Math.round((a.orig-a.price)/a.orig*100) : -1;
      var rb = (!b.est && b.price!=null && b.orig) ? Math.round((b.orig-b.price)/b.orig*100) : -1;
      if (rb !== ra) return rb - ra;
      var sa = (!a.est && a.price!=null && a.orig!=null) ? a.orig-a.price : -1;
      var sb = (!b.est && b.price!=null && b.orig!=null) ? b.orig-b.price : -1;
      if (sb !== sa) return sb - sa;
      var pa = a.price==null ? 1e12 : a.price, pb = b.price==null ? 1e12 : b.price;
      return pa - pb;
    });
  });
  return idx;
}

// ---------- 한 끼(1인분) 가격 ----------
// 레시피 카드의 재료 가격은 팩 전체가 아니라 「한 끼에 쓰는 만큼」으로 보여 줘요 (할인 재료 탭은 실제 팩 가격 그대로).
//  · 팩 크기: 상품명의 g/kg/ml/L(×N입), 개/구/입/마리/봉/모/단/통/포기 → 그램으로 (개수는 재료별 한 개 무게로 환산)
//  · 한 끼 사용량: 레시피 분량 ÷ 인분 (공공 레시피=1인분 g 표기, 직접 다듬은 기본 레시피=2인분, 밥 1공기 요리는 1인분)
//    분량이 없거나 못 읽으면 재료별 1인분 기본값 (MEAL_DEFAULT_G)
//  · 한 끼 가격 = 팩 가격 × 사용량/팩 무게 (10원 단위 반올림; 100g당 가격이면 100g 기준으로 곱해요). 팩 크기를 모르면 null → 「1팩 기준」
var MEAL_DEFAULT_G = {돼지고기:150,소고기:150,닭고기:200,오리고기:150,순두부:175,두부:150,계란:80,양파:80,감자:150,고구마:150,당근:50,대파:30,애호박:100,단호박:150,양배추:100,배추:150,시금치:80,버섯:70,파프리카:75,상추:60,마늘:10,김치:100,어묵:70,소시지:60,햄:50,참치:50,고등어:150,오징어:120,새우:80,굴:100,갈치:150,전복:120,연어:120,콩나물:100,숙주:100,청경채:60,미나리:50,아욱:80,토마토:150,오이:100,떡:150,만두:180,라면:120,카레:25,된장:20,고추장:15,참기름:5,우동면:200,맛살:40,치즈:20,쌀:90,즉석밥:210,멸치:15,황태:20,명란:30,유부:20,우유:200,문어:100,낙지:120,꽃게:250,브로콜리:80,가지:100,마요네즈:15,새우젓:5,김:3,무:80,케첩:20};
// 한 개(단위) 무게 g. 숫자 하나면 '개' 기준
var PIECE_G = {양파:200,감자:150,고구마:200,당근:150,애호박:300,단호박:800,양배추:{통:1500,포기:1500,장:50,개:1500},배추:{포기:2500,통:2500,단:1000,장:50,개:2500},대파:{대:100,뿌리:100,단:800,개:100},두부:{모:300,개:300},순두부:{봉:350,개:350},계란:{개:55,구:55,알:55},마늘:{쪽:5,톨:5,통:40,개:5},파프리카:150,토마토:200,오이:200,브로콜리:{개:300,송이:300},버섯:{개:35,송이:35,봉:150,팩:150},시금치:{단:300,포기:30},미나리:{단:250},청경채:{포기:40,개:40},상추:{장:10,잎:10,봉:150},콩나물:{봉:300},숙주:{봉:300},고등어:{마리:400,손:800},갈치:{마리:500,토막:80},오징어:{마리:250},문어:{마리:500},낙지:{마리:150},꽃게:{마리:250},새우:{마리:25,미:25},전복:{마리:70,미:70,개:70},닭고기:{마리:1000},오리고기:{마리:1500},라면:{봉:120,개:120},만두:{개:30},소시지:{개:20},어묵:{장:30,개:30},햄:{캔:340,개:340},참치:{캔:150,개:150},맛살:{줄:20,개:20},김치:{포기:2500},즉석밥:{개:210,공기:210},우동면:{봉:200,개:200},치즈:{장:20},명란:{개:50,덩이:50},유부:{장:10},굴:{봉:300},가지:150,무:1200,김:{장:2.5}};
var UNIT_G = {큰술:15,스푼:15,작은술:5,티스푼:5,컵:200,줌:50,공기:210};
function pieceG(k, u){
  var w = PIECE_G[k];
  if (w && typeof w === 'object'){ if (w[u] != null) return w[u]; }
  else if (w != null && (u === '개' || u === '구' || u === '입' || u === '알' || u === '송이')) return w;
  if (UNIT_G[u] != null) return k === '쌀' && u === '공기' ? 90 : (k === '김치' && u === '컵' ? 150 : UNIT_G[u]);
  return null;
}
function numKo(t){ // '1/2' '1.5' '½' '6~8'
  t = String(t).replace('½', '1/2').replace('⅓', '1/3').replace('¼', '1/4').replace('⅔', '2/3');
  var m = t.match(/^(\d+(?:\.\d+)?)\s*[~\-]\s*(\d+(?:\.\d+)?)$/); if (m) return (+m[1] + +m[2]) / 2;
  m = t.match(/^(\d+)\s*\/\s*(\d+)$/); if (m) return +m[1] / +m[2];
  m = t.match(/^(\d+(?:\.\d+)?)$/); return m ? +m[1] : null;
}
var COUNT_U = '구|개입|입|개|마리|미|봉|모|단|통|포기|송이|캔|장|줄|토막|쪽|대|알';
// 팩 무게(g). 모르면 null
var _packMemo = {};
function packGrams(name, k){
  var key = k + '|' + name; if (key in _packMemo) return _packMemo[key];
  var n = String(name || '').replace(/\s+/g, ' '), g = null, m;
  if (/규격\s*상이|묶음|(^|[^가-힣])각($|[^가-힣])/.test(n) && !/\d\s*(kg|g|ml|l)\b/i.test(n)) { _packMemo[key] = null; return null; }
  var re = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l)(?![a-wyz])(?:\s*[x×*]\s*(\d+))?/ig, parts = [];
  while ((m = re.exec(n))) parts.push(m);
  if (parts.length){
    var q = function(x){ var v = +x[1], u = x[2].toLowerCase(); v *= (u === 'kg' || u === 'l') ? 1000 : 1; return v * (x[3] ? +x[3] : 1); };
    var plus = n.match(/(\d+(?:\.\d+)?\s*(?:kg|g))\s*\+\s*(\d+(?:\.\d+)?\s*(?:kg|g))/i); // 500g+500g
    g = plus ? parts.slice(0, 2).reduce(function(a, x){ return a + q(x); }, 0) : q(parts[0]);
    // 'g×4입' 처럼 뒤에 개수만 붙은 경우
    if (!parts[0][3]){ var after = n.slice(parts[0].index + parts[0][0].length).match(/^\s*[x×*]\s*(\d+)\s*(?:입|개|봉)?/); if (after) g *= +after[1]; }
  } else {
    m = n.match(new RegExp('(\\d+(?:\\.\\d+)?(?:\\s*[~\\-]\\s*\\d+)?)\\s*(' + COUNT_U + ')(?![가-힣])'));
    if (m && !/미기획/.test(m[0])){
      var cnt = numKo(m[1].replace(/\s/g, '')), u = m[2] === '개입' || m[2] === '구' ? '개' : m[2];
      var w = pieceG(k, u) || (u === '입' ? pieceG(k, '개') : null);
      if (cnt && w) g = cnt * w;
    } else {
      // 숫자 없는 단위만: '(개)' '(단)' '(대/마리, 해동)' '마리(대)' → 1단위
      var ure = new RegExp('(?:^|[(·\\s/,])(' + COUNT_U + ')(?=$|[)·,/\\s(])', 'g'), um;
      while (!g && (um = ure.exec(n))) g = pieceG(k, um[1]);
    }
  }
  _packMemo[key] = g && g > 0 ? g : null;
  return _packMemo[key];
}
// 레시피 분량 문자열 → g (못 읽으면 null). '약간'=5g, '한 줌'=50g, '몇 쪽'=15g
function amtGrams(t, k){
  t = String(t || '').trim(); if (!t) return null;
  var m = t.match(/\(\s*(\d+(?:\.\d+)?)\s*(kg|g|ml)\s*\)/i) || t.match(/(\d+(?:\.\d+)?)\s*(kg|g|ml)(?![a-z])/i);
  if (m) return +m[1] * (m[2].toLowerCase() === 'kg' ? 1000 : 1);
  if (/약간|조금|적당/.test(t)) return 5;
  if (/한\s*줌/.test(t)) return pieceG(k, '줌') || 50;
  if (/몇\s*쪽/.test(t)) return 15;
  m = t.match(new RegExp('([\\d./½⅓¼⅔~]+)\\s*(' + COUNT_U + '|큰술|작은술|스푼|티스푼|컵|공기|줌)'));
  if (m){ var c = numKo(m[1]), w = pieceG(k, m[2]) || pieceG(k, '개'); if (c && w) return c * w; }
  return null;
}
var MEAL_ALIAS = {계란:['달걀','계란'],소고기:['쇠고기','소고기','양지','우둔','사태','차돌','소불고기'],돼지고기:['돼지','삼겹','목살','앞다리','뒷다리'],닭고기:['닭'],오리고기:['오리'],즉석밥:['밥'],쌀:['쌀','밥'],라면:['라면'],우동면:['우동'],새우:['새우'],버섯:['버섯']};
function recipeServ(r){ if (r.src === 'pub') return 1; if (r.serv) return r.serv; return r.ings.some(function(i){ return /1\s*공기/.test(i.amt || ''); }) ? 1 : 2; }
// 한 끼에 쓰는 g
function mealGrams(r, ing){
  r._mg = r._mg || {};
  if (ing.k in r._mg) return r._mg[ing.k];
  var g = null, def = MEAL_DEFAULT_G[ing.k] || 80;
  if (r.src === 'pub' && r.parts){
    var terms = MEAL_ALIAS[ing.k] || [ing.k], sum = 0, hit = false;
    r.parts.split(/,\s*/).forEach(function(seg){
      if (/육수|가루|소스|스톡|즙|액젓/.test(seg) && !/^\S*(육수)?\s*(달걀|계란)/.test(seg)) return;
      if (!terms.some(function(t){ return seg.indexOf(t) >= 0; })) return;
      var v = amtGrams(seg.replace(/^.*?(?=\d)/, ''), ing.k);
      if (v != null && ing.k === '쌀' && /밥/.test(seg)) v = v * 90 / 210; // 지은 밥 g → 생쌀 g
      if (v != null){ sum += v; hit = true; }
    });
    if (hit) g = sum;
  } else if (ing.amt){
    var v = amtGrams(ing.amt, ing.k); if (v != null) g = v / recipeServ(r);
  }
  if (g == null || !(g > 0)) g = def;
  g = Math.min(g, def * 2.5); // 소스·곁들임까지 합쳐 너무 커지는 것 방지
  r._mg[ing.k] = g;
  return g;
}
function round10(v){ return Math.max(10, Math.round(v / 10) * 10); }
// ---- 기본 레시피 1인분 열량 어림 (kcal) ----
// 재료 분량(g) ÷ 인분 × 식품성분표 대략값(100g당 kcal, 농촌진흥청 국가표준식품성분표 기준으로 반올림한 값).
// 분량을 못 읽으면 1인분 기본값(MEAL_DEFAULT_G), 기름·설탕 양념은 요리 방식으로 조금 더해요. 10kcal 단위.
// 뼈·껍질째 무게(닭 1마리, 생선 1마리)는 먹는 부분만큼 낮춘 값이에요.
var KCAL_100G = {김치:20,돼지고기:250,소고기:200,닭고기:125,오리고기:300,두부:85,순두부:50,계란:140,대파:30,양파:35,된장:190,고추장:210,애호박:20,감자:70,고구마:130,
  당근:35,버섯:25,마늘:125,맛살:100,시금치:30,콩나물:30,참기름:900,어묵:140,쌀:360,햄:300,소시지:280,미역:15,상추:15,고등어:120,갈치:90,오징어:90,양배추:30,
  새우:90,굴:70,연어:200,파프리카:25,당면:350,라면:450,떡:230,카레:400,토마토:18,단호박:65,참치:230,청경채:15,전복:80,아욱:25,미나리:20,만두:220,배추:15,
  멸치:0,명란:130,황태:350,우동면:150,
  숙주:15,가지:20,오이:15,마요네즈:680,새우젓:60,김:400,무:20,케첩:110,치즈:300};
var KCAL_EXTRA = [ // [요리 이름 규칙, 레시피 전체에 더하는 kcal(기름·설탕·물엿·밀가루)]
  [/볶음|구이|말이|전$|부침/, 110], [/맛탕/, 300], [/불고기|제육|조림|떡볶이|잡채|닭볶음탕/, 60], [/전$/, 120]];
function estKcal(r){
  var n = recipeServ(r), sum = 0;
  r.ings.forEach(function(i){
    var g = i.amt ? amtGrams(i.amt, i.k) : null, per = g != null ? g / n : (MEAL_DEFAULT_G[i.k] || 50);
    if (i.k === '돼지고기' && /삼겹/.test(r.name)) per *= 330 / 250;
    sum += per * (KCAL_100G[i.k] || 50) / 100;
  });
  KCAL_EXTRA.forEach(function(x){ if (x[0].test(r.name)) sum += x[1] / n; });
  return Math.round(sum / 10) * 10;
}
RECIPES.forEach(function(r){ r.kcal = estKcal(r); r.kcalEst = true; });
// 한 끼 비율(0~1). 팩 크기를 모르면 null
function mealFrac(r, ing, d){
  var pg = packGrams(d.name, d.ing || ing.k);
  if (!pg && d.est && d.est.from) pg = packGrams(d.est.from, d.ing || ing.k); // 추정 가격은 어림에 쓴 지난 전단 상품(용량 있음) 기준
  if (!pg) return null;
  var use = mealGrams(r, ing);
  if (ing.k === '쌀' && /밥/.test(d.name)) use = use * 210 / 90; // 쌀(생쌀 90g) ↔ 지은 밥 상품(1공기 210g)
  return use / pg; // 100g당 가격이면 1보다 클 수 있어요 (150g = 100g 가격 × 1.5)
}
function scoreRecipe(recipe, idx){
  var mainTotal = 0, mainHit = 0, anyHit = 0, savings = 0, origSum = 0, saleSum = 0, mainCost = 0, nCost = 0, mOrig = 0, mSale = 0, mAll = true;
  var matched = [], missing = [];
  recipe.ings.forEach(function(ing){
    if (ing.main) mainTotal++;
    var list = idx[ing.k];
    if ((!list || !list.length) && ing.k === '쌀' && recipe.rice) list = idx['즉석밥']; // 지은 밥이 필요한 요리 ← 즉석밥 할인
    if (list && list.length){
      var best = list[0];
      if (ing.main) mainHit++;
      anyHit++;
      var f = best.price != null ? mealFrac(recipe, ing, best) : null;
      var meal = best.price != null ? (f != null ? {f:f, price:round10(best.price * f), orig:(best.orig > best.price ? round10(best.orig * f) : null)} : {f:null, price:best.price, orig:(best.orig > best.price ? best.orig : null)}) : null;
      if (ing.main && meal){ mainCost += meal.price; nCost++; }
      if (ing.main && meal && meal.orig){ mOrig += meal.orig; mSale += meal.price; if (meal.f == null) mAll = false; }
      if (ing.main && best.price!=null && best.orig!=null && best.orig > best.price) { savings += best.orig - best.price; origSum += best.orig; saleSum += best.price; }
      matched.push({ing:ing, deal:best, others:list.length-1, meal:meal});
    } else {
      missing.push({ing:ing});
    }
  });
  var ratio = mainTotal ? mainHit/mainTotal : 0;
  // 주재료 적중(최대 3개) + 비율 + 부재료 적중 + 절약액 + 직접 다듬은 기본 레시피 가산점
  var score = ratio*20 + Math.min(mainHit,3)*4 + Math.min(anyHit-mainHit,3)*1 + Math.min(savings/1000, 10)*0.4 + (recipe.src === 'pub' ? 0 : 6);
  return {recipe:recipe, mainTotal:mainTotal, mainHit:mainHit, anyHit:anyHit, ratio:ratio, savings:savings, origSum:origSum, saleSum:saleSum, savePct:(origSum ? Math.round(savings/origSum*100) : 0), mainCost:(nCost ? mainCost : null), mealOrig:mOrig, mealSale:mSale, mealSave:mOrig - mSale, mealPct:(mOrig ? Math.round((mOrig - mSale) / mOrig * 100) : 0), mealAll:mAll, matched:matched, missing:missing, score:score};
}

function rankRecipes(recipes, deals, today){
  var idx = buildDealIndex(deals, today);
  return recipes.map(function(r){ return scoreRecipe(r, idx); })
    .filter(function(s){ return s.mainHit > 0; })
    .sort(function(a,b){ return b.score - a.score || b.savings - a.savings; });
}

// ---------- 정렬 ----------
// 정렬 키마다 기본 방향(dir: -1 큰 값부터, 1 작은 값부터)과 [기본, 반대] 이름. 다시 누르면 rev 로 방향이 바뀌어요.
// 값이 없는 항목(정가 없는 할인·기간 없는 품목·열량 없는 레시피…)은 어느 방향이든 맨 뒤.
var DEAL_SORTS = [
  {k:'rec', l:['추천순']},
  {k:'off', dir:-1, l:['할인율 높은순','할인율 낮은순']},
  {k:'price', dir:1, l:['가격 낮은순','가격 높은순']},
  {k:'end', dir:1, l:['마감 임박순','마감 여유순']}
];
var RECIPE_SORTS = [
  {k:'rec', l:['추천순']},
  {k:'save', dir:-1, l:['절약률 높은순','절약률 낮은순']},
  {k:'cost', dir:1, l:['비용 낮은순','비용 높은순']},
  {k:'kcal', dir:1, l:['칼로리 낮은순','칼로리 높은순']}
];
function sortDef(defs, k){ for (var i = 0; i < defs.length; i++) if (defs[i].k === k) return defs[i]; return defs[0]; }
// 저장된 값 검사 → {k, rev}
function normSort(defs, v){ var d = sortDef(defs, v && v.k); return {k:d.k, rev: !!(d.dir && v && v.rev)}; }
// 같은 키를 다시 누르면 방향만 바꾸고(추천순 제외), 다른 키는 기본 방향으로
function nextSort(defs, cur, k){ var d = sortDef(defs, k); return {k:d.k, rev: d.dir && cur && cur.k === d.k ? !cur.rev : false}; }
function sortLabel(defs, cur){ var d = sortDef(defs, cur && cur.k); return d.l[d.dir && cur.rev ? 1 : 0]; }
// 화살표는 이름 뜻을 따라요: 높은·많은·큰·임박 → ↑, 낮은·적은·여유 → ↓ (오름/내림차순 기호가 아니에요)
// 레시피 탭 제목 아래 한 줄: 마트 이름 없이 공통 문구 + 개수 (재료 선택 > 마트 선택 > 아무것도 없음)
// 전체 개수는 제목 옆 작은 글씨(recipeTotalLabel)로 — 아무것도 안 골라 전부 보일 땐 숨김
function recipeSubtitle(o){
  var head = o.sel ? '선택한 재료로 만들 수 있는 레시피' : o.mart ? '선택한 마트의 할인 재료로 만들 수 있는 레시피' : '레시피';
  return head + ' <b>' + Number(o.n).toLocaleString('ko-KR') + '개</b>';
}
function recipeTotalLabel(o){ return (!o.sel && !o.mart && o.n === o.total) ? '' : '전체 ' + Number(o.total).toLocaleString('ko-KR') + '개'; }
function arrowOfLabel(l){ return /높은|많은|큰|임박/.test(l) ? '↑' : /낮은|적은|작은|여유/.test(l) ? '↓' : ''; }
function sortArrow(defs, cur){ var d = sortDef(defs, cur && cur.k); if (!d.dir) return ''; return arrowOfLabel(sortLabel(defs, cur)); }
function sortBy(list, val, dir){
  return list.map(function(x, i){ var v = val(x); return {x:x, v:(v == null || v !== v) ? null : v, i:i}; }).sort(function(a, b){
    var am = a.v === null, bm = b.v === null;
    if (am || bm) return (am - bm) || (a.i - b.i);
    return (a.v < b.v ? -1 : a.v > b.v ? 1 : 0) * dir || (a.i - b.i);
  }).map(function(o){ return o.x; });
}
function dealOffPct(d){ return !d.est && d.price != null && d.orig != null && d.orig > d.price ? (1 - d.price / d.orig) * 100 : null; }
var DEAL_SORT_VAL = {off:dealOffPct, price:function(d){ return d.price != null ? +d.price : null; }, end:function(d){ return d.end || null; }};
function sortDeals(deals, cur){
  var d = sortDef(DEAL_SORTS, cur && cur.k);
  if (!d.dir) return deals.slice();
  return sortBy(deals, DEAL_SORT_VAL[d.k], d.dir * (cur.rev ? -1 : 1));
}
// items: 점수 매긴 레시피({recipe,…}) 또는 레시피 그 자체
function recipeSortVal(k, x){
  var r = x.recipe || x, s = x.recipe ? x : null;
  if (k === 'save') return s && s.mealOrig > 0 && s.mealSave > 0 ? s.mealPct : null;
  if (k === 'cost') return s ? s.mainCost : null;
  if (k === 'kcal') return r.kcal > 0 ? r.kcal : null;
  return null;
}
function sortRecipes(list, cur, get){
  var d = sortDef(RECIPE_SORTS, cur && cur.k);
  if (!d.dir) return list.slice();
  get = get || function(x){ return x; };
  return sortBy(list, function(x){ return recipeSortVal(d.k, get(x)); }, d.dir * (cur.rev ? -1 : 1));
}

function formatWon(n){ return n==null ? '' : Number(n).toLocaleString('ko-KR') + '원'; }


// ---------- 화면용 품목 이름 정리 (deals.json 원문은 그대로, 검색·매칭도 원문으로) ----------
// '수입)돼지냉동대패삼겹 1kg(스페인산·봉)' → {title:'돼지냉동대패삼겹', meta:['스페인산','1kg','봉']}
var ORIGIN_COUNTRIES = '미국|호주|캐나다|칠레|스페인|뉴질랜드|멕시코|브라질|노르웨이|중국|베트남|태국|페루|덴마크|네덜란드|독일|프랑스|이탈리아|아일랜드|러시아|원양|칠레|필리핀|에콰도르|남아공|오스트리아|벨기에|헝가리|폴란드|핀란드|아르헨티나|우루과이|인도네시아|일본|대만|이스라엘|터키|영국|스코틀랜드';
var ORIGIN_RE = new RegExp('^(국산|국내산|수입|수입산|원산지별도표기|원산지 별도표기|(?:'+ORIGIN_COUNTRIES+')(?:산)?|[가-힣]{1,6}산)$');
var LEAD_ORIGIN_RE = new RegExp('^(국산|국내산|수입산?|(?:'+ORIGIN_COUNTRIES+')산)\\s+');
var SPEC_WORD_RE = /^(각|개|팩|봉|BOX|박스|망|단|통|송이|마리|판|구|냉장|냉동|해동|대|중|소|특|대란|특란|왕란|중란|행사|기획|상품별 규격 상이|규격 상이|[12]\+*등급|1\+\+등급|무항생제|약\s*\S+)$/i;
var SIZE_TAIL_RE = /\s+((?:약\s*)?\d[\d.,~\-]*\s*(?:kg|g|ml|l|cm|입|개입|개|구|마리|봉|팩)(?:\s*[x×*]\s*\d+\s*(?:입|개|봉|T)?)?)$/i;
function nameOrigin(t){ return ORIGIN_RE.test(t) && !/^(유명|고|광|부)산$/.test(t); }
function nameSpecPart(t){
  t = t.trim(); if (!t) return true;
  if (nameOrigin(t) || /^\d|^(약|각)\s*\d/.test(t) || SPEC_WORD_RE.test(t)) return true;
  return t.split('/').every(function(x){ x = x.trim(); return x && (nameOrigin(x) || /^\d/.test(x) || SPEC_WORD_RE.test(x)); });
}
function splitDealName(raw){
  var name = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
  var origins = [], specs = [], uses = [], brand = '';
  var m = name.match(/^([^()\s]{1,8})\)\s*/); // 'CJ)햇반', '수입)소…'
  if (m){ if (nameOrigin(m[1])) origins.push(m[1]); else brand = m[1]; name = name.slice(m[0].length); }
  // 괄호 묶음 — 닫는 괄호가 없으면 끝까지
  var out = '', i = 0;
  while (i < name.length){
    var c = name[i];
    if (c !== '(') { out += c; i++; continue; }
    var depth = 1, j = i + 1;
    while (j < name.length && depth){ if (name[j] === '(') depth++; else if (name[j] === ')') depth--; j++; }
    var inner = name.slice(i + 1, depth ? j : j - 1), parts = inner.split(/\s*·\s*|\s*,(?!\d{3})\s*/).map(function(x){ return x.replace(/^[가-힣]{1,4}:\s*(?=\S)/, function(l, o, str){ return nameOrigin(str.slice(l.length)) ? '' : l; }); }).filter(Boolean);
    var ok = parts.length && parts.every(function(x){ return /용$/.test(x) || nameSpecPart(x); });
    if (ok){
      parts.forEach(function(x){ if (/용$/.test(x) && !nameSpecPart(x)) uses.push(x); else if (nameOrigin(x)) origins.push(x); else specs.push(x); });
      out += ' ';
    } else out += '(' + inner + (depth ? '' : ')');
    i = j;
  }
  var title = out.replace(/\s+/g, ' ').trim();
  var lm = title.match(LEAD_ORIGIN_RE); if (lm && title.length > lm[0].length){ origins.unshift(lm[1]); title = title.slice(lm[0].length); }
  var tm = title.match(SIZE_TAIL_RE); if (tm && title.length > tm[0].length + 1){ specs.unshift(tm[1]); title = title.slice(0, title.length - tm[0].length).trim(); }
  if (uses.length) title += ' ' + uses.join(' ');
  if (brand) title = brand + ' ' + title;
  title = title.replace(/\s+/g, ' ').trim();
  if (!title) return {title: String(raw == null ? '' : raw).trim(), meta: []};
  // 나라가 따로 있으면 '수입'은 빼요
  if (origins.some(function(o){ return !/^(수입|수입산)$/.test(o); })) origins = origins.filter(function(o){ return !/^(수입|수입산)$/.test(o); });
  var meta = [], seen = {};
  origins.concat(specs).forEach(function(x){ x = x.replace(/(\d(?:kg|g|ml|l)?)\s*[x×*]\s*(\d)/gi, '$1×$2').trim(); if (x && !seen[x]){ seen[x] = 1; meta.push(x); } });
  return {title: title, meta: meta};
}

// ---- 할인 재료 키워드 검색 (대소문자·띄어쓰기 무시, 키워드 중 하나라도 맞으면 OK) ----
function normKw(s){ return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); }
function addKw(list, raw){ // 빈 값·중복(정규화 기준)은 무시
  var v = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim(), k = normKw(v);
  if (!k || list.some(function(x){ return normKw(x) === k; })) return list;
  return list.concat([v]);
}
function dealKwHay(d){
  var sp = splitDealName(d.name);
  return normKw([d.name, sp.title, d.ing, d.cat, d.kind, d.martName].filter(Boolean).join('|'));
}
function dealMatchesKw(d, kws){
  if (!kws || !kws.length) return true;
  var hay = dealKwHay(d);
  return kws.some(function(k){ k = normKw(k); return !!k && hay.indexOf(k) >= 0; });
}
if (typeof module !== 'undefined') module.exports = {isNonFoodName:isNonFoodName, isFoodWholesale:isFoodWholesale, FOOD_NAME_RE:FOOD_NAME_RE, estKcal:estKcal, KCAL_100G:KCAL_100G, packGrams:packGrams, amtGrams:amtGrams, mealGrams:mealGrams, mealFrac:mealFrac, round10:round10, recipeServ:recipeServ, MEAL_DEFAULT_G:MEAL_DEFAULT_G, DEAL_SORTS:DEAL_SORTS, arrowOfLabel:arrowOfLabel, recipeSubtitle:recipeSubtitle, recipeTotalLabel:recipeTotalLabel, RECIPE_SORTS:RECIPE_SORTS, normSort:normSort, nextSort:nextSort, sortLabel:sortLabel, sortArrow:sortArrow, sortDeals:sortDeals, sortRecipes:sortRecipes, dealOffPct:dealOffPct, recipeSortVal:recipeSortVal, normKw:normKw, addKw:addKw, dealMatchesKw:dealMatchesKw, splitDealName:splitDealName, isUpcoming:isUpcoming, NON_FOOD_RE:NON_FOOD_RE, detectBrand:detectBrand, haversineKm:haversineKm, parseMarts:parseMarts, MART_TILE:MART_TILE, martTileKeys:martTileKeys, martsFromRows:martsFromRows, guessIng:guessIng, dealIng:dealIng, cvsBrandOf:cvsBrandOf, get DEALS(){ return DEALS; }, get RAW_DEALS(){ return RAW_DEALS; }, setDealsData:setDealsData, get DEALS_META(){ return DEALS_META; }, RECIPES:RECIPES, ALL_RECIPES:ALL_RECIPES, HAND_IMG_CREDITS:HAND_IMG_CREDITS, PUB_RECIPES:PUB_RECIPES, PUB_INFO:PUB_INFO, filterRecipes:filterRecipes, APPLIANCES:APPLIANCES, APPLIANCE_ALT:APPLIANCE_ALT, recipeAppliances:recipeAppliances, normAp:normAp, applianceHidden:applianceHidden, applianceCounts:applianceCounts, apActiveCount:apActiveCount, apFryerHint:apFryerHint, convOf:convOf, CONV_CAT:CONV_CAT, recipeTags:recipeTags, kindMatch:kindMatch, RECIPE_KINDS:RECIPE_KINDS, get DEALS_BUILT(){ return DEALS; }, RECIPE_CATS:RECIPE_CATS, buildDealIndex:buildDealIndex, scoreRecipe:scoreRecipe, rankRecipes:rankRecipes, isActive:isActive, setToday:function(t){TODAY_FIXED=t;}, ING_LIST:ING_LIST, BRANDS:BRANDS, get SOURCES(){ return SOURCES; }};
