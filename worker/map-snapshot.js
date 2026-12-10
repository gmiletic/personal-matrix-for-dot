const pngSignature=Uint8Array.of(137,80,78,71,13,10,26,10);
const pngCrcTable=Uint32Array.from({length:256},(_,i)=>{
 for(let b=0;b<8;b++)i=i&1?(i>>>1)^0xedb88320:i>>>1;
 return i>>>0;
});
function pngChunk(type,data){
 const chunk=new Uint8Array(data.length+12), view=new DataView(chunk.buffer);
 view.setUint32(0,data.length);chunk.set(new TextEncoder().encode(type),4);chunk.set(data,8);
 let crc=0xffffffff;
 for(let i=4;i<data.length+8;i++)crc=pngCrcTable[(crc^chunk[i])&255]^(crc>>>8);
 view.setUint32(data.length+8,(crc^0xffffffff)>>>0);
 return chunk;
}
const digitGlyphs=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001010010010','111101111101111','111101111001111'];
async function makeMapImage(map,points){
 const packet=Uint8Array.from(atob(MAP_SNAPSHOTS[map]),c=>c.charCodeAt(0));
 const info=new DataView(packet.buffer),w=info.getUint16(0),h=info.getUint16(2);
 if(w<1||w>1024||h<1||h>1024)throw Error('Invalid map snapshot.');
 const pixels=new Uint8Array(await new Response(new Blob([packet.subarray(4)]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
 if(pixels.length!==w*h*3)throw Error('Invalid snapshot length.');
 const pixel=(x,y,r,g,b)=>{
   if(x<0||y<0||x>=w||y>=h)return;
   const i=(y*w+x)*3;pixels[i]=r;pixels[i+1]=g;pixels[i+2]=b;
 };
 for(const point of points){
   const x=Math.round(point.x*(w-1)),y=Math.round(point.y*(h-1)),num=String(point.marker);
   const cx=Math.max(15,Math.min(w-16,x)),cy=Math.max(15,Math.min(h-16,y));
   for(let dy=-14;dy<=14;dy++)for(let dx=-14;dx<=14;dx++){
     const rr=dx*dx+dy*dy;
     if(rr<=196)pixel(cx+dx,cy+dy,...(rr>121?[248,253,216]:[237,165,57]));
   }
   for(let digit=0;digit<num.length;digit++){
     const g=digitGlyphs[Number(num[digit])],start=cx-(num.length*8-2)/2+digit*8;
     for(let i=0;i<15;i++)if(g[i]==='1')for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)pixel(start+(i%3)*2+dx,cy-5+Math.floor(i/3)*2+dy,13,21,19);
   }
   if(cx!==x||cy!==y)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)pixel(x+dx,y+dy,255,255,205);
 }
 const row=w*3,filtered=new Uint8Array(h*(row+1));
 for(let y=0;y<h;y++){
   const from=y*row,to=y*(row+1);filtered[to]=1;
   for(let x=0;x<row;x++)filtered[to+x+1]=pixels[from+x]-(x>=3?pixels[from+x-3]:0);
 }
 const idat=new Uint8Array(await new Response(new Blob([filtered]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
 const ihdr=new Uint8Array(13),head=new DataView(ihdr.buffer);
 head.setUint32(0,w);head.setUint32(4,h);ihdr[8]=8;ihdr[9]=2;
 const chunks=[pngSignature,pngChunk('IHDR',ihdr),pngChunk('IDAT',idat),pngChunk('IEND',new Uint8Array())];
 const size=chunks.reduce((n,c)=>n+c.length,0),out=new Uint8Array(size);
 let offset=0;for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}
 let binary='';for(let i=0;i<size;i+=8192)binary+=String.fromCharCode(...out.subarray(i,i+8192));
 return {type:'image',mimeType:'image/png',data:btoa(binary)};
}
