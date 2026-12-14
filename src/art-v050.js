/** Artwork only. No match, storage or network state is changed. */
export const ART_ROOT = './assets/rummi-v050';
export const tileArt = tile => tile.joker
  ? ART_ROOT + '/tiles/' + (tile.id === 'joker-a' ? 'joker-a' : 'joker-b') + '.webp'
  : ART_ROOT + '/tiles/' + tile.color + '-' + String(tile.number).padStart(2,'0') + '.webp';
const fixed = ['start-game','create-room','join-room','host-start','copy-invite','room-leave','room-reconnect','online-ai-takeover','result-show','sort-number','sort-color','stage-tiles','return-hand','create-meld','append-meld','reset-draft','draw-tile','confirm-turn','resume-previous','resume-new','result-close'];
const pending = new WeakMap();
function removeArt(button,label) {
  pending.delete(button);
  button.classList.remove('art-button');
  delete button.dataset.artKey;
  button.textContent = label;
  button.setAttribute('aria-label',label);
}
export function paintButton(button,key) {
  if (!button) return;
  const old = button.querySelector(':scope > .art-button-image');
  const label = button.textContent.trim() || button.getAttribute('aria-label') || '';
  if (!key) { if(old || button.dataset.artKey || pending.has(button)) removeArt(button,label); return; }
  if(old && button.dataset.artKey===key) return;
  if(pending.get(button)?.key===key && pending.get(button)?.label===label) return;
  const token = {key,label};
  pending.set(button,token);
  const image = new Image();
  image.className = 'art-button-image';
  image.alt = '';
  image.decoding = 'async';
  image.onload = () => {
    if(pending.get(button)!==token) return;
    pending.delete(button);
    if(!button.isConnected || (button.textContent.trim() || button.getAttribute('aria-label') || '')!==label) return;
    button.setAttribute('aria-label',label);
    button.title = label;
    button.dataset.artKey = key;
    button.replaceChildren(image);
    button.classList.add('art-button');
  };
  image.onerror=()=>{if(pending.get(button)===token){pending.delete(button);if(!old)removeArt(button,label);}};
  image.src=ART_ROOT+'/buttons/'+key+'.webp';
}
export function renderArtControls() {
  const byId=id=>document.getElementById(id);
  fixed.forEach(id=>paintButton(byId(id),id));
  paintButton(byId('online-copy-invite'),'copy-invite');
  paintButton(byId('online-reconnect'),'room-reconnect');
  for(const id of ['banner-rematch','result-rematch']) {
    const b=byId(id);const label=b.textContent.trim()||b.getAttribute('aria-label')||'';
    paintButton(b,label.includes('等待')?null:'rematch');
  }
  for(const id of ['new-game','result-new-game']) {
    const b=byId(id);const label=b.textContent.trim()||b.getAttribute('aria-label')||'';
    paintButton(b,label.includes('離開房間')?'room-leave':id);
  }
}
export function renderTileArt(button,tile) {
  const image=document.createElement('img');
  image.className='tile-art-image';image.alt='';image.draggable=false;image.decoding='async';
  image.onerror=()=>{
    button.classList.remove('art-tile');
    const fallback=document.createElement('span');
    fallback.className=tile.joker?'tile-joker-label':'tile-number';
    fallback.textContent=tile.joker?'JOKER':String(tile.number);
    image.replaceWith(fallback);
  };
  button.classList.add('art-tile');
  image.src=tileArt(tile);button.append(image);
}
export function avatarArt(seat,isAi) {
  return ART_ROOT+'/avatars/'+(isAi?['think','wink','cheer','surprise'][seat%4]:'smile')+'.webp';
}
