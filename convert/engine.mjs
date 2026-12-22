import decoder from './runtime/mozjpeg_dec.mjs';
import {loadPyodide} from './runtime/pyodide.mjs';

async function read(path) {
  const response = await fetch(new URL(path, import.meta.url), {cache:'no-cache'});
  if (!response.ok) throw Error('加载失败：' + path + ' (' + response.status + ')');
  return new Uint8Array(await response.arrayBuffer());
}

async function littleCMS(binary) {
  // No access to files or system resources. Only the in-memory ICC API is used.
  const mod = await WebAssembly.compile(binary);
  const wasi = Object.fromEntries(WebAssembly.Module.imports(mod).map(i => [i.name, () => 8]));
  wasi.proc_exit = () => { throw Error('ICC 引擎停止，请检查配置'); };
  wasi.clock_time_get = (id, precision, ptr) => {
    new DataView(c.memory.buffer).setBigUint64(ptr, BigInt(Date.now()) * 1000000n, true);
    return 0;
  };
  const {exports:c} = await WebAssembly.instantiate(mod, {wasi_snapshot_preview1:wasi});
  c._initialize();
  function withBuffers(n, m, fn) {
    const a = c.alloc(n), b = c.alloc(m);
    try {
      if (!a || !b) throw Error('ICC 引擎内存不足');
      return fn(a,b);
    } finally { c.drop(a); c.drop(b); }
  }
  return {
    configure(rgb, ink, intent) {
      withBuffers(rgb.length, ink.length, (a,b) => {
        const mem = new Uint8Array(c.memory.buffer);
        mem.set(rgb,a); mem.set(ink,b);
        if (!c.configure(a,rgb.length,b,ink.length,intent))
          throw Error('无法建立 ICC 转换，请检查源 RGB 和目标 CMYK 配置。');
      });
    },
    transform(bytes, reverse) {
      const view = bytes.getBuffer('u8');
      try {
        const stride = reverse ? 4 : 3, dest = 7 - stride;
        const count = view.data.length / stride, step = Math.min(262144,count);
        const result = new Uint8Array(count * dest);
        return withBuffers(step * stride, step * dest, (a,b) => {
          for (let i=0; i<count; i+=step) {
            const n = Math.min(count-i,step);
            new Uint8Array(c.memory.buffer,a,n*stride).set(view.data.subarray(i*stride,(i+n)*stride));
            c.run(a,b,n,+reverse);
            result.set(new Uint8Array(c.memory.buffer,b,n*dest),i*dest);
          }
          return result;
        });
      } finally { view.release(); }
    }
  };
}

export async function start(get=read) {
  const modules=['convert_rgb_to_cmyk.py','source_rgb_profiles.py','icc_profiles.py'];
  const [py, cms, sources, adapter, jpeg] = await Promise.all([
    loadPyodide(typeof location === 'undefined' ? {} : {indexURL:new URL('./runtime/',import.meta.url).href})
      .then(async p => {await p.loadPackage('pillow'); return p;}),
    get('color.wasm').then(littleCMS),
    Promise.all(modules.map(file => get('../src/'+file))), get('adapter.py'),
    get('runtime/mozjpeg_dec.wasm').then(wasmBinary => decoder({wasmBinary}))
  ]);
  py.FS.mkdir('/app');
  modules.forEach((file,i) => py.FS.writeFile('/app/'+file,sources[i]));
  py.globals.set('separate',cms.transform);
  py.globals.set('decode_jpeg', () => {
    const pixels = jpeg.decode(py.FS.readFile('/input'),false);
    if (!pixels) throw Error('JPEG 解码失败');
    return pixels.data;
  });
  py.runPython(new TextDecoder().decode(adapter));
  const convert = py.globals.get('convert');
  return {
    settings() { return JSON.parse(py.runPython('shared_settings()')); },
    configure(rgb,ink,intent) {
      cms.configure(rgb,ink,intent);
      py.FS.writeFile('/target.icc',ink);
    },
    append(name,bytes) {
      py.globals.set('entry',name);
      py.FS.writeFile('/item',bytes);
      try {
        py.runPython("import zipfile\nwith zipfile.ZipFile('/batch.zip','a') as z: z.write('/item',entry)");
      } finally { py.FS.unlink('/item'); }
    },
    archive() { return py.FS.readFile('/batch.zip'); },
    process(bytes,fmt,scale,dither) {
      try {
        py.FS.writeFile('/input',bytes);
        const meta = convert(fmt,scale,dither);
        try {
          return {info:meta.toJs(), data:py.FS.readFile('/result'), preview:py.FS.readFile('/preview')};
        } finally {meta.destroy();}
      } finally {
        for (const f of ['/input','/result','/preview']) if (py.FS.analyzePath(f).exists) py.FS.unlink(f);
      }
    }
  };
}
