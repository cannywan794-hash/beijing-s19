'use strict';
const D=window.GUIDE_DATA,$=s=>document.querySelector(s);
const guideVersion=document.createElement('p');
guideVersion.className='guide-version';
guideVersion.textContent=`封狼居胥历史资料 · ${D.version.channel} ${D.version.resourceVersion} · ${D.version.verifiedAt} 核对。决水下邳的武将和词条请以当季游戏为准。`;
$('.page-container').prepend(guideVersion);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const highlight=t=>esc(t).replace(/\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)*%?/g,m=>`<mark>${m}</mark>`);
const fmt=n=>Number(n).toLocaleString('zh-CN');
let saved = new Set();
let kind='normal',quality=0,rewardMode='first',chapter=0,toastTimer;
const ALL=[...D.buffs,...D.special];
const sorted=list=>[...list].sort((a,b)=>b.quality-a.quality||Number(a.id)-Number(b.id));
const image=(b,cls='game-icon')=>`<span class="${cls} seal-mark" aria-hidden="true">${esc(b.name[0])}</span>`;
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1400)}
const favoritesKey = 's18-saved';
const knownCards = new Set(ALL.map(b => b.id));
function readFavorites(raw) {
  const ids = JSON.parse(raw || '[]');
  if (!Array.isArray(ids)) throw Error('收藏格式无效');
  return new Set(ids.map(String).filter(id => knownCards.has(id)));
}
try { saved = readFavorites(localStorage.getItem(favoritesKey)); } catch {}
window.addEventListener('storage',event=>{
  if(event.key!==favoritesKey && event.key!==null) return;
  try { saved = readFavorites(event.newValue); } catch { return; }
  renderCards();
});
function toggleFavorite(id) {
  const adding = !saved.has(id);
  if(adding) saved.add(id);
  else saved.delete(id);
  try {
    localStorage.setItem(favoritesKey,JSON.stringify([...saved]));
    toast(adding ? '已收藏' : '已取消收藏');
  } catch {
    toast('浏览器无法保存收藏，本次修改仅在当前页面有效');
  }
  renderCards();
}
function rarityButtons(){const options=[{q:0,name:'全部品质'},...[4,3,2,1].map(q=>({q,name:['','蓝色','紫色','金色','红色'][q]}))];$('#rarity-filter').innerHTML=options.map(({q,name})=>`<button data-quality="${q}" class="quality-${q} ${quality===q?'active':''}">${name}</button>`).join('')}
function setKind(value, view = {}) {
  kind = value;
  quality = view.quality || 0;
  $('#search').value = view.query || '';
  $('#bond-filter').value = view.bond || '';
  document.querySelectorAll('[data-kind]').forEach(button => {
    const selected = button.dataset.kind === kind;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-selected', String(selected));
  });
  $('#rarity-filter').hidden = kind === 'special';
  $('.select-control').hidden = kind === 'special';
  rarityButtons();
  renderCards();
}
function card(b){const special=b.quality===5;return `<article class="buff-card quality-${b.quality} ${special?'exclusive-card':''}" data-buff="${b.id}" id="buff-${b.id}" tabindex="-1"><button class="favorite ${saved.has(b.id)?'active':''}" data-favorite="${b.id}" aria-label="${saved.has(b.id)?'取消收藏':'收藏'}${esc(b.name)}" aria-pressed="${saved.has(b.id)}">${saved.has(b.id)?'★':'☆'}</button><div class="card-top">${image(b)}<div><span class="quality-label">${b.qualityName}</span><h3>${esc(b.name)}</h3></div></div><p class="card-effect">${highlight(b.effect)}</p>${special?`<p class="fit-heroes"><span>适配武将</span>${b.heroes.map(esc).join(' · ')}</p>`:`<div class="card-bottom">${b.tags.map(t=>`<button class="tag" data-goto-bond="${D.bonds.find(x=>x.name===t).id}">${esc(t)}</button>`).join('')}</div>`}</article>`}
function renderCards(){const query=$('#search').value.trim().toLowerCase(),tag=$('#bond-filter').value;let list=kind==='special'?D.special:kind==='saved'?ALL.filter(b=>saved.has(b.id)):D.buffs;list=sorted(list.filter(b=>(!quality||b.quality===quality)&&(!tag||b.tags.includes(tag))&&(!query||`${b.name} ${b.effect} ${b.tags.join(' ')} ${(b.heroes||[]).join(' ')}`.toLowerCase().includes(query))));$('#card-grid').innerHTML=list.map(card).join('');$('#result-count').textContent=`${kind==='special'?'专属议策':kind==='saved'?'已收藏':'普通增益'} · ${list.length}`;$('#empty').hidden=list.length>0;$('#saved-count').textContent=saved.size}
function renderBonds(){$('#bond-grid').innerHTML=D.bonds.map(b=>`<article class="bond-card" id="bond-${b.id}" tabindex="-1"><div class="bond-heading">${image(b)}<h3>${esc(b.name)} <small>（2 / 4 / 6种）</small></h3></div><p class="bond-effect">${highlight(b.effect)}</p><div class="bond-mini-members">${sorted(D.buffs.filter(x=>x.tags.includes(b.name))).map(x=>`<button class="quality-${x.quality}" data-goto-buff="${x.id}" aria-label="查看${esc(x.name)}增益">${image(x)}<small>${esc(x.name)}</small></button>`).join('')}</div></article>`).join('')}
function renderHeroes(){const query=$('#hero-search').value.trim().toLowerCase(),list=D.heroes.filter(h=>`${h.name} ${h.skills.join(' ')}`.toLowerCase().includes(query));$('#hero-pool-grid').innerHTML=list.length?list.map(h=>`<article class="hero-item"><h3>${esc(h.name)}</h3><p>候选战法<span>${h.skills.map(esc).join(' · ')}</span></p></article>`).join(''):'<p class="hero-empty">没有匹配的武将或战法</p>'}
function renderPools(){$('#pool-mechanism').textContent=D.poolMechanism;$('#pool-list').innerHTML=D.pools.map((p,i)=>`<article><h3>第${i+1}组</h3><p><b>主将池</b>${p.carry.map(esc).join(' · ')}</p><p><b>辅助池</b>${p.support.map(esc).join(' · ')}</p></article>`).join('')}
function renderLevels(){const levels=D.levels.filter(l=>!chapter||l.chapter===chapter);$('#level-list').innerHTML=levels.map(l=>`<article class="level-row"><h4>${esc(l.name)}</h4><p>${l[rewardMode].length?l[rewardMode].map(r=>`${esc(r.name)} × ${fmt(r.count)}`).join(' · '):'—'}</p></article>`).join('')}
function renderRewards(){const mode=rewardMode;$('#reward-body').innerHTML=D.rewards.filter(r=>r[mode]>0).map(r=>`<tr><td>${esc(r.id==='1000818'?'重复挑战随机奖励（份）':r.name)}</td>${['1','2','3','all'].map(c=>`<td>${D.rewardChapters[c][mode][r.id]?fmt(D.rewardChapters[c][mode][r.id]):'—'}</td>`).join('')}</tr>`).join('');$('#reward-note').hidden=mode!=='repeat';$('#reward-note').textContent='重复挑战指再次通关已领取首通奖励的关卡。表中130为全通累计获得的随机奖励份数（简单45／普通45／无尽40），每份随机获得书简×1、相马令×1、珍品打造材料箱×1，或资源自选箱·万×1／2。随机产物不计入上方固定道具合计，实际数量以结算为准。';renderLevels()}
// Each visit has its own filters and scroll position. Keep only the view in
// the history entry. Favorites always come from the live set, even on Back.
const back = $('#guide-back');
const header = $('.site-header');
let page = 'atlas', origin = '', pendingSave;
try { history.scrollRestoration = 'manual'; } catch {}

function showPage(name, from = '') {
  page = ['atlas','bonds','heroes','rewards'].includes(name) ? name : 'atlas';
  origin = from;
  document.querySelectorAll('.page').forEach(section => {
    section.classList.toggle('active', section.id === page);
    section.hidden = section.id !== page;
  });
  document.querySelectorAll('[data-page]').forEach(button => {
    const selected = button.dataset.page === page;
    button.classList.toggle('active', selected);
    if (selected) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  $('#hero').hidden = page !== 'atlas';
  $('.brand').hidden = !!origin;
  back.hidden = !origin;
  back.textContent = origin ? '返回' + origin : '';
}

function remember(card) {
  clearTimeout(pendingSave);
  if ((location.hash.slice(1) || 'atlas') !== page) return;
  // A position relative to the active card survives line wrapping and
  // changes to the favorites above it. The pixel offset covers other views.
  if (!card) {
    const focused = document.activeElement?.closest('article[id]');
    const previous = focused || document.getElementById(history.state?.guideView?.card);
    if (previous && previous.closest('.page.active') &&
        (focused || (previous.getBoundingClientRect().bottom > header.offsetHeight &&
          previous.getBoundingClientRect().top < innerHeight))) card = previous;
  }
  const view = {
    page, origin, y: scrollY, card: card?.id, top: card?.getBoundingClientRect().top,
    kind, quality, query: $('#search').value, bond: $('#bond-filter').value,
    hero: $('#hero-search').value, pools: $('#heroes details').open,
    rewardMode, chapter, levels: $('.level-detail').open
  };
  try { history.replaceState({ ...history.state, guideView: view }, ''); } catch {}
}
function deferSave() {
  clearTimeout(pendingSave);
  pendingSave = setTimeout(() => remember(), 180);
}

function restore(view = history.state?.guideView) {
  clearTimeout(pendingSave);
  const name = location.hash.slice(1) || 'atlas';
  if (!view || view.page !== name) {
    showPage(name);
    window.scrollTo({ top: 0, behavior: 'instant' });
    remember();
    return;
  }
  setKind(view.kind, view);
  $('#hero-search').value = view.hero;
  $('#heroes details').open = view.pools;
  renderHeroes();
  rewardMode = view.rewardMode;
  chapter = view.chapter;
  $('.level-detail').open = view.levels;
  document.querySelectorAll('[data-reward-mode]').forEach(el =>
    el.classList.toggle('active', el.dataset.rewardMode === rewardMode));
  document.querySelectorAll('[data-chapter]').forEach(el =>
    el.classList.toggle('active', Number(el.dataset.chapter) === chapter));
  renderRewards();
  showPage(name, view.origin);
  placeView(view);
}

function placeView(view) {
  const card = view.card && document.getElementById(view.card);
  let top = view.y;
  if (card && card.closest('.page.active') && view.top >= 0 && view.top < innerHeight) {
    const offset = Math.max(header.offsetHeight + 4,
      Math.min(view.top, innerHeight - 60));
    top = scrollY + card.getBoundingClientRect().top - offset;
    card.focus({preventScroll:true});
  }
  window.scrollTo({ top, behavior:'instant' });
}

function followCard(button, name, id) {
  clearTimeout(toastTimer);
  $('#toast').classList.remove('show');
  const source = button.closest('article');
  remember(source);
  const from = page === 'bonds' ? '羁绊' : kind === 'saved' ? '收藏' : '增益';
  // A bare fragment resolves against the parent file in the offline
  // srcdoc frame. An absolute URL keeps the jump inside this document.
  let pushed = false;
  try {
    history.pushState(null, '', location.href.split('#')[0] + '#' + name);
    pushed = true;
  } catch {}
  if (name === 'atlas') setKind('normal');
  showPage(name, pushed ? from : '');
  const target = document.getElementById(id);
  const rect = target.getBoundingClientRect();
  const inset = header.offsetHeight;
  const top = inset + Math.max(8, (innerHeight - inset - rect.height) / 2);
  window.scrollTo({top:scrollY + rect.top - top, behavior:'instant'});
  target.focus({preventScroll:true});
  const highlight = name === 'atlas' ? 'buff-focus' : 'bond-focus';
  target.classList.add(highlight);
  setTimeout(() => target.classList.remove(highlight), 1600);
  if (pushed) remember(target);
}

back.onclick = () => history.back();
window.addEventListener('hashchange', () => restore());
window.addEventListener('scroll', deferSave, {passive:true});
// The offline catalogue is replaced when the player leaves it. Never
// write a history entry while WebKit is unloading its srcdoc document.
if (window === window.top) {
  window.addEventListener('pagehide', () => remember());
  document.addEventListener('visibilitychange', () => { if (document.hidden) remember(); });
}
document.addEventListener('input', deferSave);
document.addEventListener('change', () => remember());
document.addEventListener('toggle', event => {
  if (event.target.matches('details')) remember();
}, true);
function theme(light){document.documentElement.dataset.theme=light?'light':'dark';$('#theme-toggle').innerHTML=light?'<svg viewBox="0 0 24 24" data-theme-icon="moon" aria-hidden="true"><path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z"/></svg>':'<svg viewBox="0 0 24 24" data-theme-icon="sun" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';const label=light?'切换为深色主题':'切换为浅色主题';$('#theme-toggle').setAttribute('aria-label',label);$('#theme-toggle').title=label;$('#theme-toggle').setAttribute('aria-pressed',String(light));try{localStorage.setItem('sanmou-light',String(light))}catch{}}
$('#bond-filter').insertAdjacentHTML('beforeend',D.bonds.map(b=>`<option>${esc(b.name)}</option>`).join(''));
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-page],.brand');
  if (nav) {
    e.preventDefault();
    const next = nav.dataset.page || 'atlas';
    if (next === page) {
      window.scrollTo({top:0,behavior:'instant'});
    } else {
      remember();
      location.hash = next;
    }
    return;
  }
  const link = e.target.closest('[data-goto-bond]');
  if (link) return followCard(link, 'bonds', 'bond-' + link.dataset.gotoBond);
  const buff = e.target.closest('[data-goto-buff]');
  if (buff) return followCard(buff, 'atlas', 'buff-' + buff.dataset.gotoBuff);
  const control = e.target.closest('button');
  if (!control) return;
  const data = control.dataset;
  if (data.favorite) {
    toggleFavorite(data.favorite);
    const card = document.getElementById('buff-' + data.favorite);
    card?.querySelector('.favorite').focus({preventScroll:true});
    remember(card);
    return;
  }
  if (data.kind) setKind(data.kind);
  else if (data.quality) {
    quality = Number(data.quality);
    rarityButtons();
    renderCards();
  } else if (data.rewardMode) {
    rewardMode = data.rewardMode;
    document.querySelectorAll('[data-reward-mode]').forEach(b=>b.classList.toggle('active',b===control));
    renderRewards();
  } else if (data.chapter) {
    chapter = Number(data.chapter);
    document.querySelectorAll('[data-chapter]').forEach(b=>b.classList.toggle('active',b===control));
    renderLevels();
  } else if (control.id !== 'reset') return;
  // Browser Back can follow a tap before any debounced scroll save.
  remember();
});
$('#search').addEventListener('input',renderCards);$('#bond-filter').addEventListener('change',renderCards);$('#hero-search').addEventListener('input',renderHeroes);$('#reset').addEventListener('click',()=>{quality=0;$('#search').value='';$('#bond-filter').value='';rarityButtons();renderCards()});$('#theme-toggle').addEventListener('click',()=>theme(document.documentElement.dataset.theme!=='light'));
try { theme(localStorage.getItem('sanmou-light') !== 'false'); } catch { theme(false); }
renderBonds();
renderPools();
if (history.state?.guideView) {
  // On reload WebKit follows the section fragment after parsing the body.
  // Place the saved card after native fragment positioning has finished.
  const savedView = history.state.guideView;
  restore(savedView);
  // Don't wait for the banner, or undo a tap or scroll made during loading.
  let interacted = false;
  const cancel = () => { interacted = true; };
  for (const event of ['pointerdown', 'touchstart', 'wheel', 'keydown', 'hashchange'])
    window.addEventListener(event, cancel, {once:true, passive:true});
  const resume = () => requestAnimationFrame(() => {
    if (!interacted && page === savedView.page) placeView(savedView);
  });
  document.addEventListener('DOMContentLoaded', resume, {once:true});
  window.addEventListener('pageshow', resume, {once:true});
} else {
  rarityButtons();
  renderCards();
  renderHeroes();
  renderRewards();
  showPage(location.hash.slice(1));
  remember();
}
