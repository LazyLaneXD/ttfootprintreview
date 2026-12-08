import './style.css';
import { analyze, readExport } from './analysis.js';

const app = document.querySelector('#app');
const year = new Date().getFullYear();
const number = new Intl.NumberFormat();
let results;
let slide = 0;

app.innerHTML = `
  <div class="page">
    <header class="header">
      <a class="brand" href="/" aria-label="Footprint home"><span class="brand-icon">✳</span> footprint<span class="brand-dot">.</span></a>
      <span class="header-tag"><span></span> YOUR DATA, YOUR STORY</span>
    </header>
    <main id="main">
      <section class="hero" id="home">
        <div class="hero-copy">
          <div class="eyebrow"><span>✦</span> YOUR YEAR ON TIKTOK, REIMAGINED</div>
          <h1>All that scrolling.<br /><em>One little story.</em></h1>
          <p class="intro">The videos, the comments, the late-night rabbit holes. Your TikTok year is a story worth telling.</p>
          <div class="upload-wrap">
            <label class="upload-button" for="file">Make my Footprint <span>↗</span></label>
            <input id="file" type="file" accept=".zip,.json,application/json,application/zip" />
            <span class="upload-hint">Drop your TikTok data here, or click to upload<br /><strong>.ZIP or .JSON</strong> &nbsp;·&nbsp; up to 50 MB</span>
          </div>
          <div id="status" class="status" role="status" aria-live="polite"></div>
          <div class="privacy"><span>♧</span><p><strong>For your eyes only.</strong><br />Your data stays on your device. Always.</p></div>
        </div>
        <div class="hero-art" aria-label="A preview of your Footprint recap">
          <div class="art-spark spark-one">✳</div><div class="art-spark spark-two">✦</div>
          <div class="orbit orbit-one"></div><div class="orbit orbit-two"></div>
          <div class="mini-note note-top"><span>✺</span> a little internet time capsule</div>
          <div class="preview-card">
            <div class="card-top"><span>✳ FOOTPRINT</span><span>YOUR YEAR, UNPACKED ↗</span></div>
            <div class="card-body"><div class="card-label">THE SCROLL REPORT <span>✦</span></div>
              <div class="card-title">Main<br />character<br /><i>energy.</i></div>
              <div class="card-bottom"><span>A WHOLE YEAR OF<br />YOU BEING YOU.</span><span class="smile">☺</span></div>
            </div>
          </div>
          <div class="mini-note note-bottom"><span>♥</span> made from your moments</div>
          <span class="art-caption">A LITTLE LOOK AT WHAT'S INSIDE ↗</span>
        </div>
      </section>
      <section class="how" id="how">
        <div class="section-heading"><div><div class="eyebrow"><span>✦</span> THE HOW-TO</div><h2>Three steps to <em>the good stuff.</em></h2></div><p>No complicated stuff. Just you, your data,<br />and a little trip down memory lane.</p></div>
        <div class="steps">
          <article><span class="step-number">01 /</span><div class="step-icon peach">↓</div><h3>Get your data</h3><p>Request your data from TikTok in JSON format. It might take a little while to arrive.</p></article>
          <article><span class="step-number">02 /</span><div class="step-icon lavender">↗</div><h3>Drop it in</h3><p>Upload your ZIP or JSON file right here. It stays on your device, nowhere else.</p></article>
          <article><span class="step-number">03 /</span><div class="step-icon yellow">✳</div><h3>Meet your recap</h3><p>We'll turn your digital footprints into a story that's so unmistakably you.</p></article>
        </div>
        <div class="help">NEED A HAND? <a href="https://support.tiktok.com/en/account-and-privacy/personalized-ads-and-data/requesting-your-data" target="_blank" rel="noopener noreferrer">Here's how to request your TikTok data ↗</a></div>
      </section>
    </main>
    <footer><span class="brand footer-brand"><span class="brand-icon">✳</span> footprint<span class="brand-dot">.</span></span><span>MADE FOR THE PLOT, NOT THE ALGORITHM. ✦</span><span>YOUR DATA. YOUR STORY.</span></footer>
  </div>`;

const input = document.querySelector('#file');
const status = document.querySelector('#status');
const upload = document.querySelector('.upload-wrap');

async function handleFile(file) {
  if (!file) return;
  status.textContent = 'Taking a little look at your data…';
  try {
    const [data] = await Promise.all([readExport(file), new Promise((resolve) => setTimeout(resolve, 900))]);
    results = analyze(data, year);
    if (results.videos === null && results.comments === null && !results.chatsAvailable) {
      throw new Error('We couldn’t find TikTok watch history, comments, or messages in this export.');
    }
    slide = 0;
    showRecap();
  } catch (error) {
    status.textContent = error.message || 'Something went wrong reading that file. Please try again.';
  }
  input.value = '';
}

input.addEventListener('change', () => handleFile(input.files[0]));
for (const event of ['dragenter', 'dragover']) upload.addEventListener(event, (e) => { e.preventDefault(); upload.classList.add('dragging'); });
for (const event of ['dragleave', 'drop']) upload.addEventListener(event, (e) => { e.preventDefault(); upload.classList.remove('dragging'); });
upload.addEventListener('drop', (e) => handleFile(e.dataTransfer.files[0]));

function showRecap() {
  const count = (value) => value === null ? 'Not included' : number.format(value);
  const slides = [
    { tag: 'A LITTLE TIME CAPSULE', title: `Your ${year},<br /><em>unpacked.</em>`, text: 'A year of scrolling, sharing, and being very, very online. Ready to look back?', color: 'lilac', icon: '✳' },
    { tag: 'THE SCROLL REPORT', title: `${count(results.videos)}<br /><em>videos watched.</em>`, text: results.videos === null ? 'Watch history wasn’t included in this export.' : `That’s how many videos are in your ${year} watch history. Every scroll tells a story.`, color: 'lime', icon: '↗' },
    { tag: 'TIME WELL SCROLLED?', title: results.seconds === null ? 'Time flies<br /><em>when you scroll.</em>' : `${number.format(Math.round(results.seconds / 3600 * 10) / 10)} hours<br /><em>of watching.</em>`, text: results.seconds === null ? 'Your export doesn’t include complete watch durations, so we can’t calculate your watch time.' : 'Based on the watch durations included in your export.', color: 'peach-bg', icon: '◷' },
    { tag: 'YOU HAD THOUGHTS', title: `${count(results.comments)}<br /><em>comments.</em>`, text: results.comments === null ? 'Comments weren’t included in this export.' : `From “same” to your most inspired takes — you joined the conversation ${number.format(results.comments)} times.`, color: 'yellow-bg', icon: '✦' },
    { tag: 'IN YOUR INBOX', title: results.bff ? 'Your DM<br /><em>BFF is...</em>' : 'A little inbox<br /><em>mystery.</em>', text: results.bff ? `${results.bff.name} · ${number.format(results.bff.count)} messages in your busiest chat this year.` : results.chatsAvailable ? 'No dated messages found for this year.' : 'Direct messages weren’t included in this export.', color: 'pink-bg', icon: '♥' },
    { tag: 'THAT’S A WRAP', title: 'Thanks for<br /><em>being you.</em>', text: 'Every scroll, every little interaction — it all adds up to a year that was yours.', color: 'lilac', icon: '✳' },
  ];
  const item = slides[slide];
  const main = document.querySelector('#main');
  main.innerHTML = `<section class="recap ${item.color}"><div class="recap-top"><span>✳ YOUR ${year} FOOTPRINT</span><span>${String(slide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}</span></div><div class="progress">${slides.map((_, i) => `<span class="${i <= slide ? 'active' : ''}"></span>`).join('')}</div><div class="recap-content"><div class="eyebrow">✦ &nbsp; ${item.tag}</div><h1>${item.title}</h1><p id="recap-text"></p><div class="recap-icon">${item.icon}</div></div><div class="recap-controls"><button id="back" ${slide === 0 ? 'disabled' : ''}>← &nbsp; Back</button><button id="next">${slide === slides.length - 1 ? 'Start over ↗' : 'Next chapter &nbsp; →'}</button></div></section>`;
  document.querySelector('#recap-text').textContent = item.text;
  document.querySelector('#back').addEventListener('click', () => { slide--; showRecap(); });
  document.querySelector('#next').addEventListener('click', () => {
    if (slide === slides.length - 1) window.location.reload();
    else { slide++; showRecap(); }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
