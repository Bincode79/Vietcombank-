/* Admin dashboard — pages/admin/index.html. Guard: admin role only.
   Data: cardOps (stats/cases), loans pending+approve, support inbox. Fail-soft when offline. */
(function () {
  'use strict';
  var api = window.VCB && window.VCB.api;
  function redirectToLogin() {
    var nextPath = window.location.pathname.replace(/[^/]*$/, '');
    window.location.href = '../auth/login.html?next=' + encodeURIComponent(nextPath);
  }
  if (!api || typeof api.isLoggedIn !== 'function' || !api.isLoggedIn()) { redirectToLogin(); return; }

  var currentUser = api.getCurrentUser ? api.getCurrentUser() : null;
  if (!api.hasRole || !api.hasRole('admin')) {
    var denied = document.getElementById('access-denied');
    var hint = document.getElementById('denied-hint');
    if (hint) hint.textContent = 'Tài khoản điều phối thẻ (staff) dùng trang Điều phối thẻ; trang này yêu cầu quyền admin.';
    if (denied) denied.classList.remove('hidden');
    var doOut = function () { api.logout().finally(function () { window.location.href = '../auth/login.html'; }); };
    var b = document.getElementById('deniedLogoutBtn'); if (b) b.addEventListener('click', doOut);
    return;
  }
  document.getElementById('admin-main').hidden = false;
  var opEl = document.getElementById('operator-name');
  if (opEl) opEl.textContent = 'Quản trị viên: ' + ((currentUser && (currentUser.full_name || currentUser.username)) || 'Admin VCB');

  function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
  function fmtDate(v){if(!v)return'—';var d=new Date(v);return isNaN(d)?String(v):d.toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});}
  function fmtMoney(n){n=Number(n);return isNaN(n)?'—':n.toLocaleString('vi-VN')+' ₫';}
  function unwrap(p){return p&&typeof p==='object'&&p.data!==undefined?p.data:p;}
  function setStatus(msg){var el=document.getElementById('admin-status');if(el)el.textContent=msg||'';}
  function setCount(id,n){var el=document.getElementById(id);if(!el)return;el.hidden=!(n>0);el.textContent=n>0?n:'';}

  /* ---------- Tabs (ARIA, arrow keys) ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role=tab]'));
  var loaded = {};
  function activateTab(tab, focus){
    tabs.forEach(function(t){
      var on = t===tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on?0:-1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    var key = tab.dataset.tab;
    if (!loaded[key]) { loaded[key]=true; ({cards:loadAllCards,loans:loadLoans,support:loadSupport,users:loadUsersTab,accounts:loadAccountsTab,transactions:loadTransactionsTab,news:loadNewsTab,broadcast:loadBroadcastTab,audit:loadAuditTab}[key]||function(){})(); }
  }
  tabs.forEach(function(tab,i){
    tab.addEventListener('click',function(){activateTab(tab,false);});
    tab.addEventListener('keydown',function(e){
      if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft'&&e.key!=='Home'&&e.key!=='End')return;
      e.preventDefault();
      var n = e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      activateTab(tabs[n],true);
    });
  });

  /* ---------- Shared summary state ---------- */
  var summary = {cardStats:null, cardTotal:null, loansTotal:null, supportPending:null, usersTotal:null, usersLocked:null};
  function renderOverview(){
    var grid=document.getElementById('overview-kpis'), queue=document.getElementById('overview-queue');
    function val(v){return v==null?'—':v;}
    var openCards = summary.cardStats ? ((summary.cardStats.RECEIVED||0)+(summary.cardStats.UNDER_REVIEW||0)+(summary.cardStats.SUPPLEMENT_REQUIRED||0)) : null;
    var cards=[
      {label:'Tổng hồ sơ thẻ',value: summary.cardTotal==null?val(openCards):summary.cardTotal,hint:'Tổng hồ sơ mở thẻ trong hệ thống',tab:'cards'},
      {label:'Chờ thẩm định',value:val(summary.cardStats&&summary.cardStats.UNDER_REVIEW),hint:'Hồ sơ thẻ chờ xem xét',tab:'cards'},
      {label:'Khoản vay chờ duyệt',value:val(summary.loansTotal),hint:'Hồ sơ vay submitted',tab:'loans'},
      {label:'Yêu cầu hỗ trợ chưa trả lời',value:val(summary.supportPending),hint:'Tin nhắn từ chat trang chủ',tab:'support'}
    ];
    grid.innerHTML=cards.map(function(c){return '<button type="button" class="admin-kpi" data-goto="'+c.tab+'"><span class="admin-kpi__label">'+esc(c.label)+'</span><p class="admin-kpi__value">'+esc(c.value)+'</p><p class="admin-kpi__hint">'+esc(c.hint)+'</p></button>';}).join('');
    grid.querySelectorAll('[data-goto]').forEach(function(b){b.addEventListener('click',function(){activateTab(tabs.filter(function(t){return t.dataset.tab===b.dataset.goto;})[0],false);});});
    var rows=[
      ['Tiếp nhận mới','Hồ sơ thẻ vừa gửi','RECEIVED','cards'],
      ['Chờ thẩm định thẻ','Hồ sơ đang xét duyệt','UNDER_REVIEW','cards'],
      ['Yêu cầu bổ sung chứng từ','Khách hàng chưa nộp đủ giấy tờ','SUPPLEMENT_REQUIRED','cards'],
      ['Khoản vay chờ phê duyệt','Đề nghị vay cá nhân','__loans','loans'],
      ['Hỗ trợ khách hàng','Câu hỏi từ chat trang chủ chưa phản hồi','__support','support'],
      ['Tài khoản bị khóa','Người dùng đang bị khóa cần xem xét mở khóa','__locked','users']
    ];
    queue.innerHTML=rows.map(function(r){
      var n = r[2]==='__loans'?summary.loansTotal:r[2]==='__support'?summary.supportPending:r[2]==='__locked'?summary.usersLocked:(summary.cardStats?summary.cardStats[r[2]]||0:null);
      return '<li><span><span class="admin-queue__name">'+esc(r[0])+'</span><br><span class="admin-queue__meta">'+esc(r[1])+'</span></span><span class="admin-queue__count">'+(n==null?'—':n)+' hồ sơ</span><button type="button" class="btn-secondary-card-ops" data-goto="'+r[3]+'">Mở xử lý</button></li>';
    }).join('');
    queue.querySelectorAll('[data-goto]').forEach(function(b){b.addEventListener('click',function(){activateTab(tabs.filter(function(t){return t.dataset.tab===b.dataset.goto;})[0],false);});});
    setCount('count-cards', summary.cardStats?openCards:null);
    setCount('count-loans', summary.loansTotal);
    setCount('count-support', summary.supportPending);
    setCount('count-users', summary.usersLocked);
  }

  /* ---------- Card Ops (mirrors pages/card-ops behaviour, compact) ---------- */
  var icons={inbox:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 12h-4l-3 9-3-9H2"></path></svg>',clock:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>',warn:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',x:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',check:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>'};
  var STATUS_ORDER=['RECEIVED','UNDER_REVIEW','SUPPLEMENT_REQUIRED','REJECTED','APPROVED'];
  var STATUS_META={RECEIVED:{label:'Đã Tiếp Nhận',badge:'status-received',dot:'card-ops-kpi__dot--received',icon:icons.inbox},UNDER_REVIEW:{label:'Chờ Thẩm Định',badge:'status-under-review',dot:'card-ops-kpi__dot--under-review',icon:icons.clock},SUPPLEMENT_REQUIRED:{label:'Yêu Cầu Bổ Sung',badge:'status-supplement',dot:'card-ops-kpi__dot--supplement',icon:icons.warn},REJECTED:{label:'Từ Chối',badge:'status-rejected',dot:'card-ops-kpi__dot--rejected',icon:icons.x},APPROVED:{label:'Đã Phê Duyệt',badge:'status-approved',dot:'card-ops-kpi__dot--approved',icon:icons.check}};
  var PV={low:0,normal:1,high:2,urgent:3}, PBV={0:'low',1:'normal',2:'high',3:'urgent'};
  var pst={filter:'ALL',page:1,perPage:10,cases:[],stats:{},total:0,totalPages:1,selected:null,timer:null};
  function metaFor(k){return STATUS_META[k]||{label:k,badge:'status-received',dot:'card-ops-kpi__dot--received',icon:icons.inbox};}
  function pBadge(app){var p=PBV[app.priority];if(p==='high')return'<span class="priority-badge priority-badge--high">Ưu tiên cao</span>';if(p==='urgent')return'<span class="priority-badge priority-badge--urgent">Khẩn cấp</span>';return'';}
  function maskCCCD(c){if(!c||String(c).length<6)return'******';var s=String(c);return s.slice(0,3)+'******'+s.slice(-3);}
  function normStatus(v){return String(v||'received').toUpperCase().replace(/-/g,'_').replace(/\s+/g,'_');}
  function parseDocs(v){if(!v)return[];if(Array.isArray(v))return v.filter(function(x){return typeof x==='string';});if(typeof v==='string'){try{var p=JSON.parse(v);return Array.isArray(p)?p.filter(function(x){return typeof x==='string';}):[];}catch(e){return[];}}return[];}
  function parseAppDetails(raw){var v=raw?(raw.application_details||raw.applicationDetails):null;if(!v)return{};if(typeof v==='object')return v;try{return JSON.parse(v)||{};}catch(e){return{};}}
  function fmtDob(raw){var d=parseAppDetails(raw);var src=d.dob||raw.date_of_birth||raw.dateOfBirth||'';if(!src)return'';if(/^\d{2}\/\d{2}\/\d{4}$/.test(src))return src;var dt=new Date(src);return isNaN(dt)?String(src):dt.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'});}
  function fmtIssueDate(raw){var d=parseAppDetails(raw);var src=d.idIssueDate||'';if(!src)return'';var dt=new Date(src);return isNaN(dt)?String(src):dt.toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'});}
  function appDetailsHtml(app){var d=app.details||{};function row(l,v){return v?'<div><span>'+l+':</span><strong>'+esc(v)+'</strong></div>':'';}var g=d.gender==='male'?'Nam':(d.gender==='female'?'Nữ':(d.gender==='other'?'Khác':''));var mm={single:'Độc thân',married:'Đã kết hôn',divorced:'Đã ly hôn',widowed:'Khác'};var mt=mm[d.maritalStatus]||d.maritalStatus||'';var dt2=d.deliveryOption==='branch'?'Nhận tại chi nhánh':'Giao tận nơi';var at=d.autoDebitRate==='minimum'?'Thanh toán tối thiểu (5%)':(d.autoDebitRate?'Thanh toán toàn bộ dư nợ (100%)':'');var rows=[row('Họ và tên',app.customer),row('Ngày sinh',app.dob),row('Giới tính',g),row('Tình trạng hôn nhân',mt),row('Số CCCD',app.cccd),row('Ngày cấp CCCD',app.idIssueDateDisplay),row('Nơi cấp CCCD',d.idIssuePlace),row('Địa chỉ thường trú',d.permanentAddress),row('Email',app.email),row('Nghề nghiệp',d.occupation),row('Tên công ty',d.companyName),row('Điện thoại công ty',d.companyPhone),app.monthlyIncome?row('Thu nhập hàng tháng',Number(app.monthlyIncome).toLocaleString('vi-VN')+' VNĐ'):'',row('Hình thức nhận thẻ',dt2),row('Địa chỉ nhận thẻ',d.deliveryAddress),row('Chi nhánh nhận thẻ',d.branchSelect),row('Số tài khoản liên kết',d.linkAccountNumber),row('Số thẻ liên kết',d.linkCardNumber),row('Chủ thẻ liên kết',d.linkCardHolder),row('Thẻ liên kết cấp / hết hạn',(d.linkCardIssue||d.linkCardExpiry)?((d.linkCardIssue||'—')+' → '+(d.linkCardExpiry||'—')):''),row('Trích nợ tự động',at)];return rows.length?'<div><h4 class="card-ops-logs-title">Thông tin khách hàng đăng ký</h4><div class="card-ops-summary-grid">'+rows.join('')+'</div></div>':'';}
  function normCase(raw){raw=raw||{};var pr=raw.priority;if(typeof pr==='string')pr=PV[pr]!==undefined?PV[pr]:1;if(pr==null)pr=1;return{id:raw.id||raw.code||raw.case_id||raw.application_id||'',refId:raw.app_reference_id||raw.reference_id||'',customer:raw.customer_name||raw.customerName||raw.full_name||raw.name||'—',phone:raw.phone||raw.phone_number||'',cccd:raw.cccd||raw.id_number||'',cardName:raw.card_product_name||raw.card_product||raw.card_name||raw.product_name||'—',linkedSource:raw.linked_source||raw.source||(raw.branch_code?'CN '+raw.branch_code:'Đăng ký trực tuyến'),status:normStatus(raw.status||raw.state),priority:pr,updatedAt:fmtDate(raw.updated_at||raw.updatedAt||raw.created_at||raw.createdAt),deadline:raw.deadline||'',desiredLimit:raw.desired_credit_limit||raw.desiredCreditLimit||null,details:parseAppDetails(raw),dob:fmtDob(raw),idIssueDateDisplay:fmtIssueDate(raw),email:raw.email||'',monthlyIncome:raw.monthly_income||raw.monthlyIncome||null,note:raw.note||'',missingDocs:parseDocs(raw.missing_docs||raw.missingDocuments),logs:(raw.logs||[]).map(function(l){return{time:fmtDate(l.created_at||l.createdAt||l.time),actor:l.actor||l.author||l.user_name||'Hệ thống',text:l.note||l.text||l.message||''};})};}
  function normStats(payload){payload=unwrap(payload);var s=payload;if(s&&s.stats)s=s.stats;else if(s&&s.counts)s=s.counts;else if(s&&s.statusStats)s=s.statusStats;var out={};if(Array.isArray(s))s.forEach(function(r){if(r&&r.status)out[normStatus(r.status)]=Number(r.count)||0;});else if(s&&typeof s==='object')Object.keys(s).forEach(function(k){out[normStatus(k)]=Number(s[k])||0;});return out;}
  function pickArr(p){if(Array.isArray(p))return p;if(p&&typeof p==='object'){var ks=['cases','items','results','applications','loans','data'];for(var i=0;i<ks.length;i++)if(Array.isArray(p[ks[i]]))return p[ks[i]];}return[];}
  function renderKPIs(){var g=document.getElementById('kpi-grid');if(!g)return;g.innerHTML=STATUS_ORDER.map(function(k){var m=metaFor(k),c=pst.stats[k]!==undefined?pst.stats[k]:pst.cases.filter(function(x){return x.status===k;}).length;return'<button type="button" data-fk="'+k+'" class="kpi-card '+(pst.filter===k?'active':'')+'" aria-pressed="'+(pst.filter===k)+'"><div class="card-ops-kpi__top"><span class="card-ops-kpi__label">'+m.label+'</span><span class="card-ops-kpi__dot '+m.dot+'"></span></div><p class="card-ops-kpi__value">'+c+' <span class="card-ops-kpi__unit">hồ sơ</span></p></button>';}).join('');g.querySelectorAll('[data-fk]').forEach(function(b){b.addEventListener('click',function(){setFilter(pst.filter===b.dataset.fk?'ALL':b.dataset.fk);});});}
  function renderPills(){var c=document.getElementById('status-filter-pills');if(!c)return;var list=[{k:'ALL',l:'Tất cả'}].concat(STATUS_ORDER.map(function(k){return{k:k,l:metaFor(k).label};}));c.innerHTML=list.map(function(p){return'<button type="button" aria-pressed="'+(pst.filter===p.k)+'" data-fp="'+p.k+'" class="filter-pill '+(pst.filter===p.k?'active':'')+'">'+esc(p.l)+'</button>';}).join('');c.querySelectorAll('[data-fp]').forEach(function(b){b.addEventListener('click',function(){setFilter(b.dataset.fp);});});}
  function setFilter(k){pst.filter=k;pst.page=1;renderKPIs();renderPills();loadCases();}
  function renderPagination(){var bar=document.getElementById('pagination-bar');if(!bar)return;if(pst.totalPages<=1){bar.innerHTML='';return;}var h='<span class="card-ops-count" style="margin-right:8px;">Trang '+pst.page+'/'+pst.totalPages+'</span><button type="button" class="btn-secondary-card-ops" data-pg="'+(pst.page-1)+'"'+(pst.page<=1?' disabled':'')+'>‹ Trước</button>';var s=Math.max(1,pst.page-2),e=Math.min(pst.totalPages,s+4);s=Math.max(1,e-4);for(var x=s;x<=e;x++)h+='<button type="button" class="btn-secondary-card-ops" data-pg="'+x+'"'+(x===pst.page?' disabled aria-current="page"':'')+'>'+x+'</button>';h+='<button type="button" class="btn-secondary-card-ops" data-pg="'+(pst.page+1)+'"'+(pst.page>=pst.totalPages?' disabled':'')+'>Sau ›</button>';bar.innerHTML=h;bar.querySelectorAll('[data-pg]').forEach(function(b){b.addEventListener('click',function(){var p=parseInt(b.dataset.pg,10);if(p>=1&&p<=pst.totalPages){pst.page=p;loadCases();}});});}
  function renderCardsTable(){
    var tb=document.getElementById('applications-tbody'),mw=document.getElementById('case-cards-mobile'),cnt=document.getElementById('result-count');
    if(cnt)cnt.textContent=pst.total+' hồ sơ';
    if(!pst.cases.length){if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Không tìm thấy hồ sơ phù hợp.</td></tr>';if(mw)mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Không tìm thấy hồ sơ phù hợp.</div>';renderPagination();return;}
    if(tb)tb.innerHTML=pst.cases.map(function(a){var m=metaFor(a.status);return'<tr class="table-row"><td class="table-cell card-ops-mono card-ops-id">'+esc(a.refId||a.id)+'</td><td class="table-cell"><p class="card-ops-customer-name">'+esc(a.customer)+'</p><p class="card-ops-customer-meta">'+esc(a.phone)+' • CCCD '+esc(maskCCCD(a.cccd))+'</p></td><td class="table-cell">'+esc(a.cardName)+'</td><td class="table-cell">'+esc(a.linkedSource)+'</td><td class="table-cell"><span class="status-badge '+m.badge+'">'+m.icon+m.label+'</span>'+pBadge(a)+'</td><td class="table-cell card-ops-mono">'+esc(a.updatedAt)+'</td><td class="table-cell text-right"><button type="button" data-open="'+esc(a.id)+'" class="card-ops-action-btn">Điều phối</button></td></tr>';}).join('');
    if(mw)mw.innerHTML=pst.cases.map(function(a){var m=metaFor(a.status);return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id">'+esc(a.refId||a.id)+'</span><span class="card-ops-case-card__status"><span class="status-badge '+m.badge+'">'+m.icon+m.label+'</span>'+pBadge(a)+'</span></div><div class="card-ops-case-card__body"><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Khách hàng</span><span class="card-ops-case-card__value">'+esc(a.customer)+' • '+esc(a.phone)+'</span></div><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Sản phẩm</span><span class="card-ops-case-card__value">'+esc(a.cardName)+'</span></div><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Cập nhật</span><span class="card-ops-case-card__value card-ops-mono">'+esc(a.updatedAt)+'</span></div></div><div class="card-ops-case-card__footer"><button type="button" data-open="'+esc(a.id)+'" class="card-ops-case-card__action">Điều phối</button></div></article>';}).join('');
    document.querySelectorAll('[data-open]').forEach(function(b){b.addEventListener('click',function(){openDrawer(b.dataset.open);});});
    renderPagination();
  }
  function loadCases(){
    var tb=document.getElementById('applications-tbody');
    if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Đang tải dữ liệu...</td></tr>';
    var params={page:pst.page,limit:pst.perPage};if(pst.filter!=='ALL')params.status=pst.filter.toLowerCase();
    var q=document.getElementById('search-box').value.trim();if(q)params.search=q;
    return api.cardOps.getCases(params).then(function(resp){
      var payload=unwrap(resp),pag=(payload&&payload.pagination)||payload||{};
      pst.cases=pickArr(payload).map(normCase);
      pst.total=Number(pag.total!=null?pag.total:(payload&&payload.total)||pst.cases.length)||pst.cases.length;
      pst.totalPages=Math.max(1,Number(pag.totalPages||pag.total_pages||(payload&&payload.totalPages))||Math.ceil(pst.total/pst.perPage));
      pst.page=Number(pag.page||pst.page)||pst.page;
      summary.cardTotal=pst.total;renderCardsTable();renderOverview();
    }).catch(function(err){console.info('Admin card cases unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Chưa tải được hồ sơ thẻ. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';renderPagination();});
  }
  function loadStats(){return api.cardOps.getStats().then(function(r){pst.stats=normStats(r);summary.cardStats=pst.stats;renderKPIs();renderOverview();}).catch(function(err){console.info('Admin card stats unavailable:',err);});}
  function loadAllCards(){renderKPIs();renderPills();loadStats();loadCases();}

  /* Drawer */
  var lastTrigger=null;
  function renderLogs(logs){var c=document.getElementById('drawer-logs');if(!c)return;c.innerHTML=logs&&logs.length?logs.map(function(l){return'<div class="card-ops-log-item"><div class="card-ops-log-item__meta card-ops-mono"><span>'+esc(l.actor)+'</span><span>'+esc(l.time)+'</span></div><p class="card-ops-log-item__text">'+esc(l.text)+'</p></div>';}).join(''):'<p class="card-ops-empty">Chưa có nhật ký.</p>';}
  function drawerError(msg){var e=document.getElementById('drawer-error');if(!e)return;e.textContent=msg||'';e.classList.toggle('hidden',!msg);}
  function openDrawer(id){
    var app=pst.cases.find(function(c){return String(c.id)===String(id);});if(!app)return;
    pst.selected=app;lastTrigger=document.activeElement;
    var docs=['Sao kê lương 3 tháng gần nhất','Ảnh chụp mặt sau CCCD rõ nét','Xác nhận nơi cư trú','Hợp đồng lao động'];
    app.missingDocs.forEach(function(d){if(docs.indexOf(d)===-1)docs.push(d);});
    document.getElementById('drawer-title').textContent=(app.refId||app.id)+' — '+app.customer;
    document.getElementById('drawer-body').innerHTML='<div class="card-ops-summary-grid"><div><span>Mã hồ sơ:</span><strong class="card-ops-mono">'+esc(app.refId||app.id)+'</strong></div><div><span>Sản phẩm thẻ:</span><strong>'+esc(app.cardName)+'</strong></div><div><span>Liên kết nguồn:</span><strong>'+esc(app.linkedSource)+'</strong></div>'+(app.desiredLimit?'<div><span>Hạn mức mong muốn:</span><strong>'+Number(app.desiredLimit).toLocaleString('vi-VN')+' VNĐ</strong></div>':'')+'<div><span>Số điện thoại:</span><strong class="card-ops-mono">'+esc(app.phone)+'</strong></div><div><span>CCCD:</span><strong class="card-ops-mono">'+esc(app.cccd)+'</strong></div></div>'+appDetailsHtml(app)
      +'<div><label for="next-status-select" class="form-label">Chuyển sang trạng thái</label><select id="next-status-select" class="form-select">'+STATUS_ORDER.map(function(k){return'<option value="'+k.toLowerCase()+'"'+(app.status===k?' selected':'')+'>'+metaFor(k).label+'</option>';}).join('')+'</select></div>'
      +'<div><label for="priority-select" class="form-label">Mức ưu tiên</label><select id="priority-select" class="form-select">'+['low','normal','high','urgent'].map(function(p){var init=PBV[app.priority];return'<option value="'+p+'"'+(init===p?' selected':'')+'>'+({low:'Thấp',normal:'Bình thường',high:'Cao',urgent:'Khẩn cấp'})[p]+'</option>';}).join('')+'</select></div>'
      +'<div id="supplement-fields" class="card-ops-supplement-box '+(app.status==='SUPPLEMENT_REQUIRED'?'':'hidden')+'"><p class="card-ops-supplement-box__title">Danh mục chứng từ yêu cầu bổ sung</p>'+docs.map(function(d){return'<label class="checkbox-label"><input type="checkbox" class="doc-check" value="'+esc(d)+'"'+(app.missingDocs.indexOf(d)!==-1?' checked':'')+'><span>'+esc(d)+'</span></label>';}).join('')+'<div><label for="deadline-input" class="form-label">Hạn chót bổ sung</label><input type="text" id="deadline-input" value="'+esc(app.deadline||'')+'" class="form-input" placeholder="VD: 14/12/2026"></div></div>'
      +'<div><label for="note-input" class="form-label">Thông báo hiển thị cho khách hàng</label><textarea id="note-input" rows="3" class="form-input">'+esc(app.note)+'</textarea></div>'
      +'<div><label for="internal-note-input" class="form-label">Ghi chú nội bộ (nhật ký điều phối)</label><div style="display:flex;gap:8px;"><input type="text" id="internal-note-input" class="form-input" placeholder="Ghi chú nội bộ"><button type="button" id="addLogBtn" class="btn-secondary-card-ops" style="white-space:nowrap;">Thêm ghi chú</button></div></div>'
      +'<div><h4 class="card-ops-logs-title">Nhật ký điều phối</h4><div class="card-ops-logs" id="drawer-logs"></div></div><div id="drawer-error" class="result-message error hidden" role="alert"></div>';
    renderLogs(app.logs);
    document.getElementById('next-status-select').addEventListener('change',function(){document.getElementById('supplement-fields').classList.toggle('hidden',this.value!=='supplement_required');});
    document.getElementById('addLogBtn').addEventListener('click',addLog);
    var d=document.getElementById('orchestrate-drawer');d.classList.remove('hidden');requestAnimationFrame(function(){d.classList.add('open');d.querySelector('.modal-container').focus();});
    document.body.style.overflow='hidden';
    api.cardOps.getCaseById(id).then(function(resp){var payload=unwrap(resp)||{},raw=payload.case||payload,detail=normCase(raw);if(Array.isArray(payload.logs))detail.logs=normCase({logs:payload.logs}).logs;var idx=pst.cases.findIndex(function(c){return String(c.id)===String(id);});if(idx!==-1)pst.cases[idx]=detail;pst.selected=detail;renderLogs(detail.logs);var sel=document.getElementById('next-status-select');if(sel)sel.value=String(detail.status).toLowerCase();}).catch(function(){}); 
  }
  function closeDrawer(){var d=document.getElementById('orchestrate-drawer');d.classList.remove('open');d.classList.add('hidden');document.body.style.overflow='';pst.selected=null;if(lastTrigger&&lastTrigger.focus)lastTrigger.focus();}
  function saveDrawer(){
    var app=pst.selected;if(!app)return;
    var status=document.getElementById('next-status-select').value, note=document.getElementById('note-input').value.trim(), pri=document.getElementById('priority-select').value;
    var dl=document.getElementById('deadline-input'),dlv=dl?dl.value.trim():'';
    if(status==='supplement_required'&&dlv&&!/^(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}-\d{2}-\d{2})$/.test(dlv)){drawerError('Hạn bổ sung không đúng định dạng. Dùng DD/MM/YYYY hoặc YYYY-MM-DD.');return;}
    var payload={status:status,note:note,priority:PV[pri]!==undefined?PV[pri]:pri};
    if(status==='supplement_required'){payload.missing_docs=Array.prototype.slice.call(document.querySelectorAll('.doc-check:checked')).map(function(e){return e.value;});payload.deadline=dlv;}
    var btn=document.getElementById('saveOrchestrationBtn');btn.disabled=true;drawerError('');
    api.cardOps.updateCase(app.id,payload).then(function(){closeDrawer();loaded.cards=false;loadStats();loadCases();setStatus('Đã cập nhật hồ sơ thẻ.');}).catch(function(err){drawerError(err.message||'Cập nhật thất bại. Vui lòng thử lại.');}).finally(function(){btn.disabled=false;});
  }
  function addLog(){var app=pst.selected;if(!app)return;var inp=document.getElementById('internal-note-input'),note=inp.value.trim();if(!note){drawerError('Vui lòng nhập nội dung ghi chú.');return;}api.cardOps.addLog(app.id,note).then(function(){inp.value='';openDrawer(app.id);}).catch(function(err){drawerError(err.message||'Thêm ghi chú thất bại.');});}
  document.getElementById('closeDrawerXBtn').addEventListener('click',closeDrawer);
  document.getElementById('closeDrawerBtn').addEventListener('click',closeDrawer);
  document.getElementById('saveOrchestrationBtn').addEventListener('click',saveDrawer);
  document.getElementById('orchestrate-drawer').addEventListener('click',function(e){if(e.target===this)closeDrawer();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&pst.selected)closeDrawer();});
  var sb=document.getElementById('search-box');sb.addEventListener('input',function(){clearTimeout(pst.timer);pst.timer=setTimeout(function(){pst.page=1;loadCases();},350);});

  /* ---------- Loans pending ---------- */
  var loansCache=[];
  function normLoan(r){r=r||{};return{id:r.id||r.loan_id||'',customer:r.full_name||r.customer_name||r.name||'—',phone:r.phone||'',account:r.account_number||'',product:r.product_name||r.product_code||'—',amount:Number(r.principal_amount!=null?r.principal_amount:r.amount)||0,term:r.term_months||r.termMonths||'—',monthly:Number(r.monthly_payment!=null?r.monthly_payment:r.monthlyPayment)||0,created:fmtDate(r.created_at||r.createdAt)};}
  function renderLoans(){
    var tb=document.getElementById('loans-tbody'),mw=document.getElementById('loans-cards-mobile'),cnt=document.getElementById('loans-count');
    if(cnt)cnt.textContent=loansCache.length+' khoản vay';
    if(!loansCache.length){tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Không có khoản vay nào đang chờ phê duyệt.</td></tr>';mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Không có khoản vay nào đang chờ phê duyệt.</div>';return;}
    tb.innerHTML=loansCache.map(function(l){return'<tr class="table-row"><td class="table-cell"><p class="card-ops-customer-name">'+esc(l.customer)+'</p><p class="card-ops-customer-meta">'+esc(l.phone)+(l.account?' • TK '+esc(l.account):'')+'</p></td><td class="table-cell">'+esc(l.product)+'</td><td class="table-cell text-right admin-mono">'+fmtMoney(l.amount)+'</td><td class="table-cell">'+esc(l.term)+' tháng</td><td class="table-cell text-right admin-mono">'+fmtMoney(l.monthly)+'</td><td class="table-cell card-ops-mono">'+esc(l.created)+'</td><td class="table-cell text-right"><span class="admin-actions"><button type="button" class="btn-card-ops" data-approve="'+esc(l.id)+'">Phê duyệt</button><button type="button" class="btn-danger-card-ops" data-reject="'+esc(l.id)+'">Từ chối</button></span></td></tr>';}).join('');
    mw.innerHTML=loansCache.map(function(l){return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id">'+esc(l.customer)+'</span></div><div class="card-ops-case-card__body"><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Sản phẩm</span><span class="card-ops-case-card__value">'+esc(l.product)+'</span></div><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Số tiền</span><span class="card-ops-case-card__value">'+fmtMoney(l.amount)+'</span></div><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Kỳ hạn</span><span class="card-ops-case-card__value">'+esc(l.term)+' tháng</span></div><div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Ngày gửi</span><span class="card-ops-case-card__value">'+esc(l.created)+'</span></div></div><div class="card-ops-case-card__footer admin-actions"><button type="button" class="btn-card-ops" data-approve="'+esc(l.id)+'">Phê duyệt</button><button type="button" class="btn-danger-card-ops" data-reject="'+esc(l.id)+'">Từ chối</button></div></article>';}).join('');
    bindLoanActions();
  }
  function bindLoanActions(){
    document.querySelectorAll('#panel-loans [data-approve],#panel-loans [data-reject]').forEach(function(b){
      b.addEventListener('click',function(){
        var id=b.dataset.approve||b.dataset.reject, approved=!!b.dataset.approve;
        if(!window.confirm(approved?'Phê duyệt khoản vay này? Khoản vay sẽ được kích hoạt và giải ngân.':'Từ chối khoản vay này?'))return;
        b.disabled=true;setStatus('Đang xử lý khoản vay...');
        api.loans.approveLoan(id,{approved:approved}).then(function(){setStatus(approved?'Đã phê duyệt khoản vay.':'Đã từ chối khoản vay.');loadLoans(true);}).catch(function(err){setStatus(err.message||'Xử lý khoản vay thất bại.');b.disabled=false;});
      });
    });
  }
  function loadLoans(force){
    var tb=document.getElementById('loans-tbody');if(tb&&!loansCache.length)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Đang tải...</td></tr>';
    return api.loans.getPendingLoans({page:1,limit:50}).then(function(resp){
      var payload=unwrap(resp);loansCache=pickArr(payload).map(normLoan);
      var pag=(payload&&payload.pagination)||{};
      summary.loansTotal=pag.total!=null?Number(pag.total):loansCache.length;
      renderLoans();renderOverview();
    }).catch(function(err){console.info('Admin pending loans unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Chưa tải được danh sách khoản vay. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';});
  }

  /* ---------- Support chat with guests ---------- */
  var supportAnswers=[];
  var activeChatId=null;
  var chatPollTimer=null;
  function chatBubble(m){
    var who=m.sender==='admin'?'admin':'guest';
    var label=who==='admin'?'Admin':'Khách';
    return'<div class="admin-chat-msg admin-chat-msg--'+who+'"><span class="admin-chat-msg__meta">'+esc(label)+' · '+esc(fmtDate(m.created_at))+'</span><p>'+esc(m.message||'')+'</p></div>';
  }
  function renderChatThread(messages){
    var box=document.getElementById('adminChatThread');if(!box)return;
    box.innerHTML=messages&&messages.length?messages.map(chatBubble).join(''):'<p class="card-ops-empty">Chưa có tin nhắn trong phiên này.</p>';
    box.scrollTop=box.scrollHeight;
  }
  function openChatThread(requestId){
    if(!requestId)return;
    activeChatId=requestId;
    var panel=document.getElementById('adminChatPanel');
    if(panel)panel.hidden=false;
    document.getElementById('adminChatTitle').textContent='Phiên chat';
    document.getElementById('adminChatMeta').textContent='Đang tải hội thoại...';
    var quick=document.getElementById('adminChatQuick');
    if(quick)quick.innerHTML=supportAnswers.map(function(a,i){return'<button type="button" class="btn-secondary-card-ops" data-quick-answer="'+i+'">'+esc(a.slice(0,42))+'…</button>';}).join('');
    if(quick)quick.querySelectorAll('[data-quick-answer]').forEach(function(b){b.addEventListener('click',function(){var inp=document.getElementById('adminChatInput');inp.value=supportAnswers[Number(b.dataset.quickAnswer)]||'';inp.focus();});});
    refreshChatThread();
    clearInterval(chatPollTimer);
    chatPollTimer=setInterval(function(){if(activeChatId===requestId&&panel&&!panel.hidden)refreshChatThread();},8000);
    var inp=document.getElementById('adminChatInput');if(inp)inp.focus();
    if(panel)panel.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function refreshChatThread(){
    if(!activeChatId||!api.supportThread)return Promise.resolve();
    return api.supportThread(activeChatId).then(function(resp){
      var data=resp||{};
      var msgs=Array.isArray(data.messages)?data.messages:[];
      if(data.reply&&!msgs.some(function(m){return m.sender==='admin'&&m.message===data.reply;}))msgs.push({sender:'admin',message:data.reply,created_at:''});
      renderChatThread(msgs);
      var g=data.guest||{};
      document.getElementById('adminChatMeta').textContent=[g.name?[g.name,g.phone].filter(Boolean).join(' · '):'',g.topic?'Chủ đề: '+g.topic:''].filter(Boolean).join(' — ')||'Khách từ chat trang chủ';
      document.getElementById('adminChatTitle').textContent=g.name?('Chat với '+g.name):'Phiên chat với khách';
    }).catch(function(err){console.info('Admin chat thread unavailable:',err);var m=document.getElementById('adminChatMeta');if(m)m.textContent='Chưa tải được hội thoại. Hãy thử Làm mới.';});
  }
  function closeChatThread(){
    activeChatId=null;clearInterval(chatPollTimer);
    var panel=document.getElementById('adminChatPanel');if(panel)panel.hidden=true;
  }
  var closeChatBtn=document.getElementById('closeAdminChatBtn');
  if(closeChatBtn)closeChatBtn.addEventListener('click',closeChatThread);
  var chatForm=document.getElementById('adminChatForm');
  if(chatForm)chatForm.addEventListener('submit',function(e){
    e.preventDefault();
    var inp=document.getElementById('adminChatInput');var text=inp.value.trim();
    if(!text||!activeChatId)return;
    var btn=document.getElementById('adminChatSendBtn');btn.disabled=true;
    api.sendAdminMessage(activeChatId,text).then(function(){inp.value='';setStatus('Đã gửi tin nhắn cho khách.');refreshChatThread();}).catch(function(err){setStatus(err.message||'Chưa gửi được tin nhắn.');}).finally(function(){btn.disabled=false;inp.focus();});
  });
  function loadSupport(){
    var list=document.getElementById('supportItems');list.innerHTML='<li>Đang tải phiên chat...</li>';
    return api.supportInbox().then(function(resp){
      var items=(resp&&resp.items)||[];supportAnswers=(resp&&resp.answers)||[];
      summary.supportPending=items.filter(function(i){return !i.reply;}).length;
      renderOverview();
      if(!items.length){list.textContent='Chưa có phiên chat nào từ trang chủ.';return;}
      list.replaceChildren.apply(list,items.map(function(item){
        var row=document.createElement('li');
        var name=item.guest_name||'Khách trang chủ';
        var meta=[item.guest_phone||'',item.guest_topic||''].filter(Boolean).join(' · ');
        var preview=item.last_message||item.message||'';
        row.textContent=name+(meta?' ('+meta+')':'')+' · '+(item.last_at||item.created_at||'')+' · '+preview;
        if(item.reference_id){
          var open=document.createElement('button');open.type='button';open.className='btn-card-ops';open.textContent='Mở chat';
          open.addEventListener('click',function(){openChatThread(item.reference_id);});
          row.append(open);
        }
        return row;
      }));
    }).catch(function(err){console.info('Admin support inbox unavailable:',err);list.textContent='Chưa tải được phiên chat. Hãy thử Làm mới.';});
  }
  document.getElementById('refreshSupport').addEventListener('click',function(){loadSupport();});

  /* ---------- Admin stats (overview) ---------- */
  var myId = currentUser && currentUser.id ? String(currentUser.id) : '';
  var statsDays=7;
  function renderAdminStats(d){
    var grid=document.getElementById('admin-stats-grid'), chart=document.getElementById('admin-users-chart');
    if(!grid||!d){return;}
    var u=d.users||{}, a=d.accounts||{};
    var items=[
      ['Tổng người dùng', u.total!=null?u.total:'—'],
      ['Đang hoạt động', u.active!=null?u.active:'—'],
      ['Bị khóa', u.locked!=null?u.locked:'—'],
      ['Tổng tài khoản ngân hàng', a.total!=null?a.total:'—'],
      ['Số dư toàn hệ thống', a.balanceTotal!=null?fmtMoney(a.balanceTotal):'—'],
      ['Hồ sơ thẻ điều phối', d.cardOpsCases!=null?d.cardOpsCases:'—'],
      ['Quản trị viên', u.admins!=null?u.admins:'—'],
      ['Điều phối viên (staff)', u.staff!=null?u.staff:'—']
    ];
    grid.innerHTML=items.map(function(x){return'<div class="admin-stat"><div class="admin-stat__label">'+esc(x[0])+'</div><div class="admin-stat__value">'+esc(x[1])+'</div></div>';}).join('');
    var rows=Array.isArray(u.newLast7Days)?u.newLast7Days:[];
    if(!rows.length){chart.innerHTML='<span class="admin-chart__empty">Chưa có người dùng mới trong '+statsDays+' ngày gần nhất.</span>';return;}
    var max=Math.max.apply(null,rows.map(function(r){return Number(r.count)||0;}).concat([1]));
    chart.innerHTML=rows.map(function(r){var h=Math.max(4,Math.round(((Number(r.count)||0)/max)*64));return'<div class="admin-chart__bar-wrap"><span class="admin-chart__count">'+esc(r.count)+'</span><span class="admin-chart__bar" style="height:'+h+'px" aria-hidden="true"></span><span>'+esc(String(r.day||'').slice(5))+'</span></div>';}).join('');
  }
  function loadAdminStats(){
    if(!api.admin||!api.admin.getStats)return Promise.resolve();
    return api.admin.getStats({days:statsDays}).then(function(resp){
      var d=unwrap(resp);renderAdminStats(d);
      if(d&&d.users){summary.usersTotal=d.users.total;summary.usersLocked=d.users.locked||0;renderOverview();}
    }).catch(function(err){console.info('Admin stats unavailable:',err);var g=document.getElementById('admin-stats-grid');if(g)g.innerHTML='<p class="card-ops-empty">Chưa tải được thống kê vận hành.</p>';});
  }
  var refBtn=document.getElementById('refreshOverview');
  if(refBtn)refBtn.addEventListener('click',function(){setStatus('Đang làm mới tổng quan...');loadStats();loadAdminStats();});
  document.querySelectorAll('[data-stats-days]').forEach(function(b){
    b.addEventListener('click',function(){
      statsDays=parseInt(b.dataset.statsDays,10)||7;
      document.querySelectorAll('[data-stats-days]').forEach(function(x){var on=String(x.dataset.statsDays)===String(statsDays);x.classList.toggle('active',on);x.setAttribute('aria-pressed',on);});
      loadAdminStats();
    });
  });

  /* ---------- Users (admin) ---------- */
  var ROLE_META={customer:{label:'Khách hàng',cls:''},staff:{label:'Điều phối viên',cls:'admin-badge--staff'},admin:{label:'Quản trị viên',cls:'admin-badge--admin'}};
  var STATUS_LABEL={active:'Hoạt động',inactive:'Tạm ngưng',locked:'Bị khóa'};
  var ust={role:'ALL',page:1,perPage:10,users:[],total:0,totalPages:1,timer:null};
  function roleBadge(role){var m=ROLE_META[role]||{label:role,cls:''};return'<span class="admin-badge '+m.cls+'">'+esc(m.label)+'</span>';}
  function statusBadge(s){var cls=s==='active'?'admin-badge--active':s==='locked'?'admin-badge--locked':'admin-badge--inactive';return'<span class="admin-badge '+cls+'">'+esc(STATUS_LABEL[s]||s)+'</span>';}
  function userActions(u){
    var self=String(u.id)===myId;
    var dis=self?' disabled':'', disTitle=self?' title="Không thao tác trên tài khoản của chính mình"':'';
    var roleSel='<select data-user-role="'+esc(u.id)+'" aria-label="Đổi quyền cho '+esc(u.full_name||u.username)+'"'+dis+disTitle+'>'+Object.keys(ROLE_META).map(function(r){return'<option value="'+r+'"'+(u.role===r?' selected':'')+'>'+ROLE_META[r].label+'</option>';}).join('')+'</select>';
    var toggle=u.status==='active'
      ?'<button type="button" class="btn-danger-card-ops" data-user-toggle="'+esc(u.id)+'"'+dis+disTitle+'>Khóa</button>'
      :'<button type="button" class="btn-card-ops" data-user-toggle="'+esc(u.id)+'"'+dis+disTitle+'>Mở khóa</button>';
    var revoke='<button type="button" class="btn-secondary-card-ops" data-user-revoke="'+esc(u.id)+'"'+dis+disTitle+'>Đăng xuất tất cả</button>';
    var impersonateBlocked=self||u.role==='admin'||u.status!=='active';
    var impDis=impersonateBlocked?' disabled':'';
    var impTitle=self?' title="Bạn đang đăng nhập bằng tài khoản này"':u.role==='admin'?' title="Không đăng nhập thay quản trị viên khác"':u.status!=='active'?' title="Tài khoản đang bị khóa hoặc tạm ngưng"':'';
    var impersonate='<button type="button" class="btn-secondary-card-ops" data-user-impersonate="'+esc(u.id)+'"'+impDis+impTitle+'>Đăng nhập thay</button>';
    var detail='<button type="button" class="btn-secondary-card-ops" data-user-detail="'+esc(u.id)+'">Chi tiết</button>';
    return'<span class="admin-user-actions">'+detail+roleSel+toggle+revoke+impersonate+'</span>';
  }
  function renderRolePills(){
    var c=document.getElementById('user-role-pills');if(!c)return;
    var list=[{k:'ALL',l:'Tất cả'},{k:'customer',l:'Khách hàng'},{k:'staff',l:'Điều phối viên'},{k:'admin',l:'Quản trị viên'}];
    c.innerHTML=list.map(function(p){return'<button type="button" aria-pressed="'+(ust.role===p.k)+'" data-ur="'+p.k+'" class="filter-pill '+(ust.role===p.k?'active':'')+'">'+esc(p.l)+'</button>';}).join('');
    c.querySelectorAll('[data-ur]').forEach(function(b){b.addEventListener('click',function(){ust.role=b.dataset.ur;ust.page=1;renderRolePills();loadUsers();});});
  }
  function renderUserPagination(){
    var bar=document.getElementById('user-pagination-bar');if(!bar)return;
    if(ust.totalPages<=1){bar.innerHTML='';return;}
    var s=Math.max(1,ust.page-2),e=Math.min(ust.totalPages,s+4),h='';s=Math.max(1,e-4);
    h='<span class="card-ops-count" style="margin-right:8px;">Trang '+ust.page+'/'+ust.totalPages+'</span>';
    h+='<button type="button" class="btn-secondary-card-ops" data-upg="'+(ust.page-1)+'"'+(ust.page<=1?' disabled':'')+'>‹ Trước</button>';
    for(var x=s;x<=e;x++)h+='<button type="button" class="btn-secondary-card-ops" data-upg="'+x+'"'+(x===ust.page?' disabled aria-current="page"':'')+'>'+x+'</button>';
    h+='<button type="button" class="btn-secondary-card-ops" data-upg="'+(ust.page+1)+'"'+(ust.page>=ust.totalPages?' disabled':'')+'>Sau ›</button>';
    bar.innerHTML=h;
    bar.querySelectorAll('[data-upg]').forEach(function(b){b.addEventListener('click',function(){var p=parseInt(b.dataset.upg,10);if(p>=1&&p<=ust.totalPages){ust.page=p;loadUsers();}});});
  }
  function renderUsers(){
    var tb=document.getElementById('users-tbody'),mw=document.getElementById('users-cards-mobile'),cnt=document.getElementById('users-count');
    if(cnt)cnt.textContent=ust.total+' người dùng';
    if(!ust.users.length){
      if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Không tìm thấy người dùng phù hợp.</td></tr>';
      if(mw)mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Không tìm thấy người dùng phù hợp.</div>';
      renderUserPagination();return;
    }
    tb.innerHTML=ust.users.map(function(u){
      var self=String(u.id)===myId;
      return'<tr class="table-row"><td class="table-cell"><p class="card-ops-customer-name">'+esc(u.full_name||'—')+(self?' <span class="admin-self">(Bạn)</span>':'')+'</p><p class="card-ops-customer-meta">@'+esc(u.username)+'</p></td>'
        +'<td class="table-cell"><p>'+esc(u.email||'—')+'</p><p class="card-ops-customer-meta">'+esc(u.phone||'—')+'</p></td>'
        +'<td class="table-cell">'+roleBadge(u.role)+'</td><td class="table-cell">'+statusBadge(u.status)+'</td>'
        +'<td class="table-cell text-right admin-mono">'+esc(u.account_count!=null?u.account_count:0)+'</td>'
        +'<td class="table-cell card-ops-mono">'+esc(u.last_login_at?fmtDate(u.last_login_at):'Chưa đăng nhập')+'</td>'
        +'<td class="table-cell text-right">'+userActions(u)+'</td></tr>';
    }).join('');
    mw.innerHTML=ust.users.map(function(u){
      var self=String(u.id)===myId;
      return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id">'+esc(u.full_name||u.username)+(self?' (Bạn)':'')+'</span><span>'+statusBadge(u.status)+'</span></div>'
        +'<div class="card-ops-case-card__body">'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Liên hệ</span><span class="card-ops-case-card__value">'+esc(u.email||'—')+' • '+esc(u.phone||'—')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Quyền</span><span class="card-ops-case-card__value">'+roleBadge(u.role)+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Tài khoản</span><span class="card-ops-case-card__value">'+esc(u.account_count!=null?u.account_count:0)+' tài khoản</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Đăng nhập cuối</span><span class="card-ops-case-card__value">'+esc(u.last_login_at?fmtDate(u.last_login_at):'Chưa đăng nhập')+'</span></div></div>'
        +'<div class="card-ops-case-card__footer">'+userActions(u)+'</div></article>';
    }).join('');
    bindUserActions();renderUserPagination();
  }
  function bindUserActions(){
    document.querySelectorAll('#panel-users [data-user-detail]').forEach(function(btn){
      btn.addEventListener('click',function(){openUserDetail(btn.dataset.userDetail,btn);});
    });
    document.querySelectorAll('#panel-users [data-user-role]').forEach(function(sel){
      sel.addEventListener('change',function(){
        var id=sel.dataset.userRole, old=(ust.users.find(function(x){return String(x.id)===String(id);})||{}).role;
        if(sel.value===old)return;
        if(!window.confirm('Đổi quyền người dùng này thành "'+ROLE_META[sel.value].label+'"?')){sel.value=old;return;}
        sel.disabled=true;
        api.admin.updateUser(id,{role:sel.value}).then(function(){setStatus('Đã đổi quyền người dùng.');refreshAfterUserChange();}).catch(function(err){setStatus(err.message||'Đổi quyền thất bại.');sel.disabled=false;});
      });
    });
    document.querySelectorAll('#panel-users [data-user-toggle]').forEach(function(btn){
      btn.addEventListener('click',function(){
        var id=btn.dataset.userToggle, u=ust.users.find(function(x){return String(x.id)===String(id);});if(!u)return;
        var next=u.status==='active'?'locked':'active';
        if(!window.confirm(next==='locked'?'Khóa tài khoản này? Người dùng sẽ bị đăng xuất khỏi mọi thiết bị.':'Mở khóa tài khoản này (xóa cả đếm lần đăng nhập sai)?'))return;
        btn.disabled=true;
        api.admin.updateUser(id,{status:next}).then(function(){setStatus(next==='active'?'Đã mở khóa tài khoản.':'Đã khóa tài khoản.');refreshAfterUserChange();}).catch(function(err){setStatus(err.message||'Cập nhật trạng thái thất bại.');btn.disabled=false;});
      });
    });
    document.querySelectorAll('#panel-users [data-user-revoke]').forEach(function(btn){
      btn.addEventListener('click',function(){
        var id=btn.dataset.userRevoke;
        if(!window.confirm('Đăng xuất người dùng này khỏi tất cả thiết bị?'))return;
        btn.disabled=true;
        api.admin.revokeUserSessions(id).then(function(r){var n=unwrap(r);setStatus('Đã đăng xuất khỏi '+(n&&n.revoked!=null?n.revoked:0)+' phiên.');btn.disabled=false;}).catch(function(err){setStatus(err.message||'Đăng xuất thất bại.');btn.disabled=false;});
      });
    });
    document.querySelectorAll('#panel-users [data-user-impersonate]').forEach(function(btn){
      btn.addEventListener('click',function(){
        var id=btn.dataset.userImpersonate;
        var u=ust.users.find(function(x){return String(x.id)===String(id);});
        if(!u)return;
        var label=u.full_name||u.username;
        if(!window.confirm('Đăng nhập thay '+label+' (@'+u.username+')? Bạn sẽ vào VCB Digibank với quyền của người dùng này.'))return;
        btn.disabled=true;
        setStatus('Đang đăng nhập thay '+label+'...');
        api.admin.impersonateUser(id).then(function(){
          window.location.href='../../dashboard.html';
        }).catch(function(err){
          setStatus(err.message||'Đăng nhập thay thất bại.');
          btn.disabled=false;
        });
      });
    });
  }
  function refreshAfterUserChange(){loaded.users=false;loadUsers();loadAdminStats();}
  function loadUsers(){
    var tb=document.getElementById('users-tbody');
    if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Đang tải người dùng...</td></tr>';
    var params={page:ust.page,limit:ust.perPage};
    if(ust.role!=='ALL')params.role=ust.role;
    var q=document.getElementById('user-search-box').value.trim();if(q)params.search=q;
    return api.admin.getUsers(params).then(function(resp){
      var payload=unwrap(resp)||{},pag=payload.pagination||{};
      ust.users=Array.isArray(payload.users)?payload.users:pickArr(payload);
      ust.total=Number(pag.total!=null?pag.total:ust.users.length)||ust.users.length;
      ust.totalPages=Math.max(1,Number(pag.totalPages)||Math.ceil(ust.total/ust.perPage));
      ust.page=Number(pag.page||ust.page)||ust.page;
      summary.usersTotal=ust.total;
      renderUsers();
    }).catch(function(err){console.info('Admin users unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Chưa tải được danh sách người dùng. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';renderUserPagination();});
  }
  function loadUsersTab(){renderRolePills();loadUsers();}

  /* ---------- Accounts management ---------- */
  var acct={type:'ALL',page:1,perPage:10,accounts:[],total:0,totalPages:1,timer:null};
  var ACCOUNT_TYPES={checking:'Thanh toán',savings:'Tiết kiệm',credit:'Tín dụng',investment:'Đầu tư'};
  var ACCOUNT_STATUS={active:{label:'Hoạt động',cls:'admin-badge--active'},frozen:{label:'Đang phong tỏa',cls:'admin-badge--locked'},closed:{label:'Đã đóng',cls:'admin-badge--inactive'}};
  function accountStatusBadge(s){var m=ACCOUNT_STATUS[s]||ACCOUNT_STATUS.active;return'<span class="admin-badge '+m.cls+'">'+m.label+'</span>';}
  function renderAccountTypePills(){
    var c=document.getElementById('account-type-pills');if(!c)return;
    var list=[{k:'ALL',l:'Tất cả'}].concat(Object.keys(ACCOUNT_TYPES).map(function(k){return{k:k,l:ACCOUNT_TYPES[k]};}));
    c.innerHTML=list.map(function(p){return'<button type="button" aria-pressed="'+(acct.type===p.k)+'" data-at="'+esc(p.k)+'" class="filter-pill '+(acct.type===p.k?'active':'')+'">'+esc(p.l)+'</button>';}).join('');
    c.querySelectorAll('[data-at]').forEach(function(b){b.addEventListener('click',function(){acct.type=b.dataset.at;acct.page=1;renderAccountTypePills();loadAccounts();});});
  }
  function renderAccountPagination(){
    var bar=document.getElementById('account-pagination-bar');if(!bar)return;
    if(acct.totalPages<=1){bar.innerHTML='';return;}
    var s=Math.max(1,acct.page-2),e=Math.min(acct.totalPages,s+4),h='';s=Math.max(1,e-4);
    h='<span class="card-ops-count" style="margin-right:8px;">Trang '+acct.page+'/'+acct.totalPages+'</span>';
    h+='<button type="button" class="btn-secondary-card-ops" data-acpg="'+(acct.page-1)+'"'+(acct.page<=1?' disabled':'')+'>‹ Trước</button>';
    for(var x=s;x<=e;x++)h+='<button type="button" class="btn-secondary-card-ops" data-acpg="'+x+'"'+(x===acct.page?' disabled aria-current="page"':'')+'>'+x+'</button>';
    h+='<button type="button" class="btn-secondary-card-ops" data-acpg="'+(acct.page+1)+'"'+(acct.page>=acct.totalPages?' disabled':'')+'>Sau ›</button>';
    bar.innerHTML=h;
    bar.querySelectorAll('[data-acpg]').forEach(function(b){b.addEventListener('click',function(){var p=parseInt(b.dataset.acpg,10);if(p>=1&&p<=acct.totalPages){acct.page=p;loadAccounts();}});});
  }
  function accountActions(a){
    if(a.status==='closed')return'<span class="admin-row-actions"><span class="card-ops-customer-meta">Tài khoản đã đóng</span></span>';
    var toggle=a.status==='active'
      ?'<button type="button" class="btn-danger-card-ops" data-account-freeze="'+esc(a.id)+'">Phong tỏa</button>'
      :'<button type="button" class="btn-card-ops" data-account-unfreeze="'+esc(a.id)+'">Mở phong tỏa</button>';
    return'<span class="admin-row-actions">'
      +toggle
      +'<button type="button" class="btn-secondary-card-ops" data-account-close="'+esc(a.id)+'">Đóng tài khoản</button></span>';
  }
  function renderAccounts(){
    var tb=document.getElementById('accounts-tbody'),mw=document.getElementById('accounts-cards-mobile'),cnt=document.getElementById('accounts-count');
    if(cnt)cnt.textContent=acct.total+' tài khoản';
    if(!acct.accounts.length){
      if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Không tìm thấy tài khoản phù hợp.</td></tr>';
      if(mw)mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Không tìm thấy tài khoản phù hợp.</div>';
      renderAccountPagination();return;
    }
    tb.innerHTML=acct.accounts.map(function(a){
      return'<tr class="table-row"><td class="table-cell card-ops-mono">'+esc(a.account_number||'—')+'</td>'
        +'<td class="table-cell"><p class="card-ops-customer-name">'+esc(a.full_name||'—')+'</p><p class="card-ops-customer-meta">@'+esc(a.username||'')+'</p></td>'
        +'<td class="table-cell">'+esc(a.typeLabel||ACCOUNT_TYPES[a.account_type]||a.account_type||'—')+'</td>'
        +'<td class="table-cell">'+accountStatusBadge(a.status)+'</td>'
        +'<td class="table-cell text-right admin-mono">'+fmtMoney(a.balance)+'</td>'
        +'<td class="table-cell card-ops-mono">'+esc(fmtDate(a.opened_at))+'</td>'
        +'<td class="table-cell text-right">'+accountActions(a)+'</td></tr>';
    }).join('');
    mw.innerHTML=acct.accounts.map(function(a){
      return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id card-ops-mono">'+esc(a.account_number||'—')+'</span><span>'+accountStatusBadge(a.status)+'</span></div>'
        +'<div class="card-ops-case-card__body">'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Chủ tài khoản</span><span class="card-ops-case-card__value">'+esc(a.full_name||'—')+' (@'+esc(a.username||'')+')</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Loại</span><span class="card-ops-case-card__value">'+esc(a.typeLabel||ACCOUNT_TYPES[a.account_type]||a.account_type||'—')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Số dư</span><span class="card-ops-case-card__value">'+fmtMoney(a.balance)+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Mở ngày</span><span class="card-ops-case-card__value">'+esc(fmtDate(a.opened_at))+'</span></div></div>'
        +'<div class="card-ops-case-card__footer">'+accountActions(a)+'</div></article>';
    }).join('');
    bindAccountActions();renderAccountPagination();
  }
  function bindAccountActions(){
    function act(attr,next,confirmText,doneMsg){
      document.querySelectorAll('#panel-accounts [data-'+attr+']').forEach(function(btn){
        btn.addEventListener('click',function(){
          var id=btn.dataset[attr.replace(/-([a-z])/g,function(_,c){return c.toUpperCase();})];
          var a=acct.accounts.find(function(x){return String(x.id)===String(id);});if(!a)return;
          if(!window.confirm(confirmText(a)))return;
          btn.disabled=true;
          api.admin.updateAccountStatus(id,next).then(function(){setStatus(doneMsg(a));loadAccounts();}).catch(function(err){setStatus(err.message||'Cập nhật trạng thái thất bại.');btn.disabled=false;});
        });
      });
    }
    act('account-freeze','frozen',function(a){return 'Phong tỏa tài khoản '+a.account_number+' của '+((a.full_name||'')+' (@'+(a.username||'')+')')+'?';},function(){return 'Đã phong tỏa tài khoản.';});
    act('account-unfreeze','active',function(a){return 'Mở phong tỏa tài khoản '+a.account_number+'?';},function(){return 'Đã mở phong tỏa tài khoản.';});
    act('account-close','closed',function(a){return 'Đóng tài khoản '+a.account_number+'?'+(Number(a.balance)>0?' Số dư '+fmtMoney(a.balance)+' sẽ được hoàn về tài khoản tiết kiệm khác của khách.':'')+' Hành động này không thể hoàn tác.';},function(){return 'Đã đóng tài khoản.';});
  }
  function loadAccounts(){
    var tb=document.getElementById('accounts-tbody');
    if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Đang tải tài khoản...</td></tr>';
    var params={page:acct.page,limit:acct.perPage};
    if(acct.type!=='ALL')params.type=acct.type;
    var q=document.getElementById('account-search-box').value.trim();if(q)params.search=q;
    return api.admin.getAccounts(params).then(function(resp){
      var payload=unwrap(resp)||{},pag=payload.pagination||{};
      acct.accounts=Array.isArray(payload.accounts)?payload.accounts:pickArr(payload);
      acct.total=Number(pag.total!=null?pag.total:acct.accounts.length)||acct.accounts.length;
      acct.totalPages=Math.max(1,Number(pag.totalPages)||Math.ceil(acct.total/acct.perPage));
      acct.page=Number(pag.page||acct.page)||acct.page;
      renderAccounts();
    }).catch(function(err){console.info('Admin accounts unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="7" class="card-ops-empty">Chưa tải được danh sách tài khoản. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';renderAccountPagination();});
  }
  function loadAccountsTab(){
    renderAccountTypePills();
    var search=document.getElementById('account-search-box');
    if(search&&!search.dataset.bound){
      search.dataset.bound='1';
      search.addEventListener('input',function(){clearTimeout(acct.timer);acct.timer=setTimeout(function(){acct.page=1;loadAccounts();},350);});
    }
    loadAccounts();
  }

  /* ---------- Transactions (system-wide) ---------- */
  var txs={type:'ALL',page:1,perPage:10,transactions:[],total:0,totalPages:1,timer:null,summary:null};
  var TX_TYPES={debit:'Ghi nợ',credit:'Ghi có',transfer_in:'Nhận chuyển khoản',transfer_out:'Chuyển khoản đi',payment:'Thanh toán',refund:'Hoàn tiền',fee:'Phí',interest:'Lãi'};
  var TX_IN_TYPES=['credit','transfer_in','refund','interest'];
  function txTypeLabel(t){return TX_TYPES[t]||t||'—';}
  function renderTxTypePills(){
    var c=document.getElementById('tx-type-pills');if(!c)return;
    var list=[{k:'ALL',l:'Tất cả'}].concat(Object.keys(TX_TYPES).map(function(k){return{k:k,l:TX_TYPES[k]};}));
    c.innerHTML=list.map(function(p){return'<button type="button" aria-pressed="'+(txs.type===p.k)+'" data-tt="'+esc(p.k)+'" class="filter-pill '+(txs.type===p.k?'active':'')+'">'+esc(p.l)+'</button>';}).join('');
    c.querySelectorAll('[data-tt]').forEach(function(b){b.addEventListener('click',function(){txs.type=b.dataset.tt;txs.page=1;renderTxTypePills();loadTransactions();});});
  }
  function renderTxPagination(){
    var bar=document.getElementById('tx-pagination-bar');if(!bar)return;
    if(txs.totalPages<=1){bar.innerHTML='';return;}
    var s=Math.max(1,txs.page-2),e=Math.min(txs.totalPages,s+4),h='';s=Math.max(1,e-4);
    h='<span class="card-ops-count" style="margin-right:8px;">Trang '+txs.page+'/'+txs.totalPages+'</span>';
    h+='<button type="button" class="btn-secondary-card-ops" data-txpg="'+(txs.page-1)+'"'+(txs.page<=1?' disabled':'')+'>‹ Trước</button>';
    for(var x=s;x<=e;x++)h+='<button type="button" class="btn-secondary-card-ops" data-txpg="'+x+'"'+(x===txs.page?' disabled aria-current="page"':'')+'>'+x+'</button>';
    h+='<button type="button" class="btn-secondary-card-ops" data-txpg="'+(txs.page+1)+'"'+(txs.page>=txs.totalPages?' disabled':'')+'>Sau ›</button>';
    bar.innerHTML=h;
    bar.querySelectorAll('[data-txpg]').forEach(function(b){b.addEventListener('click',function(){var p=parseInt(b.dataset.txpg,10);if(p>=1&&p<=txs.totalPages){txs.page=p;loadTransactions();}});});
  }
  function txAmountHtml(t){
    var incoming=TX_IN_TYPES.indexOf(t.type)>=0;
    var sign=incoming?'+':'−';
    return'<span class="tx-amount '+(incoming?'tx-amount--in':'tx-amount--out')+'">'+sign+fmtMoney(t.amount)+'</span>';
  }
  function renderTransactions(){
    var tb=document.getElementById('transactions-tbody'),mw=document.getElementById('transactions-cards-mobile'),cnt=document.getElementById('transactions-count'),sum=document.getElementById('tx-summary');
    if(cnt)cnt.textContent=txs.total+' giao dịch';
    if(sum&&txs.summary)sum.textContent='Tổng vào '+fmtMoney(txs.summary.totalIn||0)+' · Tổng ra '+fmtMoney(txs.summary.totalOut||0)+' (theo bộ lọc)';
    if(!txs.transactions.length){
      if(tb)tb.innerHTML='<tr><td colspan="6" class="card-ops-empty">Không tìm thấy giao dịch phù hợp.</td></tr>';
      if(mw)mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Không tìm thấy giao dịch phù hợp.</div>';
      renderTxPagination();return;
    }
    tb.innerHTML=txs.transactions.map(function(t){
      return'<tr class="table-row"><td class="table-cell card-ops-mono">'+esc(fmtDate(t.created_at))+'</td>'
        +'<td class="table-cell"><p class="card-ops-mono">'+esc(t.account_number||'—')+'</p><p class="card-ops-customer-meta">'+esc(t.full_name||'')+' (@'+esc(t.username||'')+')</p></td>'
        +'<td class="table-cell">'+esc(txTypeLabel(t.type))+'</td>'
        +'<td class="table-cell">'+esc(t.description||'—')+'</td>'
        +'<td class="table-cell text-right">'+txAmountHtml(t)+'</td>'
        +'<td class="table-cell text-right admin-mono">'+fmtMoney(t.balance_after)+'</td></tr>';
    }).join('');
    mw.innerHTML=txs.transactions.map(function(t){
      return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id">'+esc(txTypeLabel(t.type))+'</span><span class="card-ops-mono">'+esc(fmtDate(t.created_at))+'</span></div>'
        +'<div class="card-ops-case-card__body">'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Tài khoản</span><span class="card-ops-case-card__value card-ops-mono">'+esc(t.account_number||'—')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Khách hàng</span><span class="card-ops-case-card__value">'+esc(t.full_name||'—')+' (@'+esc(t.username||'')+')</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Nội dung</span><span class="card-ops-case-card__value">'+esc(t.description||'—')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Số tiền</span><span class="card-ops-case-card__value">'+txAmountHtml(t)+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Số dư sau</span><span class="card-ops-case-card__value">'+fmtMoney(t.balance_after)+'</span></div></div></article>';
    }).join('');
    renderTxPagination();
  }
  function loadTransactions(){
    var tb=document.getElementById('transactions-tbody');
    if(tb)tb.innerHTML='<tr><td colspan="6" class="card-ops-empty">Đang tải giao dịch...</td></tr>';
    var params={page:txs.page,limit:txs.perPage};
    if(txs.type!=='ALL')params.type=txs.type;
    var q=document.getElementById('tx-search-box').value.trim();if(q)params.search=q;
    return api.admin.getTransactions(params).then(function(resp){
      var payload=unwrap(resp)||{},pag=payload.pagination||{};
      txs.transactions=Array.isArray(payload.transactions)?payload.transactions:pickArr(payload);
      txs.summary=payload.summary||null;
      txs.total=Number(pag.total!=null?pag.total:txs.transactions.length)||txs.transactions.length;
      txs.totalPages=Math.max(1,Number(pag.totalPages)||Math.ceil(txs.total/txs.perPage));
      txs.page=Number(pag.page||txs.page)||txs.page;
      renderTransactions();
    }).catch(function(err){console.info('Admin transactions unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="6" class="card-ops-empty">Chưa tải được danh sách giao dịch. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';renderTxPagination();});
  }
  function loadTransactionsTab(){
    renderTxTypePills();
    var search=document.getElementById('tx-search-box');
    if(search&&!search.dataset.bound){
      search.dataset.bound='1';
      search.addEventListener('input',function(){clearTimeout(txs.timer);txs.timer=setTimeout(function(){txs.page=1;loadTransactions();},350);});
    }
    loadTransactions();
  }

  /* ---------- News management ---------- */
  var nst={category:'ALL',page:1,perPage:10,articles:[],total:0,totalPages:1,timer:null};
  var ARTICLE_CATEGORIES={news:'Tin tức',promotion:'Ưu đãi',event:'Sự kiện'};
  var ARTICLE_STATUS={draft:{label:'Bản nháp',cls:'admin-badge--inactive'},published:{label:'Đã xuất bản',cls:'admin-badge--active'},archived:{label:'Đã lưu trữ',cls:'admin-badge--locked'}};
  function articleStatusBadge(s){var m=ARTICLE_STATUS[s]||ARTICLE_STATUS.draft;return'<span class="admin-badge '+m.cls+'">'+m.label+'</span>';}
  function renderNewsPills(){
    var c=document.getElementById('news-category-pills');if(!c)return;
    var list=[{k:'ALL',l:'Tất cả'}].concat(Object.keys(ARTICLE_CATEGORIES).map(function(k){return{k:k,l:ARTICLE_CATEGORIES[k]};}));
    c.innerHTML=list.map(function(p){return'<button type="button" aria-pressed="'+(nst.category===p.k)+'" data-nc="'+p.k+'" class="filter-pill '+(nst.category===p.k?'active':'')+'">'+esc(p.l)+'</button>';}).join('');
    c.querySelectorAll('[data-nc]').forEach(function(b){b.addEventListener('click',function(){nst.category=b.dataset.nc;nst.page=1;renderNewsPills();loadArticles();});});
  }
  function renderNewsPagination(){
    var bar=document.getElementById('news-pagination-bar');if(!bar)return;
    if(nst.totalPages<=1){bar.innerHTML='';return;}
    var s=Math.max(1,nst.page-2),e=Math.min(nst.totalPages,s+4),h='';s=Math.max(1,e-4);
    h='<span class="card-ops-count" style="margin-right:8px;">Trang '+nst.page+'/'+nst.totalPages+'</span>';
    h+='<button type="button" class="btn-secondary-card-ops" data-npg="'+(nst.page-1)+'"'+(nst.page<=1?' disabled':'')+'>‹ Trước</button>';
    for(var x=s;x<=e;x++)h+='<button type="button" class="btn-secondary-card-ops" data-npg="'+x+'"'+(x===nst.page?' disabled aria-current="page"':'')+'>'+x+'</button>';
    h+='<button type="button" class="btn-secondary-card-ops" data-npg="'+(nst.page+1)+'"'+(nst.page>=nst.totalPages?' disabled':'')+'>Sau ›</button>';
    bar.innerHTML=h;
    bar.querySelectorAll('[data-npg]').forEach(function(b){b.addEventListener('click',function(){var p=parseInt(b.dataset.npg,10);if(p>=1&&p<=nst.totalPages){nst.page=p;loadArticles();}});});
  }
  function articleActions(a){
    return'<span class="admin-row-actions">'
      +'<button type="button" class="btn-secondary-card-ops" data-article-edit="'+esc(a.id)+'">Sửa</button>'
      +'<button type="button" class="btn-danger-card-ops" data-article-delete="'+esc(a.id)+'">Xóa</button></span>';
  }
  function renderArticles(){
    var tb=document.getElementById('news-tbody'),mw=document.getElementById('news-cards-mobile'),cnt=document.getElementById('news-count');
    if(cnt)cnt.textContent=nst.total+' bài viết';
    if(!nst.articles.length){
      if(tb)tb.innerHTML='<tr><td colspan="5" class="card-ops-empty">Chưa có bài viết nào. Nhấn "Viết bài mới" để tạo bài đầu tiên.</td></tr>';
      if(mw)mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Chưa có bài viết nào.</div>';
      renderNewsPagination();return;
    }
    tb.innerHTML=nst.articles.map(function(a){
      return'<tr class="table-row"><td class="table-cell"><p class="card-ops-customer-name">'+esc(a.title||'—')+'</p><p class="card-ops-customer-meta">/'+esc(a.slug||'')+(a.author?' • '+esc(a.author):'')+'</p></td>'
        +'<td class="table-cell">'+esc(ARTICLE_CATEGORIES[a.category]||a.category||'—')+'</td>'
        +'<td class="table-cell">'+articleStatusBadge(a.status)+'</td>'
        +'<td class="table-cell card-ops-mono">'+esc(fmtDate(a.updated_at||a.created_at))+'</td>'
        +'<td class="table-cell text-right">'+articleActions(a)+'</td></tr>';
    }).join('');
    mw.innerHTML=nst.articles.map(function(a){
      return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id">'+esc(a.title||'—')+'</span><span>'+articleStatusBadge(a.status)+'</span></div>'
        +'<div class="card-ops-case-card__body">'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Chuyên mục</span><span class="card-ops-case-card__value">'+esc(ARTICLE_CATEGORIES[a.category]||a.category||'—')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Đường dẫn</span><span class="card-ops-case-card__value">/'+esc(a.slug||'')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Cập nhật</span><span class="card-ops-case-card__value card-ops-mono">'+esc(fmtDate(a.updated_at||a.created_at))+'</span></div></div>'
        +'<div class="card-ops-case-card__footer">'+articleActions(a)+'</div></article>';
    }).join('');
    document.querySelectorAll('#panel-news [data-article-edit]').forEach(function(btn){btn.addEventListener('click',function(){editArticle(btn.dataset.articleEdit);});});
    document.querySelectorAll('#panel-news [data-article-delete]').forEach(function(btn){btn.addEventListener('click',function(){deleteArticle(btn.dataset.articleDelete,btn);});});
    renderNewsPagination();
  }
  function loadArticles(){
    var tb=document.getElementById('news-tbody');
    if(tb)tb.innerHTML='<tr><td colspan="5" class="card-ops-empty">Đang tải tin tức...</td></tr>';
    var params={page:nst.page,limit:nst.perPage};
    if(nst.category!=='ALL')params.category=nst.category;
    var q=document.getElementById('news-search-box').value.trim();if(q)params.search=q;
    return api.admin.getArticles(params).then(function(resp){
      var payload=unwrap(resp)||{},pag=payload.pagination||{};
      nst.articles=Array.isArray(payload.articles)?payload.articles:pickArr(payload);
      nst.total=Number(pag.total!=null?pag.total:nst.articles.length)||nst.articles.length;
      nst.totalPages=Math.max(1,Number(pag.totalPages)||Math.ceil(nst.total/nst.perPage));
      nst.page=Number(pag.page||nst.page)||nst.page;
      renderArticles();
    }).catch(function(err){console.info('Admin articles unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="5" class="card-ops-empty">Chưa tải được danh sách tin tức. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';renderNewsPagination();});
  }
  function resetArticleForm(){
    document.getElementById('articleForm').reset();
    document.getElementById('articleId').value='';
    document.getElementById('articleForm').hidden=true;
    document.getElementById('saveArticleBtn').textContent='Lưu bài viết';
  }
  function editArticle(id){
    var a=nst.articles.find(function(x){return String(x.id)===String(id);});
    var form=document.getElementById('articleForm');
    form.hidden=false;
    if(!a){setStatus('Không tìm thấy bài viết để sửa.');return;}
    document.getElementById('articleId').value=a.id;
    document.getElementById('articleTitle').value=a.title||'';
    document.getElementById('articleCategory').value=a.category||'news';
    document.getElementById('articleStatus').value=a.status||'draft';
    document.getElementById('articleSummary').value=a.summary||'';
    document.getElementById('articleThumbnail').value=a.thumbnail||'';
    document.getElementById('articleAuthor').value=a.author||'';
    document.getElementById('articleContent').value=a.content||'';
    document.getElementById('saveArticleBtn').textContent='Cập nhật bài viết';
    form.scrollIntoView({behavior:'smooth',block:'start'});
    document.getElementById('articleTitle').focus();
  }
  function deleteArticle(id,btn){
    var a=nst.articles.find(function(x){return String(x.id)===String(id);});
    if(!window.confirm('Xóa bài viết "'+((a&&a.title)||'')+'"? Hành động này không thể hoàn tác.'))return;
    btn.disabled=true;
    api.admin.deleteArticle(id).then(function(){setStatus('Đã xóa bài viết.');nst.page=1;loadArticles();}).catch(function(err){setStatus(err.message||'Xóa bài viết thất bại.');btn.disabled=false;});
  }
  function bindNewsTab(){
    var search=document.getElementById('news-search-box');
    search.addEventListener('input',function(){clearTimeout(nst.timer);nst.timer=setTimeout(function(){nst.page=1;loadArticles();},350);});
    document.getElementById('newArticleBtn').addEventListener('click',function(){
      document.getElementById('articleForm').reset();
      document.getElementById('articleId').value='';
      document.getElementById('articleForm').hidden=false;
      document.getElementById('saveArticleBtn').textContent='Lưu bài viết';
      document.getElementById('articleTitle').focus();
    });
    document.getElementById('cancelArticleBtn').addEventListener('click',resetArticleForm);
    document.getElementById('articleForm').addEventListener('submit',function(e){
      e.preventDefault();
      var id=document.getElementById('articleId').value.trim();
      var payload={
        title:document.getElementById('articleTitle').value.trim(),
        category:document.getElementById('articleCategory').value,
        status:document.getElementById('articleStatus').value,
        summary:document.getElementById('articleSummary').value.trim(),
        thumbnail:document.getElementById('articleThumbnail').value.trim(),
        author:document.getElementById('articleAuthor').value.trim(),
        content:document.getElementById('articleContent').value.trim()
      };
      var btn=document.getElementById('saveArticleBtn');btn.disabled=true;
      var req=id?api.admin.updateArticle(id,payload):api.admin.createArticle(payload);
      req.then(function(){resetArticleForm();nst.page=1;loadArticles();setStatus(id?'Đã cập nhật bài viết.':'Đã tạo bài viết mới.');})
        .catch(function(err){setStatus(err.message||'Lưu bài viết thất bại.');})
        .finally(function(){btn.disabled=false;});
    });
  }
  function loadNewsTab(){renderNewsPills();bindNewsTab();loadArticles();}

  /* ---------- Broadcast notification ---------- */
  var BROADCAST_AUDIENCE_LABEL={all:'Tất cả người dùng đang hoạt động',customers:'Khách hàng đang hoạt động',staff:'Nhân viên và quản trị viên đang hoạt động'};
  var bcast={search:'',list:[],selected:{},loaded:false,timer:null};
  function broadcastSelectedIds(){return Object.keys(bcast.selected);}
  function broadcastSelectedNames(){
    return bcast.list.filter(function(u){return bcast.selected[String(u.id)];})
      .concat(Object.keys(bcast.selected).map(function(id){return bcast.selected[id];}).filter(function(u){return !bcast.list.some(function(x){return String(x.id)===String(u.id);});}))
      .map(function(u){return (u.full_name||u.username||'');});
  }
  function renderBroadcastRecipients(){
    var box=document.getElementById('broadcastRecipientList');if(!box)return;
    var total=bcast.list.length;
    if(!bcast.loaded){box.innerHTML='<div class="card-ops-empty">Đang tải danh sách người dùng...</div>';}
    else if(!total){box.innerHTML='<div class="card-ops-empty">Chưa tải được người dùng nào. Hãy kiểm tra kết nối rồi thử lại.</div>';}
    else{
      box.innerHTML=bcast.list.map(function(u){
        var checked=bcast.selected[String(u.id)]?' checked':'';
        var name=u.full_name||u.username||'—';
        var meta='@'+(u.username||'')+' • '+roleBadge(u.role)+' • '+(u.status==='active'?'Đang hoạt động':'Đã khóa');
        return'<label class="admin-recipient"><input type="checkbox" data-recipient-id="'+esc(u.id)+'"'+checked+'><span class="admin-recipient__text"><span class="admin-recipient__name">'+esc(name)+'</span><span class="admin-recipient__meta">'+meta+'</span></span></label>';
      }).join('');
      box.querySelectorAll('[data-recipient-id]').forEach(function(inp){
        inp.addEventListener('change',function(){
          var id=String(inp.dataset.recipientId),u=bcast.list.find(function(x){return String(x.id)===id;});
          if(inp.checked){if(u)bcast.selected[id]=u;}else{delete bcast.selected[id];}
          renderBroadcastRecipients();updateBroadcastPreview();
        });
      });
    }
    var hint=document.getElementById('broadcastSelectedHint');
    if(hint){
      var n=broadcastSelectedIds().length;
      hint.textContent=n?('Đã chọn '+n+' người dùng: '+broadcastSelectedNames().join(', ')+'.'):((bcast.search?'Không tìm thấy người dùng phù hợp với từ khóa. ':'Chưa chọn người dùng nào.'));
    }
  }
  function loadBroadcastRecipients(){
    var params={page:1,limit:100};
    if(bcast.search)params.search=bcast.search;
    api.admin.getUsers(params).then(function(resp){
      var payload=unwrap(resp)||{};
      bcast.list=Array.isArray(payload.users)?payload.users:pickArr(payload);
      bcast.loaded=true;renderBroadcastRecipients();updateBroadcastPreview();
    }).catch(function(err){console.info('Broadcast recipients unavailable:',err);bcast.loaded=true;renderBroadcastRecipients();updateBroadcastPreview();});
  }
  function updateBroadcastPreview(){
    var el=document.getElementById('broadcastPreview');if(!el)return;
    var aud=document.getElementById('broadcastAudience').value;
    var wrap=document.getElementById('broadcastRecipientsWrap');
    if(wrap)wrap.classList.toggle('hidden',aud!=='selected');
    if(aud==='selected'){
      var n=broadcastSelectedIds().length;
      el.textContent=n?('Thông báo sẽ được gửi riêng tới '+n+' người dùng đã chọn. Người dùng sẽ thấy trong mục thông báo trên Digibank.'):'Hãy chọn ít nhất một người dùng nhận thông báo.';
    }else{
      el.textContent='Thông báo sẽ được gửi tới: '+(BROADCAST_AUDIENCE_LABEL[aud]||BROADCAST_AUDIENCE_LABEL.all)+'. Người dùng sẽ thấy trong mục thông báo trên Digibank.';
    }
  }
  function loadBroadcastTab(){
    var form=document.getElementById('broadcastForm');
    if(form.dataset.bound)return;form.dataset.bound='1';
    updateBroadcastPreview();
    document.getElementById('broadcastAudience').addEventListener('change',function(){
      updateBroadcastPreview();
      if(document.getElementById('broadcastAudience').value==='selected'&&!bcast.loaded)loadBroadcastRecipients();
    });
    var rsearch=document.getElementById('broadcastRecipientSearch');
    if(rsearch)rsearch.addEventListener('input',function(){
      clearTimeout(bcast.timer);
      bcast.timer=setTimeout(function(){bcast.search=rsearch.value.trim();loadBroadcastRecipients();},350);
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var title=document.getElementById('broadcastTitleInput').value.trim();
      var message=document.getElementById('broadcastMessage').value.trim();
      var audience=document.getElementById('broadcastAudience').value;
      var payload={title:title,message:message,type:document.getElementById('broadcastType').value,audience:audience};
      var confirmText;
      if(audience==='selected'){
        var ids=broadcastSelectedIds();
        if(!ids.length){setStatus('Hãy chọn ít nhất một người dùng nhận thông báo.');return;}
        payload.userIds=ids;
        confirmText='Gửi thông báo "'+title+'" tới '+ids.length+' người dùng đã chọn ('+broadcastSelectedNames().join(', ')+')?';
      }else{
        confirmText='Gửi thông báo "'+title+'" tới '+(BROADCAST_AUDIENCE_LABEL[audience]||'')+'?';
      }
      if(!window.confirm(confirmText))return;
      var btn=document.getElementById('broadcastSendBtn');btn.disabled=true;
      api.admin.broadcastNotification(payload).then(function(resp){
        var d=unwrap(resp)||{};
        setStatus('Đã gửi thông báo tới '+(d.sentTo!=null?d.sentTo:0)+' người dùng.');
        form.reset();bcast.selected={};bcast.search='';bcast.loaded=false;
        if(rsearch)rsearch.value='';
        renderBroadcastRecipients();updateBroadcastPreview();
      }).catch(function(err){setStatus(err.message||'Gửi thông báo thất bại.');})
        .finally(function(){btn.disabled=false;});
    });
  }

  /* ---------- Audit log ---------- */
  var ast={action:'ALL',page:1,perPage:10,logs:[],total:0,totalPages:1,timer:null};
  var AUDIT_ACTIONS={
    'user.update':'Đổi quyền / trạng thái người dùng',
    'user.revoke_sessions':'Đăng xuất tất cả thiết bị',
    'article.create':'Tạo bài viết',
    'article.update':'Sửa bài viết',
    'article.delete':'Xóa bài viết',
    'notification.broadcast':'Gửi thông báo hệ thống',
    'user.impersonate':'Đăng nhập thay người dùng',
    'account.freeze':'Phong tỏa tài khoản',
    'account.unfreeze':'Mở phong tỏa tài khoản',
    'account.close':'Đóng tài khoản'
  };
  function auditActionLabel(a){return AUDIT_ACTIONS[a]||a||'—';}
  function renderAuditPills(){
    var c=document.getElementById('audit-action-pills');if(!c)return;
    var list=[{k:'ALL',l:'Tất cả'}].concat(Object.keys(AUDIT_ACTIONS).map(function(k){return{k:k,l:AUDIT_ACTIONS[k]};}));
    c.innerHTML=list.map(function(p){return'<button type="button" aria-pressed="'+(ast.action===p.k)+'" data-aa="'+esc(p.k)+'" class="filter-pill '+(ast.action===p.k?'active':'')+'">'+esc(p.l)+'</button>';}).join('');
    c.querySelectorAll('[data-aa]').forEach(function(b){b.addEventListener('click',function(){ast.action=b.dataset.aa;ast.page=1;renderAuditPills();loadAuditLogs();});});
  }
  function renderAuditPagination(){
    var bar=document.getElementById('audit-pagination-bar');if(!bar)return;
    if(ast.totalPages<=1){bar.innerHTML='';return;}
    var s=Math.max(1,ast.page-2),e=Math.min(ast.totalPages,s+4),h='';s=Math.max(1,e-4);
    h='<span class="card-ops-count" style="margin-right:8px;">Trang '+ast.page+'/'+ast.totalPages+'</span>';
    h+='<button type="button" class="btn-secondary-card-ops" data-apg="'+(ast.page-1)+'"'+(ast.page<=1?' disabled':'')+'>‹ Trước</button>';
    for(var x=s;x<=e;x++)h+='<button type="button" class="btn-secondary-card-ops" data-apg="'+x+'"'+(x===ast.page?' disabled aria-current="page"':'')+'>'+x+'</button>';
    h+='<button type="button" class="btn-secondary-card-ops" data-apg="'+(ast.page+1)+'"'+(ast.page>=ast.totalPages?' disabled':'')+'>Sau ›</button>';
    bar.innerHTML=h;
    bar.querySelectorAll('[data-apg]').forEach(function(b){b.addEventListener('click',function(){var p=parseInt(b.dataset.apg,10);if(p>=1&&p<=ast.totalPages){ast.page=p;loadAuditLogs();}});});
  }
  function renderAuditLogs(){
    var tb=document.getElementById('audit-tbody'),mw=document.getElementById('audit-cards-mobile'),cnt=document.getElementById('audit-count');
    if(cnt)cnt.textContent=ast.total+' mục nhật ký';
    if(!ast.logs.length){
      if(tb)tb.innerHTML='<tr><td colspan="4" class="card-ops-empty">Chưa có nhật ký hoạt động nào. Các thao tác quản trị sẽ xuất hiện tại đây.</td></tr>';
      if(mw)mw.innerHTML='<div class="card-ops-case-card card-ops-empty">Chưa có nhật ký hoạt động nào.</div>';
      renderAuditPagination();return;
    }
    tb.innerHTML=ast.logs.map(function(l){
      return'<tr class="table-row"><td class="table-cell card-ops-mono">'+esc(fmtDate(l.created_at))+'</td>'
        +'<td class="table-cell">'+esc(l.actor_username||l.actor_id||'—')+'</td>'
        +'<td class="table-cell">'+esc(auditActionLabel(l.action))+'</td>'
        +'<td class="table-cell">'+esc(l.detail||'—')+'</td></tr>';
    }).join('');
    mw.innerHTML=ast.logs.map(function(l){
      return'<article class="card-ops-case-card"><div class="card-ops-case-card__header"><span class="card-ops-case-card__id">'+esc(auditActionLabel(l.action))+'</span><span class="card-ops-mono">'+esc(fmtDate(l.created_at))+'</span></div>'
        +'<div class="card-ops-case-card__body">'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Quản trị viên</span><span class="card-ops-case-card__value">'+esc(l.actor_username||l.actor_id||'—')+'</span></div>'
        +'<div class="card-ops-case-card__row"><span class="card-ops-case-card__label">Chi tiết</span><span class="card-ops-case-card__value">'+esc(l.detail||'—')+'</span></div></div></article>';
    }).join('');
    renderAuditPagination();
  }
  function loadAuditLogs(){
    var tb=document.getElementById('audit-tbody');
    if(tb)tb.innerHTML='<tr><td colspan="4" class="card-ops-empty">Đang tải nhật ký...</td></tr>';
    var params={page:ast.page,limit:ast.perPage};
    if(ast.action!=='ALL')params.action=ast.action;
    var q=document.getElementById('audit-search-box').value.trim();if(q)params.search=q;
    return api.admin.getAuditLogs(params).then(function(resp){
      var payload=unwrap(resp)||{},pag=payload.pagination||{};
      ast.logs=Array.isArray(payload.logs)?payload.logs:pickArr(payload);
      ast.total=Number(pag.total!=null?pag.total:ast.logs.length)||ast.logs.length;
      ast.totalPages=Math.max(1,Number(pag.totalPages)||Math.ceil(ast.total/ast.perPage));
      ast.page=Number(pag.page||ast.page)||ast.page;
      renderAuditLogs();
    }).catch(function(err){console.info('Admin audit logs unavailable:',err);if(tb)tb.innerHTML='<tr><td colspan="4" class="card-ops-empty">Chưa tải được nhật ký. Hãy kiểm tra kết nối rồi mở lại tab.</td></tr>';renderAuditPagination();});
  }
  function loadAuditTab(){
    renderAuditPills();
    var search=document.getElementById('audit-search-box');
    if(!search.dataset.bound){
      search.dataset.bound='1';
      search.addEventListener('input',function(){clearTimeout(ast.timer);ast.timer=setTimeout(function(){ast.page=1;loadAuditLogs();},350);});
    }
    loadAuditLogs();
  }

  /* ---------- User detail drawer + CSV export ---------- */
  var userDrawerTrigger=null;
  function closeUserDrawer(){var d=document.getElementById('user-drawer');if(!d)return;d.classList.remove('open');d.classList.add('hidden');document.body.style.overflow='';if(userDrawerTrigger&&userDrawerTrigger.focus)userDrawerTrigger.focus();}
  function openUserDetail(id,trigger){
    userDrawerTrigger=trigger||null;
    var d=document.getElementById('user-drawer');if(!d)return;
    document.getElementById('user-drawer-title').textContent='Đang tải...';
    document.getElementById('user-drawer-body').innerHTML='<p class="card-ops-empty">Đang tải chi tiết người dùng...</p>';
    d.classList.remove('hidden');requestAnimationFrame(function(){d.classList.add('open');var c=document.getElementById('user-drawer-container');if(c)c.focus();});
    document.body.style.overflow='hidden';
    api.admin.getUser(id).then(function(resp){
      var data=unwrap(resp)||{};var u=data.user||{};var accounts=data.accounts||[];var sessions=data.sessions||[];var sum=data.summary||{};
      document.getElementById('user-drawer-title').textContent=(u.full_name||u.username||'Người dùng')+' (@'+(u.username||'')+')';
      var info='<div class="card-ops-summary-grid">'
        +'<div><span>Tên đăng nhập:</span><strong class="card-ops-mono">'+esc(u.username||'—')+'</strong></div>'
        +'<div><span>Quyền:</span><strong>'+esc((ROLE_META[u.role]||{}).label||u.role||'—')+'</strong></div>'
        +'<div><span>Trạng thái:</span><strong>'+esc(STATUS_LABEL[u.status]||u.status||'—')+'</strong></div>'
        +'<div><span>Email:</span><strong>'+esc(u.email||'—')+'</strong></div>'
        +'<div><span>Số điện thoại:</span><strong class="card-ops-mono">'+esc(u.phone||'—')+'</strong></div>'
        +'<div><span>Ngày tạo:</span><strong>'+esc(fmtDate(u.created_at))+'</strong></div>'
        +'<div><span>Đăng nhập cuối:</span><strong>'+esc(u.last_login_at?fmtDate(u.last_login_at):'Chưa đăng nhập')+'</strong></div>'
        +'<div><span>Sai mật khẩu:</span><strong>'+esc(u.failed_login_attempts!=null?u.failed_login_attempts:0)+' lần'+(u.locked_until?' · khóa đến '+fmtDate(u.locked_until):'')+'</strong></div>'
        +'</div>';
      var accHtml='<h4 class="card-ops-logs-title">Tài khoản ngân hàng ('+accounts.length+' · Tổng số dư '+fmtMoney(sum.totalBalance||0)+')</h4>'
        +(accounts.length?accounts.map(function(a){return'<div class="card-ops-log-item"><div class="card-ops-log-item__meta card-ops-mono"><span>'+esc(a.account_number||'')+'</span><span>'+esc(a.typeLabel||a.account_type||'')+'</span></div><p class="card-ops-log-item__text">Số dư '+fmtMoney(a.balance)+' · Khả dụng '+fmtMoney(a.available_balance)+' · '+esc(a.statusLabel||a.status||'')+' · Mở '+esc(fmtDate(a.opened_at))+'</p></div>';}).join(''):'<p class="card-ops-empty">Người dùng chưa có tài khoản ngân hàng.</p>');
      var sesHtml='<h4 class="card-ops-logs-title">Phiên đăng nhập đang hoạt động ('+(sum.activeSessions!=null?sum.activeSessions:sessions.length)+')</h4>'
        +(sessions.length?sessions.map(function(s){return'<div class="card-ops-log-item"><div class="card-ops-log-item__meta card-ops-mono"><span>'+esc(s.ip_address||'—')+'</span><span>'+esc(fmtDate(s.created_at))+'</span></div><p class="card-ops-log-item__text">'+esc(s.user_agent||'Thiết bị không xác định')+' · Hết hạn '+esc(fmtDate(s.expires_at))+'</p></div>';}).join(''):'<p class="card-ops-empty">Không có phiên đăng nhập đang hoạt động.</p>');
      document.getElementById('user-drawer-body').innerHTML=info+'<div>'+accHtml+'</div><div>'+sesHtml+'</div>';
    }).catch(function(err){console.info('Admin user detail unavailable:',err);document.getElementById('user-drawer-title').textContent='Chi tiết người dùng';document.getElementById('user-drawer-body').innerHTML='<p class="card-ops-empty">Chưa tải được chi tiết. Hãy kiểm tra kết nối rồi thử lại.</p>';});
  }
  ['closeUserDrawerBtn','closeUserDrawerXBtn'].forEach(function(id){var b=document.getElementById(id);if(b)b.addEventListener('click',closeUserDrawer);});
  var ud=document.getElementById('user-drawer');
  if(ud)ud.addEventListener('click',function(e){if(e.target===this)closeUserDrawer();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){var d=document.getElementById('user-drawer');if(d&&!d.classList.contains('hidden'))closeUserDrawer();}});
  function csvCell(v){v=v==null?'':String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
  function exportUsersCsv(){
    var params={page:1,limit:100};
    if(ust.role!=='ALL')params.role=ust.role;
    var q=document.getElementById('user-search-box').value.trim();if(q)params.search=q;
    api.admin.getUsers(params).then(function(resp){
      var payload=unwrap(resp)||{};var rows=Array.isArray(payload.users)?payload.users:pickArr(payload);
      var head=['Tên đăng nhập','Họ tên','Email','Số điện thoại','Quyền','Trạng thái','Số tài khoản','Đăng nhập cuối','Ngày tạo'];
      function roleLabel(r){var m=ROLE_META[r];return m?m.label:r;}
      var lines=[head.join(',')].concat(rows.map(function(u){return[u.username,u.full_name,u.email,u.phone,roleLabel(u.role),STATUS_LABEL[u.status]||u.status,u.account_count,u.last_login_at?fmtDate(u.last_login_at):'',u.created_at?fmtDate(u.created_at):''].map(csvCell).join(',');}));
      var blob=new Blob(['\uFEFF'+lines.join('\n')],{type:'text/csv;charset=utf-8'});
      var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='nguoi-dung-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();
      setStatus('Đã xuất '+rows.length+' người dùng ra file CSV.');
    }).catch(function(err){console.info('Admin export users unavailable:',err);setStatus('Chưa xuất được CSV. Hãy kiểm tra kết nối rồi thử lại.');});
  }
  var exBtn=document.getElementById('exportUsersBtn');
  if(exBtn)exBtn.addEventListener('click',exportUsersCsv);
  var usb=document.getElementById('user-search-box');
  if(usb)usb.addEventListener('input',function(){clearTimeout(ust.timer);ust.timer=setTimeout(function(){ust.page=1;loadUsers();},350);});


  /* ---------- Boot: overview prefetch (stats + counts, fail-soft) ---------- */
  document.getElementById('logoutBtn').addEventListener('click',function(){api.logout().finally(function(){window.location.href='../auth/login.html';});});
  renderOverview();
  loadAdminStats();
  // Prefetch summaries so tab badges/overview are meaningful on first open.
  loadStats();
  api.cardOps.getCases({page:1,limit:1}).then(function(r){var p=unwrap(r),pag=(p&&p.pagination)||p||{};summary.cardTotal=Number(pag.total!=null?pag.total:p.total)||summary.cardTotal;renderOverview();}).catch(function(){});
  if(api.loans&&api.loans.getPendingLoans)api.loans.getPendingLoans({page:1,limit:1}).then(function(r){var p=unwrap(r),pag=(p&&p.pagination)||{};summary.loansTotal=pag.total!=null?Number(pag.total):null;renderOverview();}).catch(function(){});
  if(api.supportInbox)api.supportInbox().then(function(r){summary.supportPending=((r&&r.items)||[]).filter(function(i){return !i.reply;}).length;renderOverview();}).catch(function(){});
})();
