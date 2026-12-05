/* SSB LAW EXAM HUB V4.2 navigation — existing API and panels unchanged. */
(() => {
  'use strict';
  const nav=document.getElementById('nav42links');
  const toggle=document.getElementById('toggle42');
  const adminMenu=document.getElementById('admin42');
  const hero=document.querySelector('.hero');
  const header=document.querySelector('.ssb42');
  const available=new Set(['home','library','practice','mock','comprehensive','submit','admin','contact']);
  if(!nav||!toggle||typeof tab!=='function'||typeof refresh!=='function')return;
  const previousTab=tab;
  const previousRefresh=refresh;
  const current=()=>document.querySelector('.panel.active')?.id||'home';
  function sync(){
    adminMenu.hidden=!isAdmin;
    document.getElementById('accountBtn').textContent=isAdmin?'ออกจากระบบผู้ดูแล':'เข้าสู่ระบบผู้ดูแล';
    if(hero)hero.hidden=current()!=='home';
    nav.querySelectorAll('[data-tab]').forEach(b=>{
      const active=b.dataset.tab===current();
      b.setAttribute('aria-current',active?'page':'false');
      b.classList.toggle('active',active);
    });
    const activeDetails=nav.querySelector('[data-tab].active')?.closest('details');
    nav.querySelectorAll('details').forEach(d=>d.classList.toggle('current42',d===activeDetails));
  }
  function close(){
    nav.querySelectorAll('details').forEach(d=>d.open=false);
    nav.classList.remove('open42');
    toggle.setAttribute('aria-expanded','false');
  }
  function navigate(name,mode='push'){
    if(!available.has(name))name='home';
    previousTab(name);
    if(current()!==name){sync();return;} // e.g. admin sign-in required
    const url=name==='home'?'/':'/?page='+encodeURIComponent(name);
    if(location.pathname+location.search!==url){
      history[mode==='replace'?'replaceState':'pushState']({page:name},'',url);
    }
    sync();close();
  }
  tab=navigate;
  refresh=async function(...args){const result=await previousRefresh(...args);sync();return result;};
  // Fixed navigation stays visible on long exam/document pages; reserve its actual height.
  const measure=()=>document.documentElement.style.setProperty('--nav42-height',Math.ceil(header.getBoundingClientRect().height)+'px');
  window.addEventListener('resize',measure,{passive:true});
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(measure).observe(header);
  requestAnimationFrame(measure);
  // Use one capture handler for links; prevent the legacy app.js tab onclick from double-running.
  nav.addEventListener('click',e=>{
    const link=e.target.closest('a[data-tab]');
    if(!link||!nav.contains(link))return;
    e.preventDefault();e.stopImmediatePropagation();
    navigate(link.dataset.tab);
  },true);
  toggle.addEventListener('click',()=>{
    const opened=nav.classList.toggle('open42');
    toggle.setAttribute('aria-expanded',String(opened));
    requestAnimationFrame(measure);
  });
  nav.querySelectorAll('details').forEach(d=>d.addEventListener('toggle',()=>{
    requestAnimationFrame(measure);
    if(d.open)nav.querySelectorAll('details').forEach(other=>{if(other!==d)other.open=false;});
  }));
  document.addEventListener('click',e=>{if(!e.target.closest('.ssb42'))close();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  function requested(){return new URLSearchParams(location.search).get('page')||'home';}
  window.addEventListener('popstate',()=>navigate(requested(),'replace'));
  async function syncMember(){
    try{
      const response=await fetch('/api/members/me',{credentials:'same-origin'});
      const loggedIn=response.ok;
      document.getElementById('memberLogin42').hidden=loggedIn;
      document.getElementById('register42').hidden=loggedIn;
      document.getElementById('memberLogout42').hidden=!loggedIn;
    }catch(e){console.warn('Member status unavailable',e);}
  }
  document.getElementById('memberLogout42').addEventListener('click',async()=>{
    try{
      await api('/members/logout',{method:'POST'});
      window.SSBAuthNotice?.next('memberLogout');
      location.assign('/');
    }catch(e){alert(e.message);}
  });
  sync();
  syncMember();
  api('/session').then(state=>{
    isAdmin=!!state.admin;
    sync();
    navigate(requested(),'replace');
  }).catch(e=>console.warn('Admin session unavailable',e));
})();
