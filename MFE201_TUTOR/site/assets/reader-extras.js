(function () {
  'use strict';
  var article=document.querySelector('article[data-study]');
  if(!article)return;
  var context=JSON.parse(document.getElementById('study-context').textContent);
  var published=JSON.parse(document.getElementById('discussion-data').textContent);
  function el(tag,text,cls){var n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
  function btn(text,fn,cls){var n=el('button',text,cls);n.type='button';n.addEventListener('click',fn);return n;}
  function emit(name,detail){document.dispatchEvent(new CustomEvent(name,{detail:detail}));}

  // Native dialogs keep focus within the overlay; the document never navigates to a citation.
  var viewer=el('dialog',undefined,'source-viewer');viewer.setAttribute('aria-labelledby','source-viewer-title');
  var header=el('header'),heading=el('h2','原页','source-viewer-title');heading.id='source-viewer-title';
  var controls=el('div',undefined,'viewer-controls'),status=el('span','100%','zoom-status');status.setAttribute('aria-live','polite');
  var stage=el('div',undefined,'image-stage');stage.tabIndex=0;stage.setAttribute('aria-label','原页图片：滚轮缩放，按住鼠标拖动；方向键平移，0 适应窗口');
  var photo=el('img');photo.draggable=false;stage.append(photo);
  var help=el('p','滚轮缩放 · 按住拖动 · 0 复位 · 点击窗外或 Esc 返回原文','viewer-help');
  var angle=0,zoom=1,panX=0,panY=0,baseW=1,baseH=1,opener=null,drag=null,readingPosition=null;
  function clamp(){var rotated=angle%180!==0,w=rotated?baseH:baseW,h=rotated?baseW:baseH;panX=Math.max(-Math.max(0,(w*zoom-stage.clientWidth)/2),Math.min(Math.max(0,(w*zoom-stage.clientWidth)/2),panX));panY=Math.max(-Math.max(0,(h*zoom-stage.clientHeight)/2),Math.min(Math.max(0,(h*zoom-stage.clientHeight)/2),panY));}
  function transform(){clamp();photo.style.width=baseW+'px';photo.style.height=baseH+'px';photo.style.transform='translate(-50%,-50%) translate('+panX+'px,'+panY+'px) scale('+zoom+') rotate('+angle+'deg)';status.textContent=Math.round(zoom*100)+'%';stage.dataset.zoom=zoom.toFixed(3);stage.dataset.panX=panX.toFixed(2);stage.dataset.panY=panY.toFixed(2);}
  function fit(){if(!photo.naturalWidth)return;var swapped=angle%180!==0;var ratio=Math.min((stage.clientWidth-24)/(swapped?photo.naturalHeight:photo.naturalWidth),(stage.clientHeight-24)/(swapped?photo.naturalWidth:photo.naturalHeight));baseW=photo.naturalWidth*ratio;baseH=photo.naturalHeight*ratio;zoom=1;panX=panY=0;transform();}
  function scale(factor,x,y){var next=Math.min(8,Math.max(1,zoom*factor)),r=next/zoom;panX=x-(x-panX)*r;panY=y-(y-panY)*r;zoom=next;transform();}
  function closeViewer(){viewer.close();}
  controls.append(btn('−',function(){scale(1/1.25,0,0);},'zoom-out'),status,btn('+',function(){scale(1.25,0,0);},'zoom-in'),btn('旋转',function(){angle=(angle+90)%360;fit();}),btn('适应窗口',function(){angle=0;fit();}),btn('关闭',closeViewer,'viewer-close'));
  controls.querySelector('.zoom-in').setAttribute('aria-label','放大原页');controls.querySelector('.zoom-out').setAttribute('aria-label','缩小原页');
  header.append(heading,controls);viewer.append(header,stage,help);document.body.append(viewer);
  photo.addEventListener('load',function(){photo.hidden=false;fit();help.textContent='滚轮缩放 · 按住拖动 · 0 复位 · 点击窗外或 Esc 返回原文';});
  photo.addEventListener('error',function(){photo.hidden=true;help.textContent='图片未能载入。请关闭后重试，或使用文末的原 PDF 链接。';});
  function openImage(src,title,from){readingPosition={left:scrollX,top:scrollY,behavior:"instant"};opener=from;heading.textContent=title;photo.hidden=true;angle=0;zoom=1;panX=panY=0;status.textContent='载入中…';viewer.showModal();document.body.classList.add('reader-modal-open');photo.src=src;photo.alt=title;if(photo.complete&&photo.naturalWidth){photo.hidden=false;fit();}controls.querySelector('.viewer-close').focus({preventScroll:true});window.scrollTo(readingPosition);}
  viewer.addEventListener('close',function(){document.body.classList.remove('reader-modal-open');drag=null;if(opener&&opener.isConnected)opener.focus({preventScroll:true});if(readingPosition)window.scrollTo(readingPosition);});
  function outside(dialog,e){var r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;}
  var backdropDown=false;
  viewer.addEventListener('pointerdown',function(e){backdropDown=e.target===viewer&&outside(viewer,e);});
  viewer.addEventListener('click',function(e){if(backdropDown&&e.target===viewer&&outside(viewer,e))closeViewer();backdropDown=false;});
  stage.addEventListener('wheel',function(e){e.preventDefault();var r=stage.getBoundingClientRect();scale(Math.exp(-e.deltaY*.0015),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);},{passive:false});
  stage.addEventListener('pointerdown',function(e){if(e.button!==0)return;e.preventDefault();drag={id:e.pointerId,x:e.clientX,y:e.clientY,px:panX,py:panY};stage.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');stage.focus({preventScroll:true});});
  stage.addEventListener('pointermove',function(e){if(!drag||drag.id!==e.pointerId)return;panX=drag.px+e.clientX-drag.x;panY=drag.py+e.clientY-drag.y;transform();});
  function stopDrag(){drag=null;stage.classList.remove('is-dragging');}
  stage.addEventListener('pointerup',stopDrag);stage.addEventListener('pointercancel',stopDrag);stage.addEventListener('lostpointercapture',stopDrag);
  viewer.addEventListener('keydown',function(e){if(e.key==='+'||e.key==='='){e.preventDefault();scale(1.25,0,0);}else if(e.key==='-'){e.preventDefault();scale(1/1.25,0,0);}else if(e.key==='0'){e.preventDefault();fit();}else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();panX+=e.key==='ArrowLeft'?40:e.key==='ArrowRight'?-40:0;panY+=e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0;transform();}});
  window.addEventListener('resize',function(){if(viewer.open)fit();});
  document.addEventListener('click',function(e){
    var direct=e.target.closest('[data-source]');if(direct){e.preventDefault();e.stopImmediatePropagation();openImage(direct.dataset.source,direct.dataset.label,direct);return;}
    var cite=e.target.closest('a.cite'),link=e.target.closest('article figure a');
    if(cite){var source=document.getElementById(cite.hash.slice(1)),img=source&&source.querySelector('img');if(img){e.preventDefault();e.stopImmediatePropagation();openImage(img.src,source.querySelector('summary').textContent,cite);}}
    else if(link){var im=link.querySelector('img');if(im){e.preventDefault();e.stopImmediatePropagation();openImage(link.href,im.alt,link);}}
  },true);

  var rail=document.getElementById('talk-content');
  var railHead=el('div',undefined,'discussion-controls');
  var followReading=true, activeCard=null;
  var followButton=btn('跟随正文',function(){
    if(followReading) pauseFollow();
    else {followReading=true;activeCard=null;followButton.textContent='跟随正文';followButton.setAttribute('aria-pressed','true');requestLayout();}
  });
  followButton.setAttribute('aria-pressed','true');
  followButton.title='暂停或恢复自动跟随';
  function pauseFollow(){
    followReading=false;
    followButton.textContent='回到当前段';
    followButton.setAttribute('aria-pressed','false');
  }
  rail.tabIndex=0;
  railHead.append(followButton);
  rail.addEventListener('wheel',pauseFollow,{passive:true});
  rail.addEventListener('touchmove',pauseFollow,{passive:true});
  rail.addEventListener('pointerdown',function(e){if(!railHead.contains(e.target))pauseFollow();});
  rail.addEventListener('keydown',function(e){if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp',' '].includes(e.key)&&e.target.tagName!=='BUTTON')pauseFollow();});
  var exportButton=document.getElementById('ask-export');
  exportButton.addEventListener('click',exportJob);
  if(!context.blocks)exportButton.disabled=true;
  if(context.page&&context.page.endsWith('/recap')){
    var handoff=btn('带着本章去做口头复述',function(){
      var job={schema:'mfe201.teachback-job/1',prompt:context.teachback_prompt,context:context,learner_explanation:''};
      downloadJob(job,'MFE201-teachback-'+context.chapter+'.json');
    },'teachback-export');
    article.append(handoff,el('p','下载后交给你新开的 AI 对话，再用自己的话讲。这个按钮不会发送内容，也不会自动判定掌握。','widget-boundary'));
  }
  var empty=el('p','本页暂无对谈。','margin-empty');rail.append(railHead,empty);
  var cards=[],selected=null,layoutPending=false;
  function rebuild(){
    cards.forEach(function(c){c.node.remove();});cards=[];
    (published.topics||[]).forEach(function(topic){
      var block=article.querySelector('[data-block-id="'+topic.block_id+'"]');if(!block)return;
      var card=el('section',undefined,'margin-card margin-discussion');card.dataset.topicId=topic.id;
      card.append(el('small','示例对谈 · AI 编写 / 已核对'),el('h3',topic.title));
      
      topic.turns.forEach(function(t){var p=el('p',undefined,'discussion-full '+(t.speaker==='同学'?'student':'guide'));p.append(el('strong',t.speaker+'：'),document.createTextNode(t.text));card.append(p);});
      rail.append(card);cards.push({node:card,block:block});
    });
    empty.hidden=cards.length>0;requestLayout();
  }
  function requestLayout(){if(layoutPending)return;layoutPending=true;requestAnimationFrame(function(){layoutPending=false;layout();});}
  function layout(){
    
    var current=null, guide=innerHeight*.32;
    cards.sort(function(a,b){return a.block.getBoundingClientRect().top-b.block.getBoundingClientRect().top;});
    var order=Array.from(rail.querySelectorAll('.margin-card'));if(cards.some(function(c,i){return order[i]!==c.node;}))cards.forEach(function(c){rail.append(c.node);});
    cards.forEach(function(c){
      var rect=c.block.getBoundingClientRect();var visible=!c.hiddenAnchor&&!c.block.closest('details:not([open])')&&c.block.getClientRects().length>0;
      c.node.hidden=!visible;if(!visible)return;
      c.node.style.top='';
      if(rect.top<=guide && rect.bottom>guide && !current)current=c;
    });
    cards.forEach(function(c){c.node.classList.toggle('reading-current',c===current);});
    if(current&&current!==activeCard&&followReading&&rail.getClientRects().length){
      rail.scrollTop+=current.node.getBoundingClientRect().top-rail.getBoundingClientRect().top-railHead.offsetHeight-12;activeCard=current;
    }
  }
  document.addEventListener('mfe:talk-open',function(){activeCard=null;requestLayout();});
  document.addEventListener('mfe:selection',function(e){selected=e.detail;});
  window.addEventListener('resize',requestLayout);
  window.addEventListener('scroll',requestLayout,{passive:true});
  article.addEventListener('toggle',requestLayout,true);article.addEventListener('load',requestLayout,true);
  if(window.ResizeObserver)new ResizeObserver(requestLayout).observe(article);
  if(document.fonts)document.fonts.ready.then(requestLayout);

  function exportJob(){
    if(!context.blocks)return;
    var visible=context.blocks.filter(function(b){var n=article.querySelector('[data-block-id="'+b.id+'"]'),r=n&&n.getBoundingClientRect();return r&&r.height>0&&r.bottom>0&&r.top<innerHeight;}).map(function(b){return b.id;});
    var job={schema:'mfe201.discussion-job/1',prompt:context.discussion_prompt,context:context,selection:selected,visible_block_ids:visible,question:document.getElementById('note').value.trim()};
    downloadJob(job,'MFE201-discussion-'+context.page.replace('/','-')+'.json');
  }
  function downloadJob(job,name){var blob=new Blob([JSON.stringify(job,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(url);},1000);}
  rebuild();
}());
