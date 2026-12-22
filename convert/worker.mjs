import {start} from './engine.mjs?sync=1';

async function profile(value,kind) {
  const limit=32*1024*1024;
  let bytes;
  if (typeof value==='string') {
    if (!/^[^/\\\x00-\x1f]+\.ic[cm]$/i.test(value)) throw Error('预设名称无效');
    const response=await fetch('../profiles/'+(kind==='RGB'?'source_rgb/':'')+'presets/'+encodeURIComponent(value),{cache:'no-cache'});
    if (!response.ok) throw Error('ICC 加载失败：'+value);
    bytes=new Uint8Array(await response.arrayBuffer());
  } else {
    if (!value || value.size>limit) throw Error('请选择不超过 32 MiB 的 '+kind+' 配置');
    bytes=new Uint8Array(await value.arrayBuffer());
  }
  if (bytes.length<128 || bytes.length>limit ||
      String.fromCharCode(...bytes.slice(16,20)).trim()!==kind ||
      String.fromCharCode(...bytes.slice(36,40))!=='acsp')
    throw Error('请检查 '+kind+' 配置的文件类型和色彩空间');
  return bytes;
}
let engine;
self.onmessage=async ({data:job})=>{
  try {
    engine ??= start();
    if (job.init) {
      postMessage({presets:(await engine).settings()});
      return;
    }
    const [app,source,target]=await Promise.all([engine,profile(job.source,'RGB'),profile(job.target,'CMYK')]);
    postMessage({status:'正在建立 ICC 转换…'});
    app.configure(source,target,job.intent);
    const names=new Set();
    let zip=job.files.length>1, total=0;
    for (const [i,file] of job.files.entries()) {
      postMessage({status:'正在转换 '+(i+1)+' / '+job.files.length+' · '+file.name});
      try {
        if(file.size>64*1024*1024) throw Error('文件超过 64 MiB，请使用桌面版');
        const {data,preview,info}=app.process(new Uint8Array(await file.arrayBuffer()),job.fmt,job.scale,job.dither);
        const base=file.name.replace(/\.[^.]+$/,'').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_')||'image';
        const ext={tiff:'_CMYK.tif',jpg:'_CMYK.jpg',png:'_RGB.png'}[job.fmt];
        let name=base+ext,n=1;
        while(names.has(name.toLowerCase())) name=base+'_'+(++n)+ext;
        names.add(name.toLowerCase());
        total+=data.length;
        if (total>128*1024*1024) zip=false;
        if (zip) {
          try { app.append(name,data); } catch { zip=false; }
        }
        postMessage({i,info,data,preview,name},[data.buffer,preview.buffer]);
      } catch (e) {
        const msg=String(e.message).split('\n').filter(Boolean).pop();
        postMessage({i,error:/cannot identify|truncated|DecompressionBomb/.test(msg)?'图片损坏、过大或格式不受支持':msg});
      }
    }
    if (zip && names.size>1) {
      try {
        const archive=app.archive();
        postMessage({archive},[archive.buffer]);
      } catch { /* Individual results remain available. */ }
    }
    postMessage({done:true});
  } catch (e) { postMessage({fatal:e.message || '加载失败，请刷新重试'}); }
};
