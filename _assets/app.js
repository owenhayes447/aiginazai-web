const $ = selector => document.querySelector(selector);
const formats = [
  ['MP4','Video','H.264 video with AAC audio is a practical choice for sharing across phones, computers and TVs.'],
  ['WebM','Video','Common on the web. VP9 or AV1 compression keeps clips compact, though older devices may need another player.'],
  ['MOV','Video','Often used for iPhone recordings and editing on Mac. ProRes footage can take up considerable disk space.'],
  ['MKV','Video','Useful for keeping multiple audio tracks and subtitles together. Many browsers need an external player.'],
  ['M4V','Video','An MP4 relative often found in Apple libraries. Only unprotected files can play freely across devices.'],
  ['AVI','Video','An older Windows container. Archive footage may require a desktop player with legacy codec support.'],
  ['OGV','Video','Ogg video often carries Theora footage. Check playback before sharing with mobile viewers.'],
  ['GIF','Animation','Silent loops with up to 256 colors per frame. Works well for simple diagrams and short reactions.'],
  ['WebP','Animation','Supports transparency and full color. Check that the receiving app preserves animation when you share.'],
  ['APNG','Animation','Lossless animated PNG for crisp edges and transparent artwork. Some editors show only the first frame.']
];
if ($('#search')) {
  const render = () => {
    const query = $('#search').value.trim().toLowerCase().replace(/^\./,'');
    const matches = formats.filter(row => row.join(' ').toLowerCase().includes(query));
    $('#count').textContent = matches.length ? matches.length+' of 10 formats' : 'No matches. Try video or animation.';
    $('#results').innerHTML = matches.map(([name,type,note]) =>
      '<div><h2>'+name+' · '+type+'</h2><p>'+note+'</p></div>').join('');
  };
  $('#search').oninput = render;
  render();
}
if ($('#tool')) {
  const input = $('.entry input'), message = $('#status');
  const sample = new URL('./_assets/sunset.mp4',location.href).href;
  let request;
  input.oninput = () => {
    request?.abort();
    message.textContent = '';
    $('#clear').hidden = !input.value;
  };
  const setLink = value => {
    input.value = value.trim();
    input.oninput();
    input.focus();
  };
  $('#clear').onclick = () => setLink('');
  $('.sample').onclick = () => setLink(sample);
  $('#paste').onclick = async () => {
    try { setLink(await navigator.clipboard.readText()); }
    catch { input.focus(); message.textContent = 'Paste manually with Ctrl + V, Command + V or a long press.'; }
  };
  $('#tool').onsubmit = async event => {
    event.preventDefault();
    input.oninput();
    let url;
    try {
      url = new URL(input.value.trim());
      if (!['https:','http:'].includes(url.protocol) || url.username || url.password) throw Error();
    } catch {
      message.textContent = 'Enter a direct video or animation link starting with https:// or http://.';
      input.focus();
      return;
    }
    const link = document.createElement('a');
    link.href = url.href;
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    link.textContent = 'Open source';
    request = new AbortController();
    const {signal} = request;
    message.textContent = 'Checking media…';
    try {
      const response = await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
      const mime = response.headers.get('content-type')?.split(';')[0] || '';
      const ext = url.pathname.split('.').pop().toLowerCase();
      const supported = formats.some(([name]) => name.toLowerCase() === ext);
      if (!response.ok || !(mime.startsWith('video/') || ['image/gif','image/webp','image/apng','image/png'].includes(mime) ||
          (supported && mime === 'application/octet-stream'))) {
        response.body?.cancel();
        message.replaceChildren('This address did not return a supported media file. ',link);
        return;
      }
      const blob = await response.blob();
      if (!blob.size || signal.aborted) throw Error();
      const file = URL.createObjectURL(blob);
      const save = document.createElement('a');
      save.href = file;
      save.download = supported ? url.pathname.split('/').pop() : 'aiginaz.'+({'video/quicktime':'mov','video/x-matroska':'mkv'}[mime] || mime.split('/')[1].replace(/[^a-z0-9]/gi,''));
      save.click();
      setTimeout(() => URL.revokeObjectURL(file),60000);
      message.textContent = 'Download requested. Check your browser’s downloads.';
    } catch {
      if (!signal.aborted) message.replaceChildren('Could not read the file. Check the link or save from the host. ',link);
    }
  };

  const tabs = [...document.querySelectorAll('[role=tab]')];
  const notes = [...document.querySelectorAll('li p')];
  const desktop = notes.map(p => p.textContent);
  const mobile = ['Touch and hold the media, then choose Copy link if available. Use a direct file address.','Tap Paste above or hold the link field and select Paste from the menu.','Tap Download. Check the Downloads folder in Files or your browser’s menu.'];
  tabs.forEach((tab,i) => {
    tab.onclick = () => {
      tabs.forEach(t => {
        t.setAttribute('aria-selected',t === tab);
        t.tabIndex = t === tab ? 0 : -1;
      });
      $('#steps').setAttribute('aria-labelledby',tab.id);
      $('#steps img').src = './_assets/'+tab.id+'.svg';
      $('#steps img').alt = 'Copying a media link on '+tab.id;
      notes.forEach((p,j) => p.textContent = (i ? mobile : desktop)[j]);
    };
    tab.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const next = tabs[e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1-i];
      next.focus();
      next.click();
    };
  });
  $('.calc').oninput = () => {
    const minutes = $('#duration').valueAsNumber, rate = $('#rate').valueAsNumber;
    const mb = minutes * rate * 7.5;
    $('output').textContent = minutes >= .01 && rate >= .01 && Number.isFinite(mb)
      ? (mb < .01 ? '< 0.01' : (mb >= 1000 ? mb/1000 : mb).toLocaleString('en-US',{maximumFractionDigits:2})) + (mb >= 1000 ? ' GB' : ' MB')
      : 'Enter values of 0.01 or more.';
  };
}
