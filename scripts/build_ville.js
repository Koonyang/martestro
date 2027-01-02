// 안드로이드 비서 앱 「빌레」용 추천 파일(data/ville.json). 사이트와 같은 rankRecipes 로 마트마다 따로 순위를 매겨요.
// 모양을 바꾸면 version 을 올리고 Project-EVE 의 core/food 도 같이 고쳐요.
const MAX = 200;
const NAMES = {topmart:'탑마트', emart24:'이마트24', emart:'이마트', homeplus:'홈플러스', lottemart:'롯데마트', costco:'코스트코', cu:'CU', seven:'세븐일레븐'};

// 공공 레시피는 사이트가 아는 재료만 ings 에 있어서(대구지리탕 → 콩나물) 그것만 보면 틀린 가격이 돼요.
// 재료표 글(parts)을 다 읽어 한 끼에 20g 넘게 쓰는 것을 모두 주재료로 보고, 할인 중인 것과 따로 살 것으로 나눠요.
const HEAVY_G = 20;
// 집에 있다고 보는 것: 물·육수·양념·가루·밥
const PANTRY = /^(?:찬|뜨거운|따뜻한)?\s*물$|뜨물|마물$|전분물|육수|국물|설탕|소금|간장|식초|기름|오일|올리브유|식용유|가루|전분|소스|케첩|마요네즈|머스터드|맛술|미림|청주|와인|올리고당|물엿|조청|시럽|꿀|청$|즙|액$|액젓|된장|고추장|쌈장|드레싱|버터|후추|깨$|쌀|밥|백미|현미|잡곡|^얼음|다시마/;
const NOTE = /(?:다진|삶은|채썬|불린)\s*것|^(?:[가-힣]*(?:양념장?|육수|소스|반죽|드레싱|고명|재료|주재료|부재료|장식|토핑)\s+)+|(?:다진|채\s*썬|어슷\s*썬|불린|삶은|데친|말린|손질한|슬라이스|저민|으깬|구운|볶은|저염|국산|냉동|익힌|찐)\s*/g;

// 결과의 unsure: 양을 못 읽은 재료가 있는지 (있으면 가격을 말하지 않아요)
function partItems(parts, L){
  const out = []; out.unsure = false; out.light = 0;
  String(parts || '').replace(/\([^)]*\)/g, '').split(/[,\n]/).forEach(x => {
    x = x.replace(/^[^:：]*[:：]/, '').trim();
    if (!x || /약간|적당량|조금/.test(x)) return;
    const m = x.match(/^([^\d]*[가-힣])[^가-힣\d]*(\d+(?:\.\d+)?)\s*(g|ml|㎖|개|마리|장|모|봉|줄|대)?/i);
    const name = (m ? m[1] : x).replace(NOTE, '').trim();
    if (!name || PANTRY.test(name)) return;
    if (!m || /각$/.test(name)) { out.unsure = true; return; }
    const counted = m[3] && !/^(g|ml|㎖)$/i.test(m[3]), g = counted ? 50 : +m[2]; // 개수로 적힌 것(달걀 1개)은 늘 주재료로
    if (!counted && g < HEAVY_G) { out.light += g; return; } // 조금씩 쓰는 재료는 이름은 빼고 무게만 세요
    const k = L.guessIng(name), old = out.find(o => k ? o.k === k : o.name === name);
    if (old) old.g += g; else out.push({name, k, g});
  });
  return out;
}

// 한 끼 몫을 계산할 수 있는지 (한 끼에 팩 하나를 넘게 쓰는 건 100g 단가가 아니면 팩 크기를 잘못 읽은 거예요: 만두 「(2입)」)
const priced = m => m.meal && m.meal.f != null && (m.meal.f <= 1 || /100\s*g/i.test(m.deal.name));

function menu(s, L){
  const r = s.recipe, pub = r.src === 'pub';
  let main, miss, unsure = false;
  if (pub) {
    const items = partItems(r.parts, L), hit = i => s.matched.find(m => m.ing.k === i.k);
    main = items.filter(hit).map(hit); miss = items.filter(i => !hit(i));
    const sum = l => l.reduce((a, i) => a + i.g, 0);
    if (!main.length || sum(items.filter(hit)) < (sum(items) + items.light) / 2) return null; // 할인 재료가 절반도 안 되면 할인 메뉴라고 할 수 없어요
    miss = miss.map(i => i.name); unsure = items.unsure || items.light > sum(items) / 4;
  } else {
    main = s.matched.filter(m => m.ing.main); miss = s.missing.filter(m => m.ing.main).map(m => m.ing.k);
  }
  // 따로 살 게 없고 한 끼 몫을 모두 계산할 수 있을 때만 가격을 말해요
  const known = !miss.length && !unsure && main.every(priced), sale = main.map(m => m.ing.k);
  return {
    name: r.name, cat: r.cat, score: Math.round(s.score * 100) / 100,
    cost: known ? main.reduce((a, m) => a + m.meal.price, 0) : null, est: known && main.some(m => !!m.deal.est),
    until: main.map(m => m.deal.end).filter(Boolean).sort()[0] || null, easy: !!r.jachi, sale, miss,
    // "재료 / 재료표 전체나 만드는 법": 바라는 재료는 앞에서만, 못 먹는 재료는 뒤까지 찾아요
    parts: [...new Set(r.ings.map(i => i.k).concat(miss))].join(', ') + ' / ' + (pub ? r.parts : [].concat(r.steps || []).join(' ')).replace(/\s+/g, ' '),
  };
}

function buildVille(L, today){
  today = today || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
  const marts = {};
  Object.keys(L.DEALS).filter(b => NAMES[b]).forEach(b => {
    const deals = L.DEALS[b].filter(d => L.isActive(d, today) && !L.isUpcoming(d, today));
    const list = L.rankRecipes(L.ALL_RECIPES, deals, today).filter(s => s.recipe.cat !== '후식' && s.recipe.cat !== '기타');
    marts[b] = {name: NAMES[b], menus: list.map(s => menu(s, L)).filter(Boolean).slice(0, MAX)};
  });
  return {version: 1, updated: L.DEALS_META.updated, marts};
}
module.exports = {buildVille, partItems};
