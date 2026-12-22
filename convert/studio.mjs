const $=id=>document.getElementById(id);
let warm=null, worker=null, ready=false, files=[], urls=[];
function element(tag,text='',cls='') {
  const el=document.createElement(tag);
  el.textContent=text;
  el.className=cls;
  return el;
}
function status(msg,warn=false) {
  $('status').textContent=msg;
  $('status').classList.toggle('warn',warn);
}
function release() {
  urls.forEach(url=>URL.revokeObjectURL(url));
  urls=[];
  $('results').hidden=true;
  $('actions').replaceChildren();
  $('list').replaceChildren();
}
function objectURL(data,type) {
  const url=URL.createObjectURL(new Blob([data],{type}));
  urls.push(url);
  return url;
}
function link(text,name,data,type) {
  const a=element('a',text);
  a.download=name;
  a.href=objectURL(data,type);
  return a;
}
function draw() {
  $('queue').replaceChildren();
  files.forEach((file,i)=>{
    const row=element('div','','item'), del=element('button','移除');
    del.onclick=()=>{files.splice(i,1);draw();};
    del.disabled=!!worker;
    row.append(element('span',file.name+' · '+(file.size/1048576).toFixed(2)+' MiB'),del);
    $('queue').append(row);
  });
  $('files').disabled=!!worker;
  $('clear').disabled=!!worker || !files.length;
  $('controls').disabled=!!worker || !ready;
  $('run').disabled=!ready || !files.length;
  $('run').textContent=worker?'停止转换':files.length?'转换 '+files.length+' 张 →':'开始转换 →';
  if (!worker && ready) status(files.length?'已选择 '+files.length+' 张原稿':'请选择要转换的图片');
}
function add(selected) {
  if (worker) return;
  const valid=[...selected].filter(f=>/\.(png|jpe?g|webp|tiff?)$/i.test(f.name));
  const limited=valid.length+files.length>20;
  files=files.concat(valid).slice(0,20);
  draw();
  if (limited || valid.length!==selected.length) status('仅添加支持的图片，每批最多 20 张。',true);
}
$('files').onchange=e=>{add(e.target.files);e.target.value='';};
$('clear').onclick=()=>{files=[];release();draw();};
for (const name of ['dragover','drop']) window.addEventListener(name,e=>{
  if (e.dataTransfer.types.includes('Files')) e.preventDefault();
});
$('drop').ondragover=()=>{$('drop').classList.add('over');};
$('drop').ondragleave=()=>{$('drop').classList.remove('over');};
$('drop').ondrop=e=>{
  e.preventDefault();
  $('drop').classList.remove('over');
  add(e.dataTransfer.files);
};
function stop(message,warn=false) {
  worker?.terminate();
  worker=null;
  draw();
  status(message,warn);
}
function profile(key) {
  return $(key).value || $(key+'File').files[0];
}
function csv(rows) {
  const escape=s=>{
    const text=String(s);
    return '"'+(/^[\s]*[=+\-@]/.test(text)?"'":'')+text.replaceAll('"','""')+'"';
  };
  return '\uFEFF'+rows.map(row=>row.map(escape).join(',')).join('\r\n');
}
$('run').onclick=()=>{
  if (worker) return stop('已停止。已完成的文件仍可下载。');
  const job={files,source:profile('source'),target:profile('target'),fmt:$('fmt').value,
    intent:+$('intent').value,scale:+$('scale').value,dither:$('dither').checked};
  if (!job.source || !job.target) return status('请先选择本地 ICC 配置文件。',true);
  const source=job.source.name||job.source, target=job.target.name||job.target;
  const settings=[source,target,$('intent').selectedOptions[0].text,job.scale+'×',job.dither?'抖动开':'抖动关'];
  const rows=[['原稿','原始模式','输出文件','高饱和风险','错误','源配置','目标配置','渲染意图','尺寸','抖动']];
  let ok=0;
  try { worker=warm || createWorker(); warm=null; }
  catch { return stop('无法启动转换，请用新版浏览器打开 HTTPS 在线版。',true); }
  release();
  draw();
  $('settings').textContent=settings.join(' · ');
  status('加载本地转换引擎和 ICC 配置，首次使用可能需要一点时间…');
  worker.onerror=()=>stop('转换引擎加载失败，请刷新重试，或换用新版 Chrome / Edge。',true);
  worker.onmessage=({data:m})=>{
    if (m.fatal) return stop(m.fatal,true);
    if (m.status) return status(m.status);
    if (m.archive) {
      $('actions').prepend(link('下载全部 ZIP','CMYK-Studio.zip',m.archive,'application/zip'));
      return;
    }
    if (m.done) {
      $('actions').append(link('下载 CSV 报告','convert_report.csv',csv(rows),'text/csv;charset=utf-8'));
      if (ok>1 && $('actions').children.length===1)
        $('actions').append(element('span','本批未打包，请逐张下载。','hint'));
      stop('已完成 '+ok+' / '+files.length+' 张，结果见下方。',ok!==files.length);
      $('results').scrollIntoView({behavior:'smooth',block:'start'});
      return;
    }
    const file=files[m.i], card=element('article'), row=element('div','','item');
    row.append(element('strong',file.name));
    card.append(row);
    if (m.error) {
      card.append(element('p',m.error,'warn'));
      rows.push([file.name,'','','',m.error,...settings]);
    } else {
      ok++;
      const [w,h,risk,mode]=m.info;
      const mime={jpg:'image/jpeg',tiff:'image/tiff',png:'image/png'}[job.fmt];
      row.append(element('span',w+' × '+h),link('下载 '+job.fmt.toUpperCase(),m.name,m.data,mime));
      const img=element('img');
      img.alt='左侧原稿，右侧 CMYK 模拟预览';
      img.src=objectURL(m.preview,'image/jpeg');
      if (risk) card.append(element('p','含高饱和色，请重点核对印刷效果。','warn'));
      card.append(img);
      rows.push([file.name,mode,m.name,risk?'需要人工检查':'否','',...settings]);
    }
    $('list').append(card);
    $('results').hidden=false;
  };
  worker.postMessage(job);
};
function createWorker() {
  return new Worker('./worker.mjs?sync=1',{type:'module'});
}

function loadSettings() {
  return new Promise((resolve,reject)=>{
    warm=createWorker();
    warm.onerror=()=>reject(Error('转换引擎加载失败，请联网刷新页面。'));
    warm.onmessage=({data})=>{
      if (data.fatal) return reject(Error(data.fatal));
      resolve(data.presets);
    };
    warm.postMessage({init:true});
  });
}

try {
  const presets=await loadSettings();
  for (const key of ['source','target']) {
    for (const [file,label] of presets[key]) $(key).add(new Option(label,file));
    $(key).add(new Option('本地文件 · ICC / ICM',''));
    $(key).onchange=()=>{$(key+'File').hidden=!!$(key).value;};
  }
  for (const key of ['source','target','intent','fmt']) {
    $(key).value=String(presets.defaults[key]);
    if (!$(key).value) throw Error('网页版暂不支持当前默认设置：'+key);
  }
  $('dither').checked=presets.defaults.dither;
  ready=true;
  draw();
} catch (err) {
  warm?.terminate();
  warm=null;
  status('无法读取工具设置：'+err.message,true);
}
