// script.js
// Full sequence: greeting -> click -> big->mid->top (with toppings) -> candle -> instruction -> mic or tap -> blow -> confetti -> Enjoy

const startBtn = document.getElementById('startBtn');
const scene = document.getElementById('scene');
const cakeWrap = document.getElementById('cakeWrap');
const layers = Array.from(document.querySelectorAll('.layer'));
const candle = document.getElementById('candle');
const flame = document.getElementById('flame');
const wishText = document.getElementById('wishText');
const confettiLayer = document.getElementById('confettiLayer');
const finalText = document.getElementById('finalText');
const enableMicBtn = document.getElementById('enableMic');
const tapBlowBtn = document.getElementById('tapBlow');
const blowControls = document.getElementById('blowControls') || document.getElementById('blowControls'); // may be undefined if not included

let audioCtx, analyser, dataArray, micStream;
let blown = false;

// helper: animate in each layer bottom -> top order
function revealCakeSequence() {
  // show scene
  scene.classList.remove('hidden');
  // order: bottom (data-layer="1") first
  const ordered = layers.sort((a,b) => Number(a.dataset.layer) - Number(b.dataset.layer));
  ordered.forEach((layer, index) => {
    // staggered transform from offscreen to place
    setTimeout(()=> {
      layer.style.transform = 'translateX(-50%) translateY(0)';
      layer.style.opacity = '1';
    }, index * 700); // 700ms between layers
  });

  // drop candle after layers finished
  setTimeout(()=> {
    candle.classList.remove('hidden');
    candle.style.transform = 'translateX(-50%) translateY(0)';
    candle.style.opacity = '1';
    // show instruction + controls
    wishText.classList.remove('hidden');
    // show mic enable & tap blow controls
    const bc = document.getElementById('blowControls');
    if(bc) bc.classList.remove('hidden');
  }, ordered.length * 700 + 300);
}

// Start button handler (user gesture)
startBtn.addEventListener('click', async () => {
  // hide header/buttons
  document.getElementById('title').style.display = 'none';
  startBtn.style.display = 'none';

  // create blow controls area if not present
  if(!document.getElementById('blowControls')){
    const controls = document.createElement('div');
    controls.id = 'blowControls';
    controls.innerHTML = `<button id="enableMic" class="btn small">Enable Mic</button>
                          <button id="tapBlow" class="btn small muted">Tap to Blow</button>`;
    document.querySelector('main').appendChild(controls);
    // wire buttons
    document.getElementById('enableMic').addEventListener('click', enableMic);
    document.getElementById('tapBlow').addEventListener('click', handleTapBlow);
  } else {
    // if present, ensure wired
    document.getElementById('enableMic')?.addEventListener('click', enableMic);
    document.getElementById('tapBlow')?.addEventListener('click', handleTapBlow);
  }

  revealCakeSequence();
});

// Enable microphone - must be triggered inside user gesture (works on mobile)
async function enableMic(){
  // prevent double init
  if(audioCtx) return;
  try{
    micStream = await navigator.mediaDevices.getUserMedia({audio:true});
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    dataArray = new Uint8Array(analyser.frequencyBinCount);
    // start listening
    listenForBlow();
    // give feedback
    enableMicBtn && (enableMicBtn.textContent = 'Mic enabled');
  }catch(err){
    console.warn('Mic failed', err);
    alert('Microphone access blocked or not available. Use "Tap to Blow" instead.');
  }
}

// tap blow fallback
function handleTapBlow(){
  if(blown) return;
  blowOut();
}

// listen for blow via RMS of time domain data
function listenForBlow(){
  if(!analyser) return;
  const threshold = 0.12; // RMS threshold - tuned for mobile/desktop; lower = more sensitive

  function check(){
    analyser.getByteTimeDomainData(dataArray);
    // compute RMS
    let sum = 0;
    for(let i=0;i<dataArray.length;i++){
      const v = (dataArray[i] - 128) / 128; // normalized -1..1
      sum += v * v;
    }
    const rms = Math.sqrt(sum / dataArray.length);
    // debug: console.log(rms);
    if(rms > threshold && !blown){
      blowOut();
      // stop mic
      micStream && micStream.getTracks().forEach(t=>t.stop());
    } else {
      requestAnimationFrame(check);
    }
  }
  check();
}

// what happens when blown
function blowOut(){
  if(blown) return;
  blown = true;
  // extinguish flame
  flame.style.transition = 'opacity .35s';
  flame.style.opacity = '0';
  setTimeout(()=> flame.style.display = 'none', 400);

  // hide instruction
  wishText.classList.add('hidden');
  // play confetti
  bigConfettiBurst();
  // show final text after short delay
  setTimeout(()=> {
    finalText.classList.add('show');
    finalText.classList.remove('hidden');
  }, 1500);
}

// huge confetti covering background
function bigConfettiBurst(){
  confettiLayer.classList.remove('hidden');

  const count = 250; // large number to cover background
  for(let i=0;i<count;i++){
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.top = -10 - Math.random() * 20 + 'vh';
    piece.style.background = randomColor();
    piece.style.width = (10 + Math.random()*18) + 'px';
    piece.style.height = (10 + Math.random()*18) + 'px';
    piece.style.borderRadius = (Math.random()>0.5? '50%':'2px');
    piece.style.transform = `rotate(${Math.random()*360}deg)`;
    const dur = 3000 + Math.random()*3000;
    piece.style.animation = `confettiFall ${dur}ms linear forwards`;
    piece.style.opacity = 0.95;
    confettiLayer.appendChild(piece);
    // cleanup
    setTimeout(()=> { piece.remove(); }, dur + 400);
  }
}

// color helper
function randomColor(){
  const palette = ['#ff6f91','#ffd166','#93c47d','#8ec5ff','#ff9fb4','#f7a3ff','#fff6a3'];
  return palette[Math.floor(Math.random()*palette.length)];
}
