// ===== Kinh doanh theo nhà máy (26/12/2026) =====
// Nhà máy của đơn bán/phụ lục: ô "Nhà máy sản xuất" trên phụ lục; nếu trống thì theo yêu cầu SX đã gửi (SX_YEU_CAU.SO_YC), rồi theo phiếu xuất bán của Kho.
// Không xác định được thì để trống, chỉ hiện ở "Cả hai nhà máy" (không tự gán).
var _kdYcK=null,_kdYc={},_kdPxK=null,_kdPx={},_kdLoc=false;
function kdNm(o){const j=plPJ(o).nm;if(j==='NM2')return 'Bawin';if(j==='NM1')return 'Bali';
 if(_kdYcK!==DB){_kdYcK=DB;_kdYc={};rows('SX_YEU_CAU').forEach(y=>{const k=String(y.SO_YC||'').trim().toUpperCase();if(k)(_kdYc[k]=_kdYc[k]||new Set()).add(nmOf(y.NHA_MAY))})}
 const a=_kdYc[String(o.pl||'').trim().toUpperCase()]||_kdYc[String(o.so).toUpperCase()];if(a&&a.size===1)return [...a][0];
 if(_kdPxK!==M){_kdPxK=M;_kdPx={};M.phieu.forEach(p=>{if(p.tt==='Huỷ'||p.lnv!=='XUAT_BAN'||!p.ct)return;const k=String(p.ct).toUpperCase();(_kdPx[k]=_kdPx[k]||new Set()).add(p.nm)})}
 const b=_kdPx[String(o.so).toUpperCase()];if(b&&b.size===1)return [...b][0];return ''}
{const g=banList;banList=function(){const L=g.apply(this,arguments);if(!_kdLoc||!nmChon())return L;return L.filter(o=>kdNm(o)===nmChon())}}
{const g=render;render=function(){_kdLoc=!!(DB&&M&&st.mod==='kd');let r;try{r=g.apply(this,arguments)}finally{_kdLoc=false}
 try{if(DB&&M&&st.mod==='kd'&&nmChon()&&$('view')&&!$('kdnm')){const n=banList().filter(o=>!kdNm(o)).length;if(n)$('view').insertAdjacentHTML('afterbegin',`<div id="kdnm" class="note" style="margin-bottom:10px">Đang xem Kinh doanh của nhà máy ${esc(nmChon())}. ${fmt(n)} đơn chưa ghi nhà máy (chưa gửi yêu cầu SX, chưa xuất kho) nên chỉ hiện ở "Cả hai nhà máy".</div>`)}}catch(e){console.error(e)}
 return r}}
