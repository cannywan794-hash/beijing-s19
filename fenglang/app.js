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
function setKind(value){kind=value;quality=0;$('#search').value='';$('#bond-filter').value='';document.querySelectorAll('[data-kind]').forEach(b=>{b.classList.toggle('active',b.dataset.kind===kind);b.setAttribute('aria-selected',b.dataset.kind===kind)});$('#rarity-filter').hidden=kind==='special';$('.select-control').hidden=kind==='special';rarityButtons();renderCards()}
function card(b){const special=b.quality===5;return `<article class="buff-card quality-${b.quality} ${special?'exclusive-card':''}" data-buff="${b.id}" id="buff-${b.id}" tabindex="-1"><button class="favorite ${saved.has(b.id)?'active':''}" data-favorite="${b.id}" aria-label="${saved.has(b.id)?'取消收藏':'收藏'}${esc(b.name)}" aria-pressed="${saved.has(b.id)}">${saved.has(b.id)?'★':'☆'}</button><div class="card-top">${image(b)}<div><span class="quality-label">${b.qualityName}</span><h3>${esc(b.name)}</h3></div></div><p class="card-effect">${highlight(b.effect)}</p>${special?`<p class="fit-heroes"><span>适配武将</span>${b.heroes.map(esc).join(' · ')}</p>`:`<div class="card-bottom">${b.tags.map(t=>`<button class="tag" data-goto-bond="${D.bonds.find(x=>x.name===t).id}">${esc(t)}</button>`).join('')}</div>`}</article>`}
function renderCards(){const query=$('#search').value.trim().toLowerCase(),tag=$('#bond-filter').value;let list=kind==='special'?D.special:kind==='saved'?ALL.filter(b=>saved.has(b.id)):D.buffs;list=sorted(list.filter(b=>(!quality||b.quality===quality)&&(!tag||b.tags.includes(tag))&&(!query||`${b.name} ${b.effect} ${b.tags.join(' ')} ${(b.heroes||[]).join(' ')}`.toLowerCase().includes(query))));$('#card-grid').innerHTML=list.map(card).join('');$('#result-count').textContent=`${kind==='special'?'专属议策':kind==='saved'?'已收藏':'普通增益'} · ${list.length}`;$('#empty').hidden=list.length>0;$('#saved-count').textContent=saved.size}
function renderBonds(){$('#bond-grid').innerHTML=D.bonds.map(b=>`<article class="bond-card" id="bond-${b.id}" tabindex="-1"><div class="bond-heading">${image(b)}<h3>${esc(b.name)} <small>（2 / 4 / 6种）</small></h3></div><p class="bond-effect">${highlight(b.effect)}</p><div class="bond-mini-members">${sorted(D.buffs.filter(x=>x.tags.includes(b.name))).map(x=>`<button class="quality-${x.quality}" data-goto-buff="${x.id}" aria-label="查看${esc(x.name)}增益">${image(x)}<small>${esc(x.name)}</small></button>`).join('')}</div></article>`).join('')}
function renderHeroes(){const query=$('#hero-search').value.trim().toLowerCase(),list=D.heroes.filter(h=>`${h.name} ${h.skills.join(' ')}`.toLowerCase().includes(query));$('#hero-pool-grid').innerHTML=list.length?list.map(h=>`<article class="hero-item"><h3>${esc(h.name)}</h3><p>候选战法<span>${h.skills.map(esc).join(' · ')}</span></p></article>`).join(''):'<p class="hero-empty">没有匹配的武将或战法</p>'}
function renderPools(){$('#pool-mechanism').textContent=D.poolMechanism;$('#pool-list').innerHTML=D.pools.map((p,i)=>`<article><h3>第${i+1}组</h3><p><b>主将池</b>${p.carry.map(esc).join(' · ')}</p><p><b>辅助池</b>${p.support.map(esc).join(' · ')}</p></article>`).join('')}
function renderLevels(){const levels=D.levels.filter(l=>!chapter||l.chapter===chapter);$('#level-list').innerHTML=levels.map(l=>`<article class="level-row"><h4>${esc(l.name)}</h4><p>${l[rewardMode].length?l[rewardMode].map(r=>`${esc(r.name)} × ${fmt(r.count)}`).join(' · '):'—'}</p></article>`).join('')}
function renderRewards(){const mode=rewardMode;$('#reward-body').innerHTML=D.rewards.filter(r=>r[mode]>0).map(r=>`<tr><td>${esc(r.id==='1000818'?'重复挑战随机奖励（份）':r.name)}</td>${['1','2','3','all'].map(c=>`<td>${D.rewardChapters[c][mode][r.id]?fmt(D.rewardChapters[c][mode][r.id]):'—'}</td>`).join('')}</tr>`).join('');$('#reward-note').hidden=mode!=='repeat';$('#reward-note').textContent='重复挑战指再次通关已领取首通奖励的关卡。表中130为全通累计获得的随机奖励份数（简单45／普通45／无尽40），每份随机获得书简×1、相马令×1、珍品打造材料箱×1，或资源自选箱·万×1／2。随机产物不计入上方固定道具合计，实际数量以结算为准。';renderLevels()}
function navigate(page,scroll=true){if(!['atlas','bonds','heroes','rewards'].includes(page))page='atlas';document.querySelectorAll('.page').forEach(s=>{s.classList.toggle('active',s.id===page);s.hidden=s.id!==page});document.querySelectorAll('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('#hero').hidden=page!=='atlas';if(scroll)window.scrollTo({top:0,behavior:'instant'})}
function gotoBond(id){if(location.hash!=='#bonds'){history.pushState(null,'','#bonds');navigate('bonds',false)}const el=$(`#bond-${id}`);el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('bond-focus');setTimeout(()=>el.classList.remove('bond-focus'),1600);el.focus({preventScroll:true})}
function gotoBuff(id){setKind('normal');if(location.hash!=='#atlas')history.pushState(null,'','#atlas');navigate('atlas',false);const el=$(`#buff-${id}`);el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('buff-focus');setTimeout(()=>el.classList.remove('buff-focus'),1600);el.focus({preventScroll:true})}
function theme(light){document.documentElement.dataset.theme=light?'light':'dark';$('#theme-toggle').innerHTML=light?'<svg viewBox="0 0 24 24" data-theme-icon="moon" aria-hidden="true"><path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z"/></svg>':'<svg viewBox="0 0 24 24" data-theme-icon="sun" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';const label=light?'切换为深色主题':'切换为浅色主题';$('#theme-toggle').setAttribute('aria-label',label);$('#theme-toggle').title=label;$('#theme-toggle').setAttribute('aria-pressed',String(light));try{localStorage.setItem('sanmou-light',String(light))}catch{}}
$('#bond-filter').insertAdjacentHTML('beforeend',D.bonds.map(b=>`<option>${esc(b.name)}</option>`).join(''));
document.addEventListener('click',e=>{const fav=e.target.closest('[data-favorite]');if(fav){e.stopPropagation();const id=fav.dataset.favorite;toggleFavorite(id);return}const nav=e.target.closest('[data-page]');if(nav){location.hash=nav.dataset.page;return}const tab=e.target.closest('[data-kind]');if(tab){setKind(tab.dataset.kind);return}const rarity=e.target.closest('[data-quality]');if(rarity){quality=Number(rarity.dataset.quality);rarityButtons();renderCards();return}const link=e.target.closest('[data-goto-bond]');if(link){gotoBond(link.dataset.gotoBond);return}const buff=e.target.closest('[data-goto-buff]');if(buff){gotoBuff(buff.dataset.gotoBuff);return}const mode=e.target.closest('[data-reward-mode]');if(mode){rewardMode=mode.dataset.rewardMode;document.querySelectorAll('[data-reward-mode]').forEach(b=>b.classList.toggle('active',b===mode));renderRewards();return}const ch=e.target.closest('[data-chapter]');if(ch){chapter=Number(ch.dataset.chapter);document.querySelectorAll('[data-chapter]').forEach(b=>b.classList.toggle('active',b===ch));renderLevels()}});
$('#search').addEventListener('input',renderCards);$('#bond-filter').addEventListener('change',renderCards);$('#hero-search').addEventListener('input',renderHeroes);$('#reset').addEventListener('click',()=>{quality=0;$('#search').value='';$('#bond-filter').value='';rarityButtons();renderCards()});$('#theme-toggle').addEventListener('click',()=>theme(document.documentElement.dataset.theme!=='light'));
window.addEventListener('hashchange',()=>navigate(location.hash.slice(1)));try{theme(localStorage.getItem('sanmou-light')!=='false')}catch{theme(false)}rarityButtons();renderCards();renderBonds();renderHeroes();renderPools();renderRewards();navigate(location.hash.slice(1),false);
