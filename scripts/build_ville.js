// 안드로이드 비서 앱 「빌레」용 추천 파일(data/ville.json). 사이트와 같은 rankRecipes 로 마트마다 따로 순위를 매겨요.
// 모양을 바꾸면 version 을 올리고 Project-EVE 의 core/food 도 같이 고쳐요.
const MAX = 150;
const NAMES = {topmart:'탑마트', emart24:'이마트24', emart:'이마트', homeplus:'홈플러스', lottemart:'롯데마트', costco:'코스트코', cu:'CU', seven:'세븐일레븐'};

function menu(s){
  const r = s.recipe, sale = s.matched, main = sale.filter(m => m.ing.main);
  // 주재료를 모두 할인 중이고 한 끼 몫을 계산할 수 있을 때만 가격을 말해요
  // (한 끼에 팩 하나를 넘게 쓰는 건 100g 단가가 아니면 팩 크기를 잘못 읽은 거예요: 만두 「(2입)」)
  const known = s.mainHit === s.mainTotal && main.every(m => m.meal && m.meal.f != null && (m.meal.f <= 1 || /100\s*g/i.test(m.deal.name)));
  const ends = main.map(m => m.deal.end).filter(Boolean).sort();
  return {
    name: r.name, cat: r.cat, score: Math.round(s.score * 100) / 100,
    cost: known ? s.mainCost : null, est: known && main.some(m => !!m.deal.est),
    until: ends[0] || null, easy: !!r.jachi,
    sale: main.map(m => m.ing.k), miss: s.missing.filter(m => m.ing.main).map(m => m.ing.k),
    // 못 먹는 재료를 거를 때 찾는 글 (부재료·양념까지)
    parts: [...new Set(r.ings.map(i => i.k))].join(', ') + ' / ' + [].concat(r.steps || []).join(' '),
  };
}

// 공공 레시피는 알아본 재료만 주재료로 잡혀서(대구지리탕 → 콩나물) 말로 권하면 틀린 가격·재료가 돼요. 재료를 다 적은 기본 레시피만 써요.
function buildVille(L, today){
  const k = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); // 한국 날짜
  today = today || k;
  const marts = {};
  Object.keys(L.DEALS).filter(b => NAMES[b]).forEach(b => {
    const deals = L.DEALS[b].filter(d => L.isActive(d, today) && !L.isUpcoming(d, today));
    const list = L.rankRecipes(L.ALL_RECIPES.filter(r => r.src !== 'pub'), deals, today).filter(s => s.recipe.cat !== '후식' && s.recipe.cat !== '기타');
    marts[b] = {name: NAMES[b], menus: list.slice(0, MAX).map(menu)};
  });
  return {version: 1, updated: L.DEALS_META.updated, marts};
}
module.exports = {buildVille};
