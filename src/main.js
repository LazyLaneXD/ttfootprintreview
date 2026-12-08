import './style.css';
import { analyze, readExport } from './analysis.js';

const app = document.querySelector('#app');
const year = new Date().getFullYear();
const number = new Intl.NumberFormat();
let results;
let slide = 0;

app.innerHTML = `
  <main id="main">
    <section class="home-simple" id="home">
      <div class="upload-wrap">
        <label class="upload-button" for="file">TikTok Data Here ↗</label>
        <input id="file" type="file" accept=".zip,.json,application/json,application/zip" />
      </div>
      <div id="status" class="status" role="status" aria-live="polite"></div>
    </section>
  </main>`;

const input = document.querySelector('#file');
const status = document.querySelector('#status');
const upload = document.querySelector('.upload-wrap');

async function handleFile(file) {
  if (!file) return;
  status.textContent = 'Taking a little look at your data…';
  try {
    const [data] = await Promise.all([readExport(file), new Promise((resolve) => setTimeout(resolve, 900))]);
    results = analyze(data, year);
    if (results.videos === null && results.comments === null && results.likes === null && results.favorites === null && results.searches === null && !results.chatsAvailable) {
      throw new Error('We couldn’t find TikTok watch history, likes, favorites, searches, comments, or messages in this export.');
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

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function showRecap() {
  const count = (value) => value === null ? 'Not included' : number.format(value);
  const slides = [
    { tag: 'A LITTLE TIME CAPSULE', title: results.user.name ? `Hello,<br /><em>${escapeHtml(results.user.name)}.</em>` : `Your ${year},<br /><em>unpacked.</em>`, text: 'A year of scrolling, sharing, and being very, very online. Ready to look back?', color: 'lilac', image: results.user.photo ? escapeHtml(results.user.photo) : null },
    { tag: 'THE SCROLL REPORT', title: `${count(results.videos)}<br /><em>videos watched.</em>`, text: results.videos === null ? 'Watch history wasn’t included in this export.' : `That’s how many videos are in your ${year} watch history. Every scroll tells a story.`, color: 'lime', icon: '↗' },
    { tag: 'TIME WELL SCROLLED?', title: results.seconds === null ? 'Time flies<br /><em>when you scroll.</em>' : `${number.format(Math.round(results.seconds / 3600 * 10) / 10)} hours<br /><em>of watching.</em>`, text: results.seconds === null ? 'Your export doesn’t include complete watch durations, so we can’t calculate your watch time.' : 'Based on the watch durations included in your export.', color: 'peach-bg', icon: '◷' },
    { tag: 'THE LOVE TAP', title: `${count(results.likes)}<br /><em>likes given.</em>`, text: results.likes === null ? 'Your like history wasn’t included in this export.' : `That’s how many videos earned a little heart from you in ${year}. Generous.`, color: 'pink-bg', icon: '♥' },
    { tag: 'SAVED FOR LATER', title: `${count(results.favorites)}<br /><em>favorites.</em>`, text: results.favorites === null ? 'Favorite videos weren’t included in this export.' : 'The keepers. The rewatchables. The “I’ll come back to this” collection.', color: 'yellow-bg', icon: '✦' },
    { tag: 'YOU WENT LOOKING', title: `${count(results.searches)}<br /><em>searches.</em>`, text: results.searches === null ? 'Search history wasn’t included in this export.' : 'Curiosity didn’t kill the cat — it just made the algorithm very confused.', color: 'lime', icon: '⌕' },
    { tag: 'YOUR BIGGEST SCROLL DAY', title: results.busiestDay ? `${results.busiestDay.label}.<br /><em>${number.format(results.busiestDay.count)} videos.</em>` : 'No standout<br /><em>scroll day.</em>', text: results.busiestDay ? 'One day to rule them all. Your single busiest day of watching this year.' : 'We couldn’t pick out a busiest day from this export.', color: 'peach-bg', icon: '↯' },
    { tag: 'THE NIGHT OWL REPORT', title: results.nightOwl === null ? 'Sleep? Never<br /><em>heard of her.</em>' : `${results.nightOwl}%<br /><em>after midnight.</em>`, text: results.nightOwl === null ? 'We couldn’t read watch times from this export.' : `That’s the share of your ${year} watching that happened between midnight and 5am.`, color: 'lilac', icon: '☾' },
    { tag: 'YOUR PEAK ERA', title: results.topMonth ? `${results.topMonth}<br /><em>was your month.</em>` : 'Every month<br /><em>was the month.</em>', text: results.topMonth ? `You watched more in ${results.topMonth} than any other month of ${year}.` : 'We couldn’t pick out a peak month from this export.', color: 'yellow-bg', icon: '✺' },
    { tag: 'YOU HAD THOUGHTS', title: `${count(results.comments)}<br /><em>comments.</em>`, text: results.comments === null ? 'Comments weren’t included in this export.' : `From “same” to your most inspired takes — you joined the conversation ${number.format(results.comments)} times.`, color: 'lime', icon: '✦' },
    { tag: 'THE GROUP CHAT REPORT', title: `${count(results.messages)}<br /><em>messages.</em>`, text: results.messages === null ? 'Direct messages weren’t included in this export.' : `Total messages across all your TikTok chats in ${year}. The group chats thank you.`, color: 'peach-bg', icon: '✉' },
    { tag: 'IN YOUR INBOX', title: results.bff ? 'Your DM<br /><em>BFF is...</em>' : 'A little inbox<br /><em>mystery.</em>', text: results.bff ? `${results.bff.name} · ${number.format(results.bff.count)} messages in your busiest chat this year.` : results.chatsAvailable ? 'No dated messages found for this year.' : 'Direct messages weren’t included in this export.', color: 'pink-bg', icon: '♥' },
    { tag: 'THAT’S A WRAP', title: 'Thanks for<br /><em>being you.</em>', text: 'Every scroll, every little interaction — it all adds up to a year that was yours.', color: 'lilac', icon: '✦' },
  ];
  const item = slides[slide];
  const main = document.querySelector('#main');
  main.innerHTML = `<section class="recap ${item.color}"><div class="recap-top"><span>YOUR ${year} FOOTPRINT</span><span>${String(slide + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}</span></div><div class="progress">${slides.map((_, i) => `<span class="${i <= slide ? 'active' : ''}"></span>`).join('')}</div><div class="recap-content"><div class="eyebrow">✦ &nbsp; ${item.tag}</div>${item.image ? `<img class="recap-pfp" src="${item.image}" alt="Your TikTok profile photo" referrerpolicy="no-referrer" onerror="this.remove()" />` : ''}<h1>${item.title}</h1><p id="recap-text"></p>${item.icon ? `<div class="recap-icon">${item.icon}</div>` : ''}</div><div class="recap-controls"><button id="back" ${slide === 0 ? 'disabled' : ''}>← &nbsp; Back</button><button id="next">${slide === slides.length - 1 ? 'Start over ↗' : 'Next chapter &nbsp; →'}</button></div></section>`;
  document.querySelector('#recap-text').textContent = item.text;
  document.querySelector('#back').addEventListener('click', () => { slide--; showRecap(); });
  document.querySelector('#next').addEventListener('click', () => {
    if (slide === slides.length - 1) window.location.reload();
    else { slide++; showRecap(); }
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
